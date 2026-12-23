// Tournament page: categories, published brackets/groups/heats, schedule, medals, announcements, streams.
import { get, html, subscribe, table } from '../core.js';
import { t, loc, fmtDate, getLang } from '../i18n.js';
import { matchRow, roundName, statusBadge, followButton, wireFollow, medal } from './components.js';

export async function render(main, { id, query }, ctx) {
  const tour = await get(`/public/tournaments/${id}`);
  const followed = new Set(ctx.user ? (await get('/me/follows')).map((f) => `${f.entity_type}:${f.entity_key}`) : []);
  const divId = Number(query.division) || tour.divisions[0]?.id;
  const tab = query.tab || 'bracket';

  async function body() {
    if (!divId) return html`<div class="empty">${t('no_data')}</div>`;
    const d = await get(`/public/divisions/${divId}`);
    if (!d.published) return html`<div class="empty card">${t('draw_not_published')}</div>`;
    if (tab === 'schedule') {
      const ms = d.matches.filter((m) => !m.is_bye).sort((a, b) => String(a.scheduled_at).localeCompare(String(b.scheduled_at)));
      return html`<div class="card list">${ms.map((m) => matchRow(m))}</div>`;
    }
    if (tab === 'results') {
      return html`${d.placements.length ? html`<h2>${t('medals')}</h2>${table(d.placements, [{ label: '#', key: 'place', num: true }, { label: '', render: (p) => medal(p.medal) }, { label: t('athlete'), key: 'name' }])}` : ''}
        <h2>${t('results')}</h2><div class="card list">${d.matches.filter((m) => ['verified', 'submitted', 'finished'].includes(m.status)).map((m) => matchRow(m))}</div>`;
    }
    // bracket / groups / heats
    const parts = [];
    if (d.standings) {
      for (const [g, s] of Object.entries(d.standings)) {
        parts.push(html`<section class="card"><h3>${t('group')} ${g}</h3>${table(s.table, [
          { label: '#', render: (_r) => '' }, { label: t('participants'), key: 'name' }, { label: 'P', key: 'played', num: true }, { label: 'W', key: 'won', num: true },
          { label: 'D', key: 'drawn', num: true }, { label: 'L', key: 'lost', num: true }, { label: '+/-', render: (r) => r.for - r.against, num: true }, { label: t('points'), key: 'pts', num: true }])}
          <div class="list">${d.matches.filter((m) => m.stage === 'group' && m.group_label === g).map((m) => matchRow(m))}</div></section>`);
      }
    }
    const ko = d.matches.filter((m) => ['main', 'knockout'].includes(m.stage));
    if (ko.length) {
      const maxR = Math.max(...ko.map((m) => m.round));
      const rounds = Array.from({ length: maxR }, (_, i) => ko.filter((m) => m.round === i + 1).sort((a, b) => a.position - b.position));
      const p = (m, s) => {
        const x = m[s];
        const cls = m.winner && x?.reg === m.winner ? 'win' : '';
        return html`<div class="p ${cls}"><span class="${x?.name ? '' : 'tbd'}">${x?.name || x?.placeholder || (m.is_bye ? t('bye') : t('tbd'))}</span><span>${m.score && !m.is_bye ? m.score[s] : ''}</span></div>`;
      };
      parts.push(html`<div class="bracket" role="list">${rounds.map((r, i) => html`<div class="round" role="listitem"><h4>${roundName(i + 1, maxR, 'main')}</h4>
        ${r.map((m) => html`<a class="bnode ${m.status === 'live' ? 'live' : ''}" href="/match/${m.id}" data-link>${p(m, 'a')}${p(m, 'b')}</a>`)}</div>`)}</div>`);
      const tp = d.matches.find((m) => m.stage === 'third_place');
      if (tp) parts.push(html`<h3>3rd place</h3><div class="card list">${matchRow(tp)}</div>`);
    }
    const heats = d.matches.filter((m) => m.stage === 'heat');
    if (heats.length) {
      parts.push(...heats.map((h) => html`<section class="card"><div class="spread"><h3>${t('heat')} ${h.position}</h3>${statusBadge(h.status)}</div>${table(h.lanes, [{ label: 'Lane', key: 'lane', num: true }, { label: t('athlete'), key: 'name' }, { label: 'Result', render: (l) => (l.result ? (l.result.ms ? (l.result.ms / 1000).toFixed(2) + 's' : l.result.status) : '') }])}</section>`));
    }
    return html`<div class="stack">${parts}</div>`;
  }

  const draw = async () => {
    const div = tour.divisions.find((d) => d.id === divId);
    main.innerHTML = String(html`
      <div class="spread"><div><span class="badge">${tour.sport}</span> ${tour.is_official ? html`<span class="badge ok">BIFA+ Official</span>` : ''}<h1>${loc(tour, 'name')}</h1></div>${followButton(ctx, 'tournament', tour.id, tour.name, followed)}</div>
      <p class="muted">${fmtDate(tour.starts_on)} – ${fmtDate(tour.ends_on)} · ${tour.venue || ''} ${tour.city || ''}</p>
      ${tour.announcements.length ? html`<section class="card"><h2 style="margin-top:0">${t('announcements')}</h2>${tour.announcements.map((a) => html`<h3>${loc(a, 'title')}</h3><p>${loc(a, 'body')}</p><p class="small muted">${fmtDate(a.published_at)}</p>`)}</section>` : ''}
      ${tour.streams.length ? html`<h2>${t('nav_live')}</h2><div class="pills">${tour.streams.map((s) => html`<a class="pill" href="/live/${s.id}" data-link>${s.status === 'live' ? '● ' : ''}${loc(s, 'title')}</a>`)}</div>` : ''}
      <h2>${t('divisions')}</h2>
      <div class="pills">${tour.divisions.map((d) => html`<a class="pill" href="/tournaments/${tour.id}?division=${d.id}&tab=${tab}" data-link aria-pressed="${d.id === divId}">${loc(d, 'name')} (${d.participants})</a>`)}</div>
      ${div ? html`<p class="small muted">${t('format')}: ${div.format.replace(/_/g, ' ')}</p>` : ''}
      <div class="tabs" role="tablist">${[['bracket', t('bracket')], ['schedule', t('schedule')], ['results', t('results')]].map(([k, l]) => html`<a role="tab" href="/tournaments/${tour.id}?division=${divId}&tab=${k}" data-link aria-selected="${tab === k}">${l}</a>`)}</div>
      <div id="tbody">${await body()}</div>
      ${tour.rules ? html`<details class="card" style="margin-top:16px"><summary>Rules</summary><p style="white-space:pre-wrap">${tour.rules}</p></details>` : ''}`);
  };
  await draw();
  wireFollow(main, followed);
  let pending;
  const refresh = () => { clearTimeout(pending); pending = setTimeout(async () => { main.querySelector('#tbody').innerHTML = String(await body()); }, 300); };
  const u1 = divId ? subscribe(`division:${divId}`, refresh) : () => {};
  const u2 = subscribe(`tournament:${tour.id}`, () => draw());
  return () => { u1(); u2(); };
}
export { getLang };
