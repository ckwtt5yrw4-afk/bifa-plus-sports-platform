import { get, html } from '../core.js';
import { t, fmtDate } from '../i18n.js';
import { statusBadge } from './components.js';

export async function render(main, _p, ctx) {
  if (!ctx.user) return ctx.navigate('/login?next=/referee', true);
  const list = await get('/referee/matches');
  main.innerHTML = String(html`<h1>${t('referee')}</h1><p class="muted small">Assigned matches. Scores you enter are provisional until verified by the administrator.</p>
    <div class="card list">${list.length ? list.map((m) => html`<a class="match" href="/referee/${m.id}" data-link>
      <div class="side"><span class="nm">${m.a?.name || m.a?.placeholder || t('tbd')}</span></div><div class="sc">${m.score?.a ?? ''}</div>
      <div class="side"><span class="nm">${m.b?.name || m.b?.placeholder || t('tbd')}</span></div><div class="sc">${m.score?.b ?? ''}</div>
      <div class="meta">${statusBadge(m.status)}<span>${m.status}</span><span>· ${m.tournament} – ${m.division}</span>${m.area ? html`<span>· ${m.area}</span>` : ''}${m.scheduled_at ? html`<span>· ${fmtDate(m.scheduled_at, { dateStyle: 'short', timeStyle: 'short' })}</span>` : ''}</div></a>`) : html`<div class="empty">${t('no_data')}</div>`}</div>`);
}
