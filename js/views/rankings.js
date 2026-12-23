import { get, html, table } from '../core.js';
import { t, getLang, L } from '../i18n.js';

export async function render(main, { query }) {
  const sports = await get('/public/sports');
  const sport = query.sport || sports[0]?.code;
  const entity = query.entity || 'athlete';
  const qs = new URLSearchParams({ sport, entity, ...(query.gender ? { gender: query.gender } : {}), ...(query.age_band ? { age_band: query.age_band } : {}), ...(query.weight_band ? { weight_band: query.weight_band } : {}) });
  const r = await get(`/public/rankings?${qs}`);
  const uniq = (k) => [...new Set(r.bands.map((b) => b[k]).filter(Boolean))];
  const link = (patch) => `/rankings?${new URLSearchParams({ ...query, sport, entity, ...patch })}`;
  const filter = (k, label) => (uniq(k).length ? html`<div class="pills"><span class="small muted">${label}:</span><a class="pill" href="${link({ [k]: '' })}" data-link aria-pressed="${!query[k]}">${t('news_all')}</a>${uniq(k).map((v) => html`<a class="pill" href="${link({ [k]: v })}" data-link aria-pressed="${query[k] === v}">${v}</a>`)}</div>` : '');
  main.innerHTML = String(html`<h1>${t('ranking_label')}</h1>
    <div class="setup small">${t('ranking_note')}</div>
    <div class="pills" style="margin:12px 0">${sports.map((s) => html`<a class="pill" href="${link({ sport: s.code, gender: '', age_band: '', weight_band: '' })}" data-link aria-pressed="${s.code === sport}">${L(s.name_en, s.name_ar)}</a>`)}</div>
    <div class="tabs">${['athlete', 'team', 'organization'].map((e) => html`<a href="${link({ entity: e })}" data-link aria-selected="${entity === e}">${t(e)}</a>`)}</div>
    <div class="stack">${filter('gender', 'Gender')}${filter('age_band', t('age_category'))}${filter('weight_band', 'Weight')}</div>
    <div class="card" style="margin-top:12px">${table(r.items, [
      { label: '#', key: 'rank', num: true },
      { label: t(entity), render: (x) => (entity === 'athlete' ? html`<a href="/athletes/${x.id}" data-link>${x.name}</a> <span class="small muted">${x.org_name || ''}</span>` : x.name) },
      { label: '🥇', key: 'gold', num: true }, { label: '🥈', key: 'silver', num: true }, { label: '🥉', key: 'bronze', num: true },
      { label: t('events'), key: 'events', num: true }, { label: t('points'), key: 'points', num: true },
    ])}</div>`);
}
