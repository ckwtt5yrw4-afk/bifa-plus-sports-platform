import { html, raw, post, del, toast, errMsg } from '../core.js';
import { t, fmtTime, fmtDate } from '../i18n.js';

export const SPORT_ICONS = { football: '⚽', tennis: '🎾', cricket: '🏏', basketball: '🏀', volleyball: '🏐', taekwondo: '🥋', karate: '🥋', kickboxing: '🥊', boxing: '🥊', mma: '🥊', judo: '🥋', wrestling: '🤼', swimming: '🏊', athletics: '🏃', padel: '🎾', table_tennis: '🏓', efootball: '🎮', handball: '🤾', jiu_jitsu: '🥋' };
export const sportIcon = (code) => SPORT_ICONS[code] || '🏅';
/** Initials avatar for a participant name (no photos are fabricated). */
export const avatar = (name) => {
  const n = String(name || '?').trim();
  const ini = n.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  let h = 0;
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360;
  return html`<span class="avatar" style="--h:${h}">${ini}</span>`;
};

export const statusBadge = (s) => {
  if (s === 'live' || s === 'paused') return html`<span class="badge live">${t('live')}</span>`;
  if (s === 'verified') return html`<span class="badge ok">${t('verified')}</span>`;
  if (s === 'submitted' || s === 'finished') return html`<span class="badge warn">${t('submitted')}</span>`;
  if (s === 'walkover') return html`<span class="badge">${t('bye')}</span>`;
  return '';
};

export const roundName = (round, maxRound, stage) => {
  if (stage === 'group') return `${t('round')} ${round}`;
  if (stage === 'third_place') return '3rd place';
  const fromEnd = maxRound - round;
  return fromEnd === 0 ? t('final') : fromEnd === 1 ? t('semi') : fromEnd === 2 ? t('quarter') : `${t('round')} ${round}`;
};

/** BIFA+ match row (score card). */
export function matchRow(m0, { showComp = false } = {}) {
  // Round-based points sports: while live, show the current round's points rather than rounds won.
  const st = m0.state;
  const m = st?.mode === 'points' && st.rounds && ['live', 'paused'].includes(m0.status) ? { ...m0, score: { a: st.rounds.at(-1).a, b: st.rounds.at(-1).b } } : m0;
  const side = (p, k) => html`<div class="side ${m.winner && p?.reg === m.winner ? 'win' : ''}">${p?.name ? avatar(p.name) : html`<span class="avatar ghost">?</span>`}<span class="nm">${p?.name || (p?.placeholder ? p.placeholder : t('tbd'))}</span></div><div class="sc">${m.score ? m.score[k] : ''}</div>`;
  return html`<a class="match ${m.status === 'live' || m.status === 'paused' ? 'is-live' : ''}" href="/match/${m.id}" data-link>
    ${side(m.a, 'a')}${side(m.b, 'b')}
    <div class="meta">${statusBadge(m.status)}${m.scheduled_at ? html`<span>${fmtDate(m.scheduled_at, { dateStyle: 'short', timeStyle: 'short' })}</span>` : ''}${m.area ? html`<span>· ${m.area}</span>` : ''}${showComp && m.tournament ? html`<span>· ${m.tournament} – ${m.division}</span>` : ''}${m.summary && m.status !== 'live' ? html`<span class="hide-sm">· ${m.summary}</span>` : ''}</div>
  </a>`;
}

/** Licensed-provider match row. */
export function extMatchRow(m) {
  const st = m.status === 'live' ? html`<span class="badge live">${m.minute ? `${m.minute}'` : t('live')}</span>` : m.status === 'finished' ? html`<span class="badge">${t('finished')}</span>` : html`<span>${fmtTime(m.utc)}</span>`;
  const side = (p, sc) => html`<div class="side">${p.crest ? html`<img class="crest" src="${p.crest}" alt="" loading="lazy">` : avatar(p.name)}<span class="nm">${p.name || t('tbd')}</span></div><div class="sc">${sc ?? ''}</div>`;
  return html`<div class="match ${m.status === 'live' ? 'is-live' : ''}">${side(m.home, m.score.home)}${side(m.away, m.score.away)}<div class="meta">${st}<span class="small">· ${m.source}</span></div></div>`;
}

/** Follow / unfollow toggle button (requires sign-in). */
export function followButton(ctx, type, key, label, followedSet) {
  if (!ctx.user) return '';
  const on = followedSet?.has(`${type}:${key}`);
  return html`<button class="btn sm" data-follow="${type}" data-key="${key}" data-label="${label}" aria-pressed="${on ? 'true' : 'false'}">${on ? `✓ ${t('following')}` : `+ ${t('follow')}`}</button>`;
}
export function wireFollow(root, followedSet) {
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-follow]');
    if (!b) return;
    const k = `${b.dataset.follow}:${b.dataset.key}`;
    try {
      if (followedSet.has(k)) { await del(`/me/follows/${encodeURIComponent(b.dataset.follow)}/${encodeURIComponent(b.dataset.key)}`); followedSet.delete(k); }
      else { await post('/me/follows', { entity_type: b.dataset.follow, entity_key: b.dataset.key, label: b.dataset.label }); followedSet.add(k); }
      const on = followedSet.has(k);
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? `✓ ${t('following')}` : `+ ${t('follow')}`;
    } catch (err) { toast(errMsg(err), true); }
  });
}
export const medal = (m) => (m ? html`<span class="badge ${m}">${m === 'gold' ? '🥇' : m === 'silver' ? '🥈' : '🥉'}</span>` : '');
export { raw };

/** Grid match card (BIFA+ match). */
export function matchCard(m0) {
  const st = m0.state;
  const live = ['live', 'paused'].includes(m0.status);
  const sc = st?.mode === 'points' && st.rounds && live ? { a: st.rounds.at(-1).a, b: st.rounds.at(-1).b } : m0.score;
  const p = (x, k) => html`<div class="p ${m0.winner && x?.reg === m0.winner ? 'win' : ''}">${x?.name ? avatar(x.name) : html`<span class="avatar ghost">?</span>`}<span>${x?.name || x?.placeholder || t('tbd')}</span><span class="s">${sc ? sc[k] : ''}</span></div>`;
  return html`<a class="mcard lift ${live ? 'is-live' : ''}" href="/match/${m0.id}" data-link>
    <div class="top"><span>${sportIcon(m0.sport)} ${m0.division || ''}</span>${statusBadge(m0.status) || (m0.scheduled_at ? html`<span class="badge">${fmtDate(m0.scheduled_at, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>` : '')}</div>
    ${p(m0.a, 'a')}${p(m0.b, 'b')}
    <div class="meta">${m0.tournament || ''}${m0.area ? ` · ${m0.area}` : ''}</div></a>`;
}

/** Display score: for live round-based points sports, the current round's points; otherwise the result score. */
export function liveScore(m) {
  const st = m.state;
  if (st?.mode === 'points' && st.rounds && ['live', 'paused'].includes(m.status)) return { a: st.rounds.at(-1).a, b: st.rounds.at(-1).b };
  return m.score || { a: 0, b: 0 };
}

/** Real flag image (SVG, works on every OS – emoji flags show as letters on Windows). */
const FLAG_CODES = new Set(['br', 'ru', 'in', 'cn', 'za', 'ae', 'ir', 'et', 'eg', 'id', 'sa', 'uz', 'kz', 'kg', 'rs', 'qa', 'my', 'bh', 'kr', 'om', 'tr', 'by', 'ar', 'mx', 'co', 'pe', 'zw', 'gr', 'iq', 'th', 'kw', 'dz', 'ma', 'mn', 'pk', 'lb', 'tm', 'ng', 'cm', 'bo']);
export const flagImg = (cc, cls = '') => {
  const c = String(cc || '').toLowerCase();
  return FLAG_CODES.has(c) ? html`<img class="flag-img ${cls}" src="/img/flags/${c}.svg" alt="" width="24" height="18" loading="lazy">` : '';
};
