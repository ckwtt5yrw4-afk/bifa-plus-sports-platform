// UAE Tournaments hub: live BIFA+ matches, tournament cards, rankings entry.
import { get, html, subscribe } from '../core.js';
import { t, loc, fmtDate, getLang, L } from '../i18n.js';
import { matchRow, sportIcon } from './components.js';

export async function render(main, { query }) {
  const [sports, list, live] = await Promise.all([get('/public/sports'), get(`/public/tournaments${query.sport ? `?sport=${query.sport}` : ''}`), get('/public/live')]);
  const sportName = (c) => { const s = sports.find((x) => x.code === c); return s ? (L(s.name_en, s.name_ar)) : c; };
  const groups = {
    [t('in_progress')]: list.filter((x) => ['in_progress', 'draws_published'].includes(x.status)),
    [t('registration_open')]: list.filter((x) => ['registration_open', 'published', 'registration_closed'].includes(x.status)),
    [t('completed')]: list.filter((x) => x.status === 'completed'),
  };
  const card = (x) => html`<a class="card tour-card lift" href="/tournaments/${x.id}" data-link>
      <div class="tour-band sport-${x.sport}"><span class="tour-icon">${sportIcon(x.sport)}</span>${x.is_official ? html`<span class="badge ok">BIFA+ Official</span>` : ''}</div>
      <span class="small muted">${sportName(x.sport)}</span>
      <h3>${loc(x, 'name')}</h3>
      <div class="small muted">${fmtDate(x.starts_on)} – ${fmtDate(x.ends_on)} · ${x.city || ''} ${x.venue ? `· ${x.venue}` : ''}</div>
      <div class="small muted">${x.divisions} ${t('divisions')} · ${x.participants} ${t('participants')}</div>
    </a>`;
  const draw = () => {
    const liveNow = live.filter((m) => ['live', 'paused'].includes(m.status));
    const upcoming = live.filter((m) => !['live', 'paused', 'verified', 'walkover', 'cancelled'].includes(m.status)).slice(0, 10);
    return html`<div class="spread"><h1>${t('nav_uae')}</h1><a class="btn" href="/rankings" data-link>🏅 ${t('rankings')}</a></div>
    <div class="pills" style="margin-bottom:12px"><a class="pill" href="/tournaments" data-link aria-pressed="${!query.sport}">${t('news_all')}</a>${sports.map((s) => html`<a class="pill" href="/tournaments?sport=${s.code}" data-link aria-pressed="${query.sport === s.code}">${sportIcon(s.code)} ${L(s.name_en, s.name_ar)}</a>`)}</div>
    ${liveNow.length ? html`<h2>${t('live_now')}</h2><div class="card list" id="live-list">${liveNow.map((m) => matchRow(m, { showComp: true }))}</div>` : ''}
    ${upcoming.length ? html`<h2>${t('upcoming')}</h2><div class="card list">${upcoming.map((m) => matchRow(m, { showComp: true }))}</div>` : ''}
    ${Object.entries(groups).map(([label, items]) => (items.length ? html`<h2>${label}</h2><div class="grid cols-3">${items.map(card)}</div>` : ''))}
    ${!list.length ? html`<div class="empty card">${t('no_data')}</div>` : ''}`;
  };
  main.innerHTML = String(draw());
  // Live refresh when any BIFA+ match changes.
  let pending;
  return subscribe('live', () => {
    clearTimeout(pending);
    pending = setTimeout(async () => {
      const fresh = await get('/public/live');
      live.splice(0, live.length, ...fresh);
      main.innerHTML = String(draw());
    }, 400);
  });
}
