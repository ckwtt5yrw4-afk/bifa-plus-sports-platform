// Global Scores – licensed providers only. Shows a clear setup state when no provider is connected.
import { get, html, setupNotice, table } from '../core.js';
import { t, getLang, L } from '../i18n.js';
import { extMatchRow, followButton, wireFollow, sportIcon } from './components.js';

const SPORTS = ['football', 'tennis', 'cricket', 'basketball', 'volleyball', 'mma', 'boxing'];
// football-data.org competition codes (free plan covers these)
const TOP = [['CL', 'UEFA Champions League'], ['PL', 'Premier League'], ['PD', 'La Liga'], ['SA', 'Serie A'], ['BL1', 'Bundesliga'], ['FL1', 'Ligue 1'], ['DED', 'Eredivisie'], ['PPL', 'Primeira Liga']];

export async function render(main, { query }, ctx) {
  const sport = query.sport || 'football';
  const offset = Number(query.d || 0);
  const today = new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10); // Asia/Dubai calendar day
  const date = /^\d{4}-\d{2}-\d{2}$/.test(query.date || '') ? query.date : new Date(Date.now() + offset * 864e5 + 4 * 3600e3).toISOString().slice(0, 10);
  const st = ['live', 'upcoming', 'results'].includes(query.st) ? query.st : 'all';
  const keep = (m) => st === 'all' || (st === 'live' ? m.status === 'live' : st === 'results' ? m.status === 'finished' : !['live', 'finished'].includes(m.status));
  const qs = (o) => { const p = new URLSearchParams({ sport, ...(query.date ? { date } : { d: offset }), ...(st !== 'all' ? { st } : {}), ...o }); for (const [k, v] of [...p]) if (v === '') p.delete(k); return `/global?${p}`; };
  const sports = await get('/public/sports');
  const followed = new Set(ctx.user ? (await get('/me/follows')).map((f) => `${f.entity_type}:${f.entity_key}`) : []);
  const name = (code) => { const s = sports.find((x) => x.code === code); return s ? (L(s.name_en, s.name_ar)) : code; };

  const draw = async () => {
    const data = await get(`/public/global/matches?sport=${sport}&date=${date}`);
    let body;
    if (data.setup_required) {
      body = html`${setupNotice(t('setup_required'), t('global_setup'))}
        <h2>${t('coverage')}</h2>${table(data.coverage, [
          { label: L('Sport', 'الرياضة'), render: (r) => html`${sportIcon(r.sport)} ${name(r.sport)}` },
          { label: L('Provider', 'المزوّد'), render: (r) => r.provider || '—' },
          { label: L('Status', 'الحالة'), render: (r) => html`<span class="badge ${r.status === 'connected' ? 'ok' : 'warn'}">${L(r.status.replace(/_/g, ' '))}</span>` },
          { label: L('Setup', 'الإعداد'), render: (r) => (r.env ? html`<span class="small">${L(r.env)}</span>` : '') },
        ])}`;
    } else if (data.provider_error) {
      body = setupNotice(t('provider_error'), data.provider_error.replace(/_/g, ' '));
    } else {
      const groups = {};
      const shown = data.items.filter(keep);
      for (const m of shown) (groups[m.competition.code || m.competition.name] ??= { comp: m.competition, items: [] }).items.push(m);
      const score = (g) => (followed.has(`ext_competition:${g.comp.code}`) ? 2 : 0) + (g.items.some((m) => m.status === 'live') ? 1 : 0);
      const ordered = Object.values(groups).sort((a, b) => score(b) - score(a));
      const liveCount = data.items.filter((m) => m.status === 'live').length;
      body = html`<div class="provider-box"><strong>${L('Football data provided by', 'بيانات كرة القدم من')} <a href="https://www.football-data.org/" target="_blank" rel="noopener">football-data.org ↗</a></strong><span>${L('Free football feed · scores may be delayed · today refreshes every 30 seconds', 'مصدر مجاني لكرة القدم · قد تتأخر النتائج · تتحدث مباريات اليوم كل 30 ثانية')}</span></div>
        ${data.stale ? html`<div class="setup small">${L('Provider temporarily unavailable – showing the last update from', 'المزوّد غير متاح مؤقتًا – يُعرض آخر تحديث من')} ${data.stale_since} UTC.</div>` : ''}
        <p class="small muted">${shown.length} / ${data.items.length} ${L('matches', 'مباراة')}${liveCount ? html` · <span class="badge live">${liveCount} ${t('live')}</span>` : ''}</p>
        ${ordered.length ? ordered.map((g) => html`<section class="card list" style="margin-bottom:12px">
          <div class="comp-head">${g.comp.emblem ? html`<img class="crest" src="${g.comp.emblem}" alt="">` : ''}<span>${g.comp.name}</span>
            <span style="margin-inline-start:auto" class="row">${g.comp.code ? html`<a class="btn sm" href="/global?sport=${sport}&d=${offset}&standings=${g.comp.code}" data-link>${t('standings')}</a>` : ''}${followButton(ctx, 'ext_competition', g.comp.code, g.comp.name, followed)}</span></div>
          ${g.items.map(extMatchRow)}</section>`) : html`<div class="card empty-state"><span class="empty-icon">${sportIcon(sport)}</span><p>${data.items.length ? L('No matches with this status – try another tab.', 'لا توجد مباريات بهذه الحالة – جرّب تبويبًا آخر.') : t('no_matches_day')}</p></div>`}`;
    }
    let standings = '';
    if (query.standings && !data.setup_required) {
      const s = await get(`/public/global/standings/${encodeURIComponent(query.standings)}?sport=${sport}`);
      standings = s.provider_error ? setupNotice(t('provider_error'), s.provider_error.replace(/_/g, ' ')) : html`<section class="card" style="margin-bottom:12px"><h2 style="margin-top:0">${s.competition?.name} – ${t('standings')} ${s.competition?.season ? html`<span class="small muted">${s.competition.season}</span>` : ''}</h2>${table(s.table, [
        { label: '#', key: 'position', num: true },
        { label: L('Team', 'الفريق'), render: (r) => html`<span class="row"><img class="crest" src="${r.crest || ''}" alt="">${r.team}</span>` },
        { label: L('P', 'لعب'), key: 'played', num: true }, { label: L('W', 'ف'), key: 'won', num: true }, { label: L('D', 'ت'), key: 'draw', num: true }, { label: L('L', 'خ'), key: 'lost', num: true },
        { label: L('GD', 'فارق'), key: 'gd', num: true }, { label: L('Pts', 'نقاط'), render: (r) => html`<strong>${r.points}</strong>`, num: true },
        { label: L('Form', 'الأداء'), render: (r) => html`<span class="form">${(r.form || '').split(',').filter(Boolean).map((x) => html`<i class="f-${x}">${x}</i>`)}</span>` },
      ])}<p class="small muted">Source: football-data.org</p></section>`;
    }
    main.querySelector('#gs-body').innerHTML = String(html`${standings}${body}`);
  };

  const dayPill = (d, label) => html`<a class="pill" href="/global?sport=${sport}&d=${d}${st !== 'all' ? `&st=${st}` : ''}" data-link aria-pressed="${!query.date && offset === d}">${label}</a>`;
  main.innerHTML = String(html`<h1>${t('nav_global')}</h1>
    <div class="pills" role="group" aria-label="Sport">${SPORTS.map((s) => html`<a class="pill" href="/global?sport=${s}&d=${offset}" data-link aria-pressed="${s === sport}">${sportIcon(s)} ${name(s)}</a>`)}</div>
    <div class="gs-bar"><div class="seg" role="group" aria-label="${L('Status', 'الحالة')}">${[['all', L('All', 'الكل')], ['live', L('Live', 'مباشر')], ['upcoming', L('Upcoming', 'القادمة')], ['results', L('Results', 'النتائج')]].map(([k, l]) => html`<a href="${qs({ st: k === 'all' ? '' : k })}" data-link aria-pressed="${st === k}">${l}</a>`)}</div>
      <div class="pills" role="group" aria-label="Date">${dayPill(-1, t('yesterday'))}${dayPill(0, t('today'))}${dayPill(1, t('tomorrow'))}<label class="date-pick"><span class="sr-only">${L('Pick a date', 'اختر تاريخًا')}</span><input type="date" id="gs-date" value="${date}"></label></div></div>
    ${sport === 'football' ? html`<div class="pills" style="margin-bottom:16px" aria-label="${t('top_competitions')}"><span class="small muted">${t('standings')}:</span>${TOP.map(([c, n]) => html`<a class="pill" href="/global?sport=football&d=${offset}&standings=${c}" data-link aria-pressed="${query.standings === c}">${n}</a>`)}</div>` : ''}
    <div id="gs-body"><div class="empty">${t('loading')}</div></div>`);
  wireFollow(main, followed);
  main.querySelector('#gs-date').addEventListener('change', (e) => { if (e.target.value) ctx.navigate(`/global?sport=${sport}&date=${e.target.value}${st !== 'all' ? `&st=${st}` : ''}`); });
  await draw();
  const iv = date === today ? setInterval(() => draw().catch(() => {}), 30000) : null;
  return () => clearInterval(iv);
}
