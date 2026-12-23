import { get, html, table } from '../core.js';
import { t, fmtDate, getLang, L } from '../i18n.js';
import { followButton, wireFollow, medal } from './components.js';

export async function render(main, { id }, ctx) {
  const a = await get(`/public/athletes/${id}`);
  const followed = new Set(ctx.user ? (await get('/me/follows')).map((f) => `${f.entity_type}:${f.entity_key}`) : []);
  const maxPts = Math.max(1, ...a.trend.map((x) => x.points));
  main.innerHTML = String(html`<div class="spread"><div><h1>${getLang() === 'ar' && a.name_ar ? a.name_ar : a.name}</h1>
      <p class="muted">${a.athlete_code} · ${a.sport} · ${a.organization || '—'} · ${t('age_category')}: ${a.age_category}${a.belt ? ` · ${a.belt}` : ''}${a.weight_kg ? ` · ${a.weight_kg} kg` : ''}</p></div>
      ${followButton(ctx, 'athlete', a.id, a.name, followed)}</div>
    ${a.minor ? html`<p class="small muted">Profile details are limited to protect a minor's privacy.</p>` : ''}
    <div class="grid cols-4">
      <div class="card kpi"><span class="v">${a.record.wins}</span><span class="l">${t('wins')}</span></div>
      <div class="card kpi"><span class="v">${a.record.losses}</span><span class="l">${t('losses')}</span></div>
      <div class="card kpi"><span class="v">${a.medals.gold} / ${a.medals.silver} / ${a.medals.bronze}</span><span class="l">${t('medals')}</span></div>
      <div class="card kpi"><span class="v">${a.ranking_points.reduce((s, p) => s + p.points, 0)}</span><span class="l">${t('ranking_label')} – ${t('points')}</span></div>
    </div>
    ${a.trend.length ? html`<h2>Performance trend</h2><div class="card">${a.trend.map((p) => html`<div class="row small"><span style="width:70px">${p.month}</span><div class="bar" style="width:${Math.round((p.points / maxPts) * 70)}%"></div><span>${p.points}</span></div>`)}</div>` : ''}
    <h2>${t('history')}</h2>
    <div class="card">${table(a.history, [
      { label: '', render: (h) => medal(h.medal) },
      { label: t('tournaments'), render: (h) => html`<a href="/tournaments/${h.tournament_id}" data-link>${h.tournament}</a>` },
      { label: t('divisions'), key: 'division' }, { label: '', render: (h) => fmtDate(h.starts_on) }, { label: '#', key: 'place', num: true },
    ])}</div>
    ${a.achievements.length ? html`<h2>${t('achievements')}</h2><ul>${a.achievements.map((x) => html`<li>${L(x.title_en, x.title_ar)}</li>`)}</ul>` : ''}`);
  wireFollow(main, followed);
}
