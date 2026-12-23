// Build a static preview of the public BIFA+ site, for hosting as plain files (e.g. GitHub Pages).
//
//   node scripts/build-static.mjs [--base /bifa-plus-sports-platform] [--out dist]
//
// It starts the real server on a fresh, empty database, opens every public page in a headless
// browser (Playwright), and saves each API answer the pages read. The copy in --out then runs with
// no server: reads come from that snapshot, forms show "please email info@bifa.ai", sign-in is off.
// Nothing from your own database, .env or uploads is used.
import { spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d; };
const BASE = (arg('--base', '') || '').replace(/\/+$/, '');
const OUT = resolve(ROOT, arg('--out', 'dist'));
const PORT = Number(arg('--port', 4321));
const ORIGIN = `http://127.0.0.1:${PORT}`;

// Pages that need a signed-in account or the live server are left out of the crawl.
const PRIVATE = /^\/(admin|org|referee|mfa|my\/(notifications|orders|account|settings))\b/;

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const tmp = await mkdtemp(join(tmpdir(), 'bifa-static-'));
const server = spawn(process.execPath, ['--no-warnings', 'server/index.js'], {
  cwd: ROOT,
  env: { PATH: process.env.PATH, PORT: String(PORT), DATABASE_FILE: join(tmp, 'snapshot.db'), NODE_ENV: 'production', WORKER: '0' },
  stdio: ['ignore', 'ignore', 'inherit'],
});
const stop = async () => { server.kill(); await rm(tmp, { recursive: true, force: true }); };

try {
  for (let i = 0; ; i++) {
    try { if ((await fetch(`${ORIGIN}/api/public/config`)).ok) break; } catch {}
    if (i > 60) throw new Error('server did not start');
    await new Promise((r) => setTimeout(r, 250));
  }

  const snap = {};
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('response', async (res) => {
    const u = new URL(res.url());
    if (u.origin !== ORIGIN || !u.pathname.startsWith('/api/') || res.request().method() !== 'GET' || res.status() !== 200) return;
    try { snap[u.pathname.slice(4) + u.search] = await res.json(); } catch {}
  });
  const seen = new Set();
  const queue = ['/'];
  while (queue.length) {
    const path = queue.shift();
    if (seen.has(path)) continue;
    seen.add(path);
    await page.goto(ORIGIN + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const links = await page.evaluate(() => [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')));
    for (const l of links) {
      const p = l.split('#')[0];
      if (!p || p.startsWith('/api') || p.startsWith('/img') || p.startsWith('/docs') || PRIVATE.test(p) || seen.has(p) || /\.\w{2,5}$/.test(p)) continue;
      queue.push(p);
    }
  }
  await browser.close();
  console.log(`crawled ${seen.size} pages, saved ${Object.keys(snap).length} API answers`);

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await cp(join(ROOT, 'public'), OUT, { recursive: true });
  await rm(join(OUT, 'sw.js'), { force: true });
  await cp(join(ROOT, 'scripts/static/shim.js'), join(OUT, 'static-shim.js'));
  await writeFile(join(OUT, 'static-data.js'), `window.BP_STATIC=${JSON.stringify(snap).replace(/</g, '\\u003c')};\n`);

  let html = await readFile(join(OUT, 'index.html'), 'utf8');
  html = html.replace(/(\s(?:href|src)=")\/(?!\/)/g, `$1${BASE}/`);
  html = html.replace('<script type="module"', `<script>window.BP_BASE=${JSON.stringify(BASE)};</script>\n  <script src="${BASE}/static-data.js"></script>\n  <script src="${BASE}/static-shim.js"></script>\n  <script type="module"`);
  html = html.replace('</head>', '  <style>.static-preview #account,.static-preview #notif-btn{display:none!important}</style>\n</head>');
  await writeFile(join(OUT, 'index.html'), html);
  await writeFile(join(OUT, '404.html'), html); // fallback for any address not written below
  // A real page for every crawled address, so links such as /about or /nations/BR load with status 200.
  for (const p of seen) {
    const clean = p.split('?')[0];
    if (clean === '/' || p.includes('?')) continue;
    await mkdir(join(OUT, clean), { recursive: true });
    await writeFile(join(OUT, clean, 'index.html'), html);
  }
  await writeFile(join(OUT, '.nojekyll'), '');

  const cssFile = join(OUT, 'css/app.css');
  await writeFile(cssFile, (await readFile(cssFile, 'utf8')).replace(/url\((['"]?)\/(?!\/)/g, 'url($1../'));
  const man = join(OUT, 'manifest.webmanifest');
  await writeFile(man, (await readFile(man, 'utf8')).replace(/"\/(?!\/)/g, `"${BASE}/`));
  console.log(`static site written to ${OUT}${BASE ? ` for ${BASE}/` : ''}`);
} finally {
  await stop();
}
