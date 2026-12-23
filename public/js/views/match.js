// Live spectator scoreboard for a BIFA+ match (real-time via WebSocket).
import { get, html, subscribe } from '../core.js';
import { t, fmtDate } from '../i18n.js';
import { statusBadge } from './components.js';

export function clockText(state, cfg) {
  if (!state?.clock) return '';
  const el = state.clock.elapsed_ms + (state.clock.running && state.clock.started_at ? Date.now() - Date.parse(state.clock.started_at) : 0);
  const limit = (cfg.round_seconds || cfg.bout_seconds || (cfg.period_minutes ? cfg.period_minutes * 60 : 0)) * 1000;
  const ms = limit && !state.golden_score ? Math.max(0, limit - el) : el;
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Engine-specific detail lines (sets, rounds, penalties, innings…). */
export function details(m) {
  const s = m.state;
  if (!s) return '';
  switch (m.engine) {
    case 'sets': return html`<p>${s.sets.map((x) => `${x.a}-${x.b}`).join('  ')}${s.game && (s.game.a || s.game.b) ? `  (${s.game.a}-${s.game.b})` : ''}</p>`;
    case 'combat_rounds': return html`${s.mode === 'points' ? html`<p class="small muted">Rounds ${s.rounds_won.a} – ${s.rounds_won.b}</p>` : ''}<p>${s.rounds.map((r, i) => `R${i + 1}: ${s.mode === 'judges' ? `${r.cards.length} cards` : `${r.a}-${r.b}`}`).join(' · ')}</p><p class="small muted">${t('penalty')}: ${s.penalties.a.length} – ${s.penalties.b.length}</p>`;
    case 'combat_points': return html`<p class="small muted">${t('penalty')}: ${s.penalties.a.length} – ${s.penalties.b.length}${s.first_score ? ` · first score: ${s.first_score.toUpperCase()}` : ''}</p>`;
    case 'judo': return html`<p class="small muted">Waza-ari ${s.wazaari.a} – ${s.wazaari.b} · Shido ${s.penalties.a.length} – ${s.penalties.b.length}${s.golden_score ? ' · GOLDEN SCORE' : ''}</p>`;
    case 'goals': return html`<p class="small muted">🟨 ${s.cards.a.filter((c) => c.color === 'yellow').length} – ${s.cards.b.filter((c) => c.color === 'yellow').length} · 🟥 ${s.cards.a.filter((c) => c.color === 'red').length} – ${s.cards.b.filter((c) => c.color === 'red').length}</p>`;
    case 'points_periods': return html`<p>${s.by_period.map((p, i) => `Q${i + 1} ${p.a}-${p.b}`).join(' · ')}</p>`;
    case 'runs': return html`<p>${s.innings.map((i) => `${i.batting.toUpperCase()}: ${i.runs}/${i.wickets} (${Math.floor(i.balls / 6)}.${i.balls % 6})`).join(' · ')}${s.target ? ` · target ${s.target}` : ''}</p>`;
    default: return '';
  }
}

export function scoreboard(m) {
  let sc = m.score || { a: 0, b: 0 };
  // Round-based points sports: while live, the big number is the current round's points (rounds won shown below).
  const st = m.state;
  if (st?.mode === 'points' && st.rounds && st.status !== 'finished') { const r = st.rounds[st.rounds.length - 1]; sc = { a: r.a, b: r.b }; }
  return html`<div class="card"><div class="scoreboard">
      <div class="nm">${m.a?.name || m.a?.placeholder || t('tbd')}</div>
      <div><div class="big">${sc.a} – ${sc.b}</div><div class="clock" data-clock>${clockText(m.state, m.sport_config || {})}</div>${m.state?.period ? html`<div class="small muted">${t('round')} ${m.state.period}</div>` : ''}</div>
      <div class="nm">${m.b?.name || m.b?.placeholder || t('tbd')}</div>
    </div><div style="text-align:center">${statusBadge(m.status)} ${m.status === 'verified' ? '' : m.state ? html`<span class="badge">${t('unofficial')}</span>` : ''}${details(m)}${m.summary ? html`<p class="small muted">${m.summary}</p>` : ''}</div></div>`;
}

export async function render(main, { id }) {
  let m = await get(`/public/matches/${id}`);
  const draw = () => {
    main.innerHTML = String(html`<p class="small"><a href="/tournaments/${m.tournament_id}?division=${m.division_id}" data-link>← ${m.tournament} · ${m.division}</a></p>
      ${scoreboard(m)}
      <p class="small muted" style="text-align:center"><bdi>${m.area || ''}</bdi> · <bdi>${m.scheduled_at ? fmtDate(m.scheduled_at, { dateStyle: 'medium', timeStyle: 'short' }) : ''}</bdi></p>
      ${m.stream ? html`<p style="text-align:center"><a class="btn primary" href="/live/${m.stream.id}" data-link>▶ ${t('watch')}</a></p>` : ''}`);
  };
  draw();
  const tick = setInterval(() => { const c = main.querySelector('[data-clock]'); if (c && m.state?.clock?.running) c.textContent = clockText(m.state, m.sport_config); }, 250);
  const unsub = subscribe(`match:${id}`, async () => { m = await get(`/public/matches/${id}`); draw(); });
  return () => { clearInterval(tick); unsub(); };
}
