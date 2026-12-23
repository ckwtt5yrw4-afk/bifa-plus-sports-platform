import { t, getLang, setLang, applyDir, LANGS, L } from './i18n.js';
import { get, post, html, raw, esc, subscribe, reconnectRealtime, toast } from './core.js';
import { liveScore } from './views/components.js';
// Donate links appear only when an admin has enabled the page (V3 §29: no fundraising CTA before approvals).
const donateOk = ([href]) => href !== '/donate' || !!ctx.config?.features?.donations_page;

const routes = [
  [/^\/$/, () => import('./views/home.js'), 'home'],
  [/^\/global$/, () => import('./views/global.js'), 'global'],
  [/^\/tournaments$/, () => import('./views/tournaments.js'), 'uae'],
  [/^\/tournaments\/(?<id>[\w-]+)$/, () => import('./views/tournament.js'), 'uae'],
  [/^\/match\/(?<id>\d+)$/, () => import('./views/match.js'), 'uae'],
  [/^\/rankings$/, () => import('./views/rankings.js'), 'uae'],
  [/^\/athletes\/(?<id>[\w-]+)$/, () => import('./views/athlete.js'), 'uae'],
  [/^\/news$/, () => import('./views/news.js'), 'news'],
  [/^\/news\/(?<slug>[\w-]+)$/, () => import('./views/article.js'), 'news'],
  [/^\/live$/, () => import('./views/live.js'), 'live'],
  [/^\/live\/(?<id>\d+)$/, () => import('./views/watch.js'), 'live'],
  [/^\/my(?:\/(?<tab>\w+))?$/, () => import('./views/my.js'), 'my'],
  [/^\/(?<page>nations)(?:\/(?<cc>[A-Za-z]{2}))?$/, () => import('./views/alliance.js'), 'bifa'],
  [/^\/(?<page>about|venues|calendar|programs|join|partners|donate)$/, () => import('./views/alliance.js'), 'bifa'],
  [/^\/(?<page>founder|cooperation|knowledge|contact)$/, () => import('./views/master.js'), 'bifa'],
  [/^\/(?<mode>login|register|mfa)$/, () => import('./views/auth.js'), null],
  [/^\/org(?:\/(?<tab>\w+))?$/, () => import('./views/org.js'), null],
  [/^\/referee$/, () => import('./views/referee.js'), null],
  [/^\/referee\/(?<id>\d+)$/, () => import('./views/scorer.js'), null],
  [/^\/admin(?:\/(?<mod>[\w-]+))?(?:\/(?<id>\d+))?$/, () => import('./views/admin.js'), null],
];
const NAV = [['global', '/global', '◎'], ['uae', '/tournaments', '🏆'], ['news', '/news', '📰'], ['live', '/live', '▶'], ['my', '/my', '★']];

export const ctx = { user: null, config: null, navigate, refreshUser };
let cleanup = null;

async function refreshUser() {
  ctx.user = (await get('/auth/me')).user;
  renderChrome();
  reconnectRealtime();
  return ctx.user;
}

function renderChrome(section) {
  const cur = section ?? document.body.dataset.section;
  const navHtml = (mobile) => NAV.map(([k, href, icon]) => html`<a href="${href}" data-link ${cur === k ? raw('aria-current="page"') : ''}>${mobile ? html`<span aria-hidden="true">${icon}</span>` : ''}${t(`nav_${k}`)}</a>`).join('');
  const more = [['/about', 'm_about'], ['/founder', 'm_founder'], ['/cooperation', 'm_cooperation'], ['/knowledge', 'm_knowledge'], ['/nations', 'm_nations'], ['/venues', 'm_venues'], ['/calendar', 'world_calendar'], ['/programs', 'm_programs'], ['/join', 'm_join'], ['/partners', 'm_partners'], ['/donate', 'm_donate'], ['/contact', 'contact_us'], ['/rankings', 'rankings']].filter(donateOk);
  document.getElementById('mainnav').innerHTML = navHtml(false) + String(html`<details class="menu more"><summary ${cur === 'bifa' ? raw('aria-current="page"') : ''}>BIFA+ ▾</summary><div class="card menu-pop">${more.map(([h, k]) => html`<a href="${h}" data-link>${t(k)}</a>`)}</div></details>`);
  document.getElementById('tabbar').innerHTML = navHtml(true);
  renderSidenav();
  document.getElementById('lang-btn').textContent = `${getLang().toUpperCase()} ▾`;
  document.querySelector('.skip').textContent = L('Skip to content', 'تخطَّ إلى المحتوى');
  const note = document.getElementById('lang-note');
  note.hidden = ['en', 'ar'].includes(getLang());
  note.textContent = note.hidden ? '' : t('lang_note');
  document.getElementById('lang-pop').innerHTML = LANGS.map((l) => html`<button type="button" role="menuitemradio" data-lang="${l.code}" lang="${l.code}" aria-checked="${l.code === getLang()}"><img src="/img/flags/${l.flag}.svg" alt="" width="20" height="15"> ${l.name}</button>`).join('');
  const u = ctx.user;
  const links = [];
  if (u) {
    if (['super_admin', 'admin', 'editor'].includes(u.role)) links.push(['/admin', t('admin')]);
    if (['org_admin'].includes(u.role) || u.organization_id) links.push(['/org', t('org_portal')]);
    if (['referee', 'super_admin', 'admin'].includes(u.role)) links.push(['/referee', t('referee')]);
  }
  document.getElementById('account').innerHTML = u
    ? String(html`<details class="menu"><summary class="chip">${u.display_name.split(' ')[0]}</summary><div class="card menu-pop">${links.map(([h, l]) => html`<a href="${h}" data-link>${l}</a>`)}<a href="/my/account" data-link>${t('account')}</a><button class="btn sm" id="logout">${t('sign_out')}</button></div></details>`)
    : String(html`<a class="chip" href="/login" data-link>${t('sign_in')}</a>`);
  document.getElementById('notif-btn').hidden = !u;
  document.getElementById('logout')?.addEventListener('click', async () => { await post('/auth/logout'); await refreshUser(); navigate('/'); });
  applyBrand();
}

function applyBrand() {
  const c = ctx.config;
  if (!c) return;
  const name = c.brand.name?.[getLang()] || 'BIFA Plus';
  document.title = name;
  // Official BIFA lockup (white, on the black header). Admin-approved uploads override the shipped files.
  document.getElementById('brand-mark').innerHTML = String(html`<img class="brand-logo" src="${c.assets.word_on_dark}" alt="${name}"><span class="brand-sub"><img src="${c.assets.mark_on_dark}" alt="">PLUS</span>`);
  const th = c.brand.theme || {};
  const root = document.documentElement.style;
  if (th.primary) root.setProperty('--brand', th.primary);
  if (th.secondary) root.setProperty('--brand-2', th.secondary);
  if (th.accent) root.setProperty('--accent', th.accent);
  document.getElementById('setup-banner').hidden = true;
  const foot = document.getElementById('foot');
  if (foot) foot.innerHTML = String(html`<div class="foot-inner"><img src="${c.assets.on_dark}" alt="${name}" class="foot-logo">
    <nav class="foot-links">${[['/about', 'm_about'], ['/founder', 'm_founder'], ['/cooperation', 'm_cooperation'], ['/knowledge', 'm_knowledge'], ['/contact', 'contact_us'], ['/global', 'nav_global'], ['/tournaments', 'nav_uae'], ['/rankings', 'rankings'], ['/news', 'nav_news'], ['/live', 'nav_live'], ['/my', 'nav_my'], ['/nations', 'm_nations'], ['/venues', 'm_venues'], ['/calendar', 'world_calendar'], ['/programs', 'm_programs'], ['/join', 'm_join'], ['/partners', 'm_partners'], ['/donate', 'm_donate'], ['/org', 'org_portal']].filter(donateOk).map(([h, k]) => html`<a href="${h}" data-link>${t(k)}</a>`)}</nav>
    <p class="foot-tag">${t('full_name')} · ${t('slogan')}</p><p class="foot-contact">${t('contact_us')}: <a href="mailto:info@bifa.ai">info@bifa.ai</a> · ${L('Dubai, UAE', 'دبي، الإمارات')}</p><p class="foot-note">${t('foot_note')}</p><p class="foot-note">${t('foot_disclaimer')}</p><p class="foot-note">© ${new Date().getFullYear()} ${name}</p></div>`);
}

// ── Live ticker: real BIFA+ live matches + licensed football live scores ──
async function refreshTicker() {
  const el = document.getElementById('ticker');
  try {
    const [bifa, fb] = await Promise.all([get('/public/live'), get('/public/global/matches?sport=football').catch(() => ({ items: [] }))]);
    const items = [
      ...bifa.filter((m) => ['live', 'paused'].includes(m.status)).map((m) => { const sc = liveScore(m); return { href: `/match/${m.id}`, tag: 'BIFA+', a: m.a?.name, b: m.b?.name, sa: sc.a, sb: sc.b, live: true }; }),
      ...(fb.items || []).filter((m) => m.status === 'live' || m.status === 'finished').map((m) => ({ href: '/global', tag: m.competition.code || '⚽', a: m.home.name, b: m.away.name, sa: m.score.home, sb: m.score.away, live: m.status === 'live', min: m.minute })),
    ];
    el.hidden = !items.length;
    if (!items.length) return;
    const row = items.map((i) => html`<a href="${i.href}" data-link class="tk">${i.live ? html`<span class="tk-live"></span>` : ''}<span class="tk-tag">${i.tag}</span>${i.a} <b>${i.sa ?? '-'}–${i.sb ?? '-'}</b> ${i.b}${i.min ? html` <span class="tk-min">${i.min}'</span>` : ''}</a>`);
    el.innerHTML = String(html`<div class="tk-track" style="animation-duration:${Math.max(20, items.length * 6)}s">${row}${row}</div>`);
  } catch { el.hidden = true; }
}

// Path inside the app. A static copy can live in a sub-folder (window.BP_BASE, e.g. '/bifa-plus-sports-platform').
const BASE = window.BP_BASE || '';
const curPath = () => (BASE && location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length) : location.pathname).replace(/\/+$/, '') || '/';

// Desktop sidebar (≥1200px): every section in one place, grouped like a match-day dashboard.
const ICO = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6v4H9z"/>',
  news: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  rank: '<path d="M5 20V12M12 20V5M19 20v-5"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  org: '<path d="M4 20V6l8-3 8 3v14M9 20v-4h6v4M8 9h.01M12 9h.01M16 9h.01M8 13h.01M12 13h.01M16 13h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  hand: '<path d="M7 11l3-3 3 2 4-4 3 3-6 6-3-2-3 3z"/><path d="M3 13l4-2M21 9l-4 2"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
};
const ico = (k) => raw(`<svg class="sn-ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`);
function renderSidenav() {
  const el = document.getElementById('sidenav');
  if (!el) return;
  const path = curPath();
  const on = (h) => (h === '/' ? path === '/' : path === h || path.startsWith(`${h}/`));
  const item = ([h, label, k]) => html`<a href="${h}" data-link ${on(h) ? raw('aria-current="page"') : ''}>${ico(k)}<span>${label}</span></a>`;
  const ar = getLang() === 'ar';
  const groups = [
    [null, [['/', L('Overview', 'نظرة عامة'), 'home'], ['/global', t('nav_global'), 'globe'], ['/tournaments', t('nav_uae'), 'trophy'], ['/news', t('nav_news'), 'news'], ['/live', t('nav_live'), 'play'], ['/my', t('nav_my'), 'star']]],
    [L('Competition hub', 'مركز المنافسات'), [['/rankings', t('rankings'), 'rank'], ['/calendar', t('world_calendar'), 'cal'], ['/venues', t('m_venues'), 'pin'], ['/org', t('org_portal'), 'org']]],
    ['BIFA+', [['/about', t('m_about'), 'info'], ['/founder', t('m_founder'), 'user'], ['/cooperation', t('m_cooperation'), 'link'], ['/knowledge', t('m_knowledge'), 'book'], ['/nations', t('m_nations'), 'flag'], ['/programs', t('m_programs'), 'grid'], ['/join', t('m_join'), 'plus'], ['/partners', t('m_partners'), 'hand'], ['/donate', t('m_donate'), 'heart'], ['/contact', t('contact_us'), 'mail']].filter(donateOk)],
  ];
  el.innerHTML = String(html`<nav class="sn">${groups.map(([title, items], i) => html`${title ? html`<p class="sn-title">${title}</p>` : ''}${items.map(item)}${i === 0 ? html`<button type="button" class="sn-find" id="sn-find">${ico('search')}<span>${L('Find athlete or team', 'ابحث عن رياضي أو فريق')}</span></button>` : ''}`)}</nav>
    <p class="sn-foot">${t('slogan')}<br>© ${new Date().getFullYear()} BIFA Plus</p>`);
  el.querySelector('#sn-find').addEventListener('click', () => document.getElementById('search-btn').click());
}

export function navigate(path, replace = false) {
  if (replace) history.replaceState({}, '', path); else history.pushState({}, '', path);
  route();
}

async function route() {
  const path = curPath();
  // Fresh <main> per navigation so view-level event listeners never accumulate.
  const old = document.getElementById('main');
  const main = old.cloneNode(false);
  old.replaceWith(main);
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  for (const [re, load, section] of routes) {
    const m = path.match(re);
    if (!m) continue;
    document.body.dataset.section = section || '';
    renderChrome(section);
    main.innerHTML = `<div class="empty">${esc(t('loading'))}</div>`;
    try {
      const mod = await load();
      const params = { ...m.groups, query: Object.fromEntries(new URLSearchParams(location.search)) };
      cleanup = (await mod.render(main, params, ctx)) || null;
    } catch (e) {
      console.error(e);
      if (e.status === 401) return navigate(`/login?next=${encodeURIComponent(curPath())}`, true);
      if (e.code === 'mfa_required' || e.code === 'mfa_enrollment_required') return navigate(`/mfa?next=${encodeURIComponent(curPath())}`, true);
      main.innerHTML = String(html`<div class="empty"><h2>${e.status === 404 ? '404' : e.status === 403 ? '403' : t('err_generic')}</h2><p>${e.code || ''}</p></div>`);
    }
    main.focus({ preventScroll: true });
    let target = null;
    if (location.hash) { try { target = main.querySelector(decodeURIComponent(location.hash)); } catch {} }
    if (target) target.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
    return;
  }
  main.innerHTML = '<div class="empty"><h2>404</h2></div>';
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-link]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  e.preventDefault();
  a.closest('details')?.removeAttribute('open');
  navigate(a.getAttribute('href'));
});
window.addEventListener('popstate', route);

document.getElementById('lang-pop').addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  document.getElementById('lang-menu').removeAttribute('open');
  setLang(b.dataset.lang);
  route();
});
// Close open header menus on outside click or Escape.
document.addEventListener('click', (e) => { document.querySelectorAll('details.menu[open]').forEach((d) => { if (!d.contains(e.target)) d.removeAttribute('open'); }); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('details.menu[open]').forEach((d) => d.removeAttribute('open')); });

// Global search
const dlg = document.getElementById('search-dlg');
document.getElementById('search-btn').addEventListener('click', () => { dlg.showModal(); document.getElementById('search-input').focus(); });
let st;
document.getElementById('search-input').addEventListener('input', (e) => {
  clearTimeout(st);
  st = setTimeout(async () => {
    const q = e.target.value.trim();
    const out = document.getElementById('search-results');
    if (q.length < 2) { out.innerHTML = ''; return; }
    const r = await get(`/public/search?q=${encodeURIComponent(q)}`);
    const sec = (title, items, href, label) => (items.length ? html`<h3>${title}</h3>${items.map((i) => html`<p><a href="${href(i)}" data-link>${label(i)}</a></p>`)}` : '');
    out.innerHTML = String(html`${sec(t('athletes'), r.athletes, (i) => `/athletes/${i.id}`, (i) => `${i.name} · ${i.organization || ''}`)}${sec(t('tournaments'), r.tournaments, (i) => `/tournaments/${i.id}`, (i) => i.name)}${sec(t('nav_news'), r.articles, (i) => `/news/${i.slug}`, (i) => (L(i.title_en, i.title_ar)))}` || `<p class="muted">${esc(t('no_data'))}</p>`);
  }, 250);
});
dlg.addEventListener('click', (e) => { if (e.target.closest('a[data-link]')) dlg.close(); });

// Offline indicator
const offline = document.getElementById('offline');
const net = () => { offline.hidden = navigator.onLine; offline.textContent = t('offline'); };
window.addEventListener('online', net);
window.addEventListener('offline', net);

// Personal notifications (live)
subscribe('user', (m) => {
  if (m.type !== 'notification') return;
  toast(m.data.title);
  document.getElementById('notif-dot').hidden = false;
});

(async function boot() {
  applyDir();
  ctx.config = await get('/public/config');
  await refreshUser();
  net();
  if (ctx.user) get('/me/notifications').then((n) => { document.getElementById('notif-dot').hidden = !n.unread; }).catch(() => {});
  route();
  refreshTicker();
  setInterval(refreshTicker, 45000);
  subscribe('live', () => { clearTimeout(window.__tk); window.__tk = setTimeout(refreshTicker, 1500); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
})();
