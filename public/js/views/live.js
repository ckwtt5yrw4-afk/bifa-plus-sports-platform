import { get, html, subscribe } from '../core.js';
import { t, loc, fmtDate, fmtAED } from '../i18n.js';
import { sportIcon } from './components.js';

const KINDS = [['live', 'live_now'], ['replay', 'replays'], ['highlight', 'highlights'], ['interview', 'interviews'], ['ceremony', 'ceremonies']];

export async function render(main, { query }) {
  const draw = async () => {
    const items = await get(`/public/streams${query.tournament ? `?tournament=${query.tournament}` : ''}`);
    const card = (s) => html`<a class="card stream-card lift" href="/live/${s.id}" data-link>
      <div class="thumb">${sportIcon(s.sport)}<span class="play">▶</span></div>
      <div class="row small" style="margin-top:8px">${s.status === 'live' ? html`<span class="badge live">${t('live')}</span>` : ''}<span class="badge">${s.access === 'paid' ? `${t('paid')}${s.price_aed_fils ? ' · ' + fmtAED(s.price_aed_fils) : ''}` : t('free')}</span></div>
      <h3>${loc(s, 'title')}</h3><p class="small muted">${s.tournament || ''}${s.area ? ` · ${s.area}` : ''}${s.scheduled_at && s.status === 'scheduled' ? ` · ${fmtDate(s.scheduled_at, { dateStyle: 'medium', timeStyle: 'short' })}` : ''}</p></a>`;
    const sections = KINDS.map(([k, label]) => {
      const list = items.filter((s) => (k === 'live' ? s.kind === 'live' && ['live', 'scheduled'].includes(s.status) : s.kind === k || (k === 'replay' && s.kind === 'live' && ['ended', 'vod'].includes(s.status))));
      return list.length ? html`<h2>${t(label)}</h2><div class="grid cols-3">${list.map(card)}</div>` : '';
    });
    main.innerHTML = String(html`<h1>${t('nav_live')}</h1>${items.length ? sections : html`<div class="empty card">${t('no_data')}</div>`}`);
  };
  await draw();
  return subscribe('live', (m) => { if (m.type === 'stream_update') draw(); });
}
