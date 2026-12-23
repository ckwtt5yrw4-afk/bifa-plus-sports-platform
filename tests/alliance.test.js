process.env.DATABASE_FILE = ':memory:';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDb } from '../server/db.js';
import { createApp } from '../server/index.js';

let server, base, db;
const call = async (method, path, body) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'bifa' }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json() };
};
before(async () => { db = openDb(':memory:'); server = http.createServer(createApp(db)); await new Promise((r) => server.listen(0, r)); base = `http://127.0.0.1:${server.address().port}`; });
after(() => server.close());

test('alliance reference data: 11 nations, 65 real venues, real calendar; no sample fixtures', async () => {
  const a = (await call('GET', '/api/public/alliance')).body;
  assert.equal(a.nations.length, 11);
  assert.equal(a.venues, 65);
  assert.ok(a.calendar.some((c) => c.title === 'FIFA World Cup 2034'));
  assert.equal(a.programs.length, 5);
  assert.equal(a.partner_tiers.length, 6);
  const uae = (await call('GET', '/api/public/venues?country=AE')).body;
  assert.ok(uae.some((v) => v.name === 'Zayed Sports City Stadium' && v.capacity === 43000));
  assert.equal(db.prepare('SELECT COUNT(*) n FROM matches').get().n, 0);
  // seeding is idempotent
  openDb(':memory:');
  assert.equal((await call('GET', '/api/public/venues')).body.length, 65);
});

test('applications are validated, de-duplicated and stored for review', async () => {
  const ok = await call('POST', '/api/public/applications', { kind: 'role', ref: 'volunteer', full_name: 'Test Person', email: 't@x.test', country: 'AE', city: 'Dubai' });
  assert.equal(ok.status, 201);
  assert.equal((await call('POST', '/api/public/applications', { kind: 'role', ref: 'volunteer', full_name: 'Test Person', email: 't@x.test' })).body.error, 'already_applied');
  assert.equal((await call('POST', '/api/public/applications', { kind: 'role', ref: 'king', full_name: 'X', email: 'x@x.test' })).body.error, 'unknown_option');
  assert.equal((await call('POST', '/api/public/applications', { kind: 'partner', ref: 'gold', full_name: 'X', email: 'x@x.test' })).body.error, 'organisation_required');
  assert.equal(db.prepare("SELECT status FROM applications WHERE id=?").get(ok.body.id).status, 'new');
});

test('donate page is hidden by default; donations stay closed until enabled and a processor is connected', async () => {
  const cfg = (await call('GET', '/api/public/config')).body;
  assert.equal(cfg.features.donations_page, false);
  assert.equal((await call('GET', '/api/public/alliance')).body.donations_page, false);
  let r = await call('POST', '/api/public/donations', { cause: 'women', amount_aed: 100 });
  assert.equal(r.status, 404);
  assert.equal(r.body.error, 'donations_disabled');
  // once an admin shows the page, payments must still be enabled and connected
  db.prepare("INSERT INTO settings(key,value) VALUES ('donations.page_enabled','true') ON CONFLICT(key) DO UPDATE SET value='true'").run();
  r = await call('POST', '/api/public/donations', { cause: 'women', amount_aed: 100 });
  assert.equal(r.status, 503);
  assert.equal(r.body.error, 'donations_not_yet_available');
  db.prepare("DELETE FROM settings WHERE key='donations.page_enabled'").run();
  assert.equal(db.prepare('SELECT COUNT(*) n FROM donations').get().n, 0);
});

test('partner content stays; PDF documents are no longer published', async () => {
  const a = (await call('GET', '/api/public/alliance')).body;
  assert.equal(a.documents, undefined);
  assert.ok(a.affiliations.length >= 4);
  assert.equal(a.mfii.games.length, 8);
  assert.ok(a.about.milestones.some((m) => m.date === '2024-10-18'));
  assert.equal((await fetch(base + '/docs/bifa-ball-of-unity-2025-en.pdf')).headers.get('content-type')?.includes('pdf'), false);
  assert.equal((await fetch(base + '/img/partners/brics-international-alliance.png')).status, 200);
});

test('BRICS Sport partner profile is served in both languages', async () => {
  const b = (await call('GET', '/api/public/alliance')).body.brics_sport;
  assert.equal(b.email, 'info@brics-sport.ru');
  assert.equal(b.news.date, '2026-09-21');
  assert.ok(b.intro_en.includes('World Sports Alliance') && b.intro_ar.length > 50);
});

test('BIFA master-content rules: statuses, founder spelling, network, events by country, real flags', async () => {
  const a = (await call('GET', '/api/public/alliance')).body;
  assert.equal(a.about.founder.name_en, 'Dr. Salem Humaid Saif Al Mazini');
  assert.ok(!JSON.stringify(a.about).includes('Sheikh'));
  assert.ok(!/governing body/i.test(a.about.role_en));
  assert.ok(a.about.milestones.every((m) => ['documented', 'announced', 'development'].includes(m.status)));
  assert.deepEqual(Object.entries(a.network_status).filter(([, v]) => v === 'documented').map(([k]) => k).sort(), ['AE', 'BR', 'CN', 'IN', 'RU', 'ZA']);
  const uaeEvents = a.events.filter((e) => e.all_countries.includes('AE')).map((e) => e.code);
  assert.ok(uaeEvents.includes('wsa-cup-2027') && uaeEvents.includes('ifl-cl-2025'));
  assert.ok(a.events.filter((e) => e.all_countries.includes('IR')).some((e) => e.code === 'wsa-cup-2027'));
  assert.ok(a.brics_sport.countries.some(([cc]) => cc === 'IR'));
  for (const cc of ['ae', 'ir', 'kr', 'qa', 'za']) assert.equal((await fetch(`${base}/img/flags/${cc}.svg`)).status, 200);
  for (const l of ['en', 'zh', 'ar']) assert.equal((await fetch(`${base}/img/campaign/poster-${l}.jpg`)).status, 200);
});

test('people: photos exist, quotes are sourced, no government officials', async () => {
  const a = (await call('GET', '/api/public/alliance')).body;
  assert.ok(a.people.length >= 8);
  for (const p of a.people) {
    assert.equal((await fetch(base + p.photo)).status, 200, p.photo);
    for (const q of p.quotes) assert.ok(q.source && q.en && q.ar);
  }
  const names = a.people.map((p) => p.name_en).join(' ');
  for (const official of ['Putin', 'Xi Jinping', 'Zakharova', 'Degtyarev', 'Rapoport', 'Matytsin']) assert.ok(!names.includes(official));
  const af = a.events.find((e) => e.code === 'africa-fest-2026');
  assert.equal(af.date, '2026-08-29');
});

test('content & evidence master: sourced milestones, policy refs, proposed portfolio, no fabricated impact', async () => {
  const a = (await call('GET', '/api/public/alliance')).body;
  const M = a.master;
  assert.ok(M.home.headline_en.startsWith('Connecting People'));
  assert.equal(M.portfolio.length, 14);
  assert.ok(M.portfolio.every((p) => p.status === 'proposed' && p.ar && p.d_ar));
  const ids = new Set(Object.keys(M.sources));
  assert.equal(ids.size, 26);
  assert.ok(!/brics-sport\.ru/i.test(JSON.stringify(M.sources)));
  // V3: heritage event, clause maps, global need, independence statement
  const ahm = M.policy.find((p) => p.id === 'ahmedabad');
  assert.ok(ahm && ahm.showcase.length === 10 && ahm.showcase.some(([cc, n]) => cc === 'AE' && /Tabbah/.test(n)));
  assert.ok(/did not take part/.test(ahm.apply_en));
  assert.ok(M.policy.find((p) => p.id === 'mou').clauses.length >= 6 && M.policy.find((p) => p.id === 'vizag').clauses.length === 8);
  assert.deepEqual(M.global_need.bars.map((b) => b[2]), [31, 86]);
  assert.ok(/not an intergovernmental BRICS body/.test(M.identity.footer_en) && M.identity.statement_ar.length > 100);
  for (const x of M.policy) assert.ok(x.sources.length > 0);
  for (const x of [...M.milestones, ...M.policy, ...M.sector_news]) for (const s of x.sources) assert.ok(ids.has(s), s);
  for (const s of Object.values(M.sources)) assert.ok(/^https:\/\//.test(s.url) && M.source_classes[s.cls]);
  // wording rules: never claim appointment/mandate, never signatory
  const pub = JSON.stringify([M.policy, M.milestones, M.cooperation, a.about.legal_en]);
  assert.ok(!/appointed by BRICS|official implementing body|mandated by ministers/i.test(pub.replace(M.policy_wording.en, '')));
  assert.ok(M.policy.find((p) => p.id === 'mou').apply_en.includes('not a signatory'));
  assert.ok(!/Salim Humaid Almazaini/.test(JSON.stringify(M)));
  // impact dashboard publishes labels only – no numbers
  assert.ok(M.cooperation.impact.every((x) => x.length === 2 && x.every((s) => typeof s === 'string')));
  // internal-only partner contact list from the master is not published
  assert.ok(!/Kolomeets|Majabvi|Waganda|Joma Russia|RIA Novosti/.test(JSON.stringify(a)));
  assert.equal(a.contact.email, 'info@bifa.ai');
  assert.ok(a.engagement.IN.items.some((i) => i.date === '2026-08-21'));
});

test('news automation: default feeds seeded, CDATA/entity feeds parse, headlines API links out', async () => {
  const { parseFeed, ingestItems } = await import('../server/services/newsroom.js');
  const srcs = db.prepare('SELECT * FROM news_sources').all();
  assert.ok(srcs.length >= 6 && srcs.every((s) => s.active === 1 && s.license_note));
  assert.ok(srcs.some((s) => s.url === 'https://bifa.ai/feed/' && s.trust_level === 'official'));
  const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title><![CDATA[BBC Sport]]></title><image><title>BBC Sport</title><url>x</url></image>
    <item><title><![CDATA[UAE beat Italy &amp; reach finals]]></title><description><![CDATA[<p>Short &#8212; excerpt</p>]]></description><link>https://example.org/a</link><guid isPermaLink="false">g1</guid><pubDate>Mon, 14 Dec 2026 03:16:16 +0000</pubDate></item>
    <item><title>Second &#8217;story&#8217;</title><link>https://example.org/b</link><pubDate>Sun, 13 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>`;
  const items = parseFeed(xml);
  assert.equal(items.length, 2);
  assert.equal(items[0].title, 'UAE beat Italy & reach finals');
  assert.equal(items[0].excerpt, 'Short — excerpt');
  assert.equal(items[1].title, 'Second ’story’');
  const now = new Date(); const fresh = items.map((i, k) => ({ ...i, guid: `t-${k}`, published_at: new Date(now - (k + 1) * 3600e3).toUTCString() }));
  ingestItems(db, srcs.find((s) => s.trust_level === 'reliable'), fresh);
  const h = (await call('GET', '/api/public/headlines')).body;
  assert.ok(h.items.length >= 2);
  assert.ok(h.items.every((x) => /^https:\/\//.test(x.url) && x.source && /T.*Z$/.test(x.published_at)));
  assert.ok(Date.parse(h.items[0].published_at) >= Date.parse(h.items[1].published_at));
});

test('official BIFA news ships published, sourced and editorial; seeding keeps newsroom edits', async () => {
  const list = (await call('GET', '/api/public/news?limit=40')).body;
  const slugs = list.map((a) => a.slug);
  for (const s of ['bifa-signs-cooperation-agreements-2024', 'bifa-appoints-china-representative', 'bifa-announces-india-chapter', 'fatum-world-premiere-moscow-2021']) assert.ok(slugs.includes(s), s);
  for (const a of list) {
    const full = (await call('GET', `/api/public/news/${a.slug}`)).body;
    assert.ok(full.sources.length >= 1, `${a.slug} has a source`);
    assert.equal(full.origin, 'editorial');
    assert.ok(['official', 'confirmed'].includes(full.verification));
    assert.ok(full.title_ar && full.summary_ar, `${a.slug} has Arabic`);
  }
  // A newsroom correction survives a restart (seeding never overwrites).
  db.prepare("UPDATE articles SET title_en='Edited' WHERE slug='bifa-announces-india-chapter'").run();
  const { seedOfficialNews } = await import('../server/services/officialNews.js');
  seedOfficialNews(db);
  assert.equal(db.prepare("SELECT title_en FROM articles WHERE slug='bifa-announces-india-chapter'").get().title_en, 'Edited');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM articles WHERE slug='bifa-announces-india-chapter'").get().n, 1);
});
