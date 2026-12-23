// Sport-specific scoring engines. Each engine is a pure reducer:
//   init(config) → state,  apply(state, event, config) → state (throws ScoringError on illegal events),
//   result(state, config, opts) → { winner: 'a'|'b'|null, score_a, score_b, summary, decided }
// The service layer persists every event (append-only) and rebuilds state by replaying non-voided events,
// which gives undo, offline replay and a full audit trail for free.

export class ScoringError extends Error {
  constructor(code) { super(code); this.code = code; }
}
const side = (e) => {
  if (e.side !== 'a' && e.side !== 'b') throw new ScoringError('invalid_side');
  return e.side;
};
const other = (s) => (s === 'a' ? 'b' : 'a');
const clone = (s) => structuredClone(s);

// ── Shared clock + lifecycle handling ──
function baseState(extra) {
  return { status: 'ready', clock: { running: false, elapsed_ms: 0, started_at: null }, period: 1, penalties: { a: [], b: [] }, log: 0, ...extra };
}
function clockElapsed(clock, now) {
  return clock.elapsed_ms + (clock.running && clock.started_at ? now - Date.parse(clock.started_at) : 0);
}
function lifecycle(s, e, now) {
  switch (e.type) {
    case 'start':
      if (s.status === 'finished') throw new ScoringError('already_finished');
      s.status = 'live';
      return true;
    case 'clock_start':
      if (!s.clock.running) { s.clock.running = true; s.clock.started_at = new Date(now).toISOString(); }
      if (s.status === 'ready' || s.status === 'paused') s.status = 'live';
      return true;
    case 'clock_stop':
      if (s.clock.running) { s.clock.elapsed_ms = clockElapsed(s.clock, now); s.clock.running = false; s.clock.started_at = null; }
      return true;
    case 'clock_set':
      s.clock = { running: false, elapsed_ms: Math.max(0, Number(e.elapsed_ms) || 0), started_at: null };
      return true;
    case 'pause':
      lifecycle(s, { type: 'clock_stop' }, now);
      s.status = 'paused';
      return true;
    case 'resume':
      s.status = 'live';
      return true;
    case 'next_period':
      lifecycle(s, { type: 'clock_stop' }, now);
      s.period += 1;
      s.clock.elapsed_ms = 0;
      return true;
    case 'decision': // stoppage, walkover, disqualification, submission, referee decision
      s.decision = { side: side(e), method: String(e.method || 'decision').slice(0, 20) };
      lifecycle(s, { type: 'clock_stop' }, now);
      s.status = 'finished';
      return true;
    case 'end':
      lifecycle(s, { type: 'clock_stop' }, now);
      s.status = 'finished';
      return true;
    default:
      return false;
  }
}
function guardLive(s) {
  if (s.status === 'finished') throw new ScoringError('match_finished');
}
function decisionResult(s, sa, sb, summary) {
  if (s.decision) return { winner: s.decision.side, score_a: sa, score_b: sb, summary: `${summary} (${s.decision.method})`, decided: true };
  return null;
}

// ── Goals (football, handball) ──
const goals = {
  init: () => baseState({ score: { a: 0, b: 0 }, cards: { a: [], b: [] }, shootout: null }),
  apply(s0, e, cfg, now) {
    const s = clone(s0);
    if (lifecycle(s, e, now)) return s;
    guardLive(s);
    if (e.type === 'goal') s.score[side(e)] += 1;
    else if (e.type === 'card') {
      if (!cfg.cards?.includes(e.color)) throw new ScoringError('invalid_card');
      s.cards[side(e)].push({ color: e.color, player: e.player ?? null, minute: e.minute ?? null });
    } else if (e.type === 'shootout_kick') {
      s.shootout ??= { a: 0, b: 0, kicks: [] };
      s.shootout.kicks.push({ side: side(e), scored: !!e.scored });
      if (e.scored) s.shootout[side(e)] += 1;
    } else throw new ScoringError('unknown_event');
    return s;
  },
  result(s, _cfg, { allowDraw } = {}) {
    const summary = `${s.score.a}–${s.score.b}${s.shootout ? ` (pens ${s.shootout.a}–${s.shootout.b})` : ''}`;
    const d = decisionResult(s, s.score.a, s.score.b, summary);
    if (d) return d;
    let winner = s.score.a > s.score.b ? 'a' : s.score.b > s.score.a ? 'b' : null;
    if (!winner && s.shootout) winner = s.shootout.a > s.shootout.b ? 'a' : s.shootout.b > s.shootout.a ? 'b' : null;
    return { winner, score_a: s.score.a, score_b: s.score.b, summary, decided: !!winner || !!allowDraw };
  },
};

// ── Points by periods (basketball) ──
const pointsPeriods = {
  init: () => baseState({ score: { a: 0, b: 0 }, by_period: [{ a: 0, b: 0 }], fouls: { a: 0, b: 0 } }),
  apply(s0, e, cfg, now) {
    const s = clone(s0);
    if (e.type === 'next_period') { lifecycle(s, e, now); s.by_period.push({ a: 0, b: 0 }); return s; }
    if (lifecycle(s, e, now)) return s;
    guardLive(s);
    if (e.type === 'score') {
      const v = Number(e.value);
      if (!(cfg.point_values || [1, 2, 3]).includes(v)) throw new ScoringError('invalid_value');
      s.score[side(e)] += v;
      s.by_period[s.period - 1][side(e)] += v;
    } else if (e.type === 'foul') s.fouls[side(e)] += 1;
    else throw new ScoringError('unknown_event');
    return s;
  },
  result(s, _c, { allowDraw } = {}) {
    const summary = `${s.score.a}–${s.score.b}`;
    const d = decisionResult(s, s.score.a, s.score.b, summary);
    if (d) return d;
    const winner = s.score.a > s.score.b ? 'a' : s.score.b > s.score.a ? 'b' : null;
    return { winner, score_a: s.score.a, score_b: s.score.b, summary, decided: !!winner || !!allowDraw };
  },
};

// ── Sets (tennis/padel with games+points, volleyball/table tennis rally sets) ──
const TENNIS_PTS = ['0', '15', '30', '40'];
const sets = {
  init: () => baseState({ sets: [{ a: 0, b: 0 }], game: { a: 0, b: 0 }, tiebreak: false, sets_won: { a: 0, b: 0 }, server: 'a' }),
  apply(s0, e, cfg, now) {
    const s = clone(s0);
    if (lifecycle(s, e, now)) return s;
    guardLive(s);
    if (e.type !== 'point') throw new ScoringError('unknown_event');
    const p = side(e);
    const need = Math.ceil(cfg.best_of / 2);
    const cur = s.sets[s.sets.length - 1];
    const isFinal = s.sets.length === cfg.best_of;
    const winSet = (w) => {
      s.sets_won[w] += 1;
      if (s.sets_won[w] >= need) { s.status = 'finished'; return; }
      s.sets.push({ a: 0, b: 0 });
      s.tiebreak = false;
    };
    if (cfg.game_points) {
      s.game[p] += 1;
      const target = s.tiebreak ? (isFinal && cfg.final_set_tiebreak_points ? cfg.final_set_tiebreak_points : cfg.tiebreak_points) : 4;
      if (s.game[p] >= target && s.game[p] - s.game[other(p)] >= 2) {
        const wasTb = s.tiebreak;
        cur[p] += 1;
        s.game = { a: 0, b: 0 };
        s.server = other(s.server);
        const g = cfg.games_per_set;
        if (wasTb || (cur[p] >= g && cur[p] - cur[other(p)] >= 2)) winSet(p);
        else if (cur.a === cfg.tiebreak_at && cur.b === cfg.tiebreak_at) s.tiebreak = true;
      }
    } else {
      cur[p] += 1;
      const target = isFinal && cfg.final_set_points ? cfg.final_set_points : cfg.set_points;
      if (cur[p] >= target && cur[p] - cur[other(p)] >= (cfg.win_by || 2)) winSet(p);
    }
    return s;
  },
  display(s, cfg) {
    if (!cfg.game_points) return null;
    if (s.tiebreak) return `${s.game.a}-${s.game.b}`;
    const { a, b } = s.game;
    if (a >= 3 && b >= 3) return a === b ? 'Deuce' : a > b ? 'Adv A' : 'Adv B';
    return `${TENNIS_PTS[Math.min(a, 3)]}-${TENNIS_PTS[Math.min(b, 3)]}`;
  },
  result(s, cfg) {
    const summary = s.sets.filter((x) => x.a + x.b > 0).map((x) => `${x.a}-${x.b}`).join(', ');
    const d = decisionResult(s, s.sets_won.a, s.sets_won.b, summary);
    if (d) return d;
    const need = Math.ceil(cfg.best_of / 2);
    const winner = s.sets_won.a >= need ? 'a' : s.sets_won.b >= need ? 'b' : null;
    return { winner, score_a: s.sets_won.a, score_b: s.sets_won.b, summary, decided: !!winner };
  },
};

// ── Runs (cricket) ──
const runs = {
  init: () => baseState({ innings: [{ batting: 'a', runs: 0, wickets: 0, balls: 0 }], target: null }),
  apply(s0, e, cfg, now) {
    const s = clone(s0);
    if (lifecycle(s, e, now)) return s;
    guardLive(s);
    const inn = s.innings[s.innings.length - 1];
    const maxBalls = cfg.overs * cfg.balls_per_over;
    switch (e.type) {
      case 'set_batting':
        if (inn.balls || inn.runs) throw new ScoringError('innings_started');
        inn.batting = side(e);
        break;
      case 'ball': {
        const r = Number(e.runs || 0);
        if (!Number.isInteger(r) || r < 0 || r > 7) throw new ScoringError('invalid_runs');
        inn.runs += r;
        if (e.extra === 'wide' || e.extra === 'no_ball') inn.runs += 1;
        else inn.balls += 1;
        if (e.wicket) inn.wickets += 1;
        break;
      }
      case 'end_innings':
        break;
      default:
        throw new ScoringError('unknown_event');
    }
    const over = inn.wickets >= cfg.max_wickets || inn.balls >= maxBalls || e.type === 'end_innings';
    const chasing = s.innings.length === 2;
    if (chasing && inn.runs >= s.target) s.status = 'finished';
    else if (over) {
      if (chasing) s.status = 'finished';
      else { s.target = inn.runs + 1; s.innings.push({ batting: other(inn.batting), runs: 0, wickets: 0, balls: 0 }); }
    }
    return s;
  },
  result(s, cfg) {
    const tot = { a: 0, b: 0 };
    for (const i of s.innings) tot[i.batting] = i.runs;
    const fmt = (i) => `${i.runs}/${i.wickets} (${Math.floor(i.balls / cfg.balls_per_over)}.${i.balls % cfg.balls_per_over})`;
    const summary = s.innings.map(fmt).join(' v ');
    const d = decisionResult(s, tot.a, tot.b, summary);
    if (d) return d;
    const done = s.status === 'finished' && s.innings.length === 2;
    const winner = !done ? null : tot.a > tot.b ? 'a' : tot.b > tot.a ? 'b' : null;
    return { winner, score_a: tot.a, score_b: tot.b, summary, decided: done };
  },
};

// ── Point-based combat (karate, wrestling, jiu-jitsu) ──
const combatPoints = {
  init: () => baseState({ score: { a: 0, b: 0 }, first_score: null }),
  apply(s0, e, cfg, now) {
    const s = clone(s0);
    if (lifecycle(s, e, now)) return s;
    guardLive(s);
    const p = side(e);
    if (e.type === 'score') {
      const vals = Object.values(cfg.point_values || {});
      const v = typeof e.technique === 'string' ? cfg.point_values?.[e.technique] : Number(e.value);
      if (v == null || !vals.includes(v)) throw new ScoringError('invalid_value');
      s.score[p] += v;
      if (v > 0) s.first_score ??= p;
      if (cfg.point_gap_win && s.score[p] - s.score[other(p)] >= cfg.point_gap_win) {
        s.decision = { side: p, method: 'PTG' };
        s.status = 'finished';
      }
    } else if (e.type === 'penalty') {
      s.penalties[p].push({ code: e.code ?? 'penalty', at_ms: clockElapsed(s.clock, now) });
      if (cfg.penalty_limit && s.penalties[p].length >= cfg.penalty_limit) {
        s.decision = { side: other(p), method: 'DSQ' };
        s.status = 'finished';
      }
    } else throw new ScoringError('unknown_event');
    return s;
  },
  result(s, cfg) {
    const summary = `${s.score.a}–${s.score.b}`;
    const d = decisionResult(s, s.score.a, s.score.b, summary);
    if (d) return d;
    let winner = s.score.a > s.score.b ? 'a' : s.score.b > s.score.a ? 'b' : null;
    if (!winner && cfg.senshu && s.first_score) winner = s.first_score;
    if (!winner && s.penalties.a.length !== s.penalties.b.length) winner = s.penalties.a.length < s.penalties.b.length ? 'a' : 'b';
    return { winner, score_a: s.score.a, score_b: s.score.b, summary, decided: !!winner };
  },
};

// ── Round-based combat (taekwondo best-of-rounds; boxing/kickboxing/MMA 10-point-must judges) ──
const combatRounds = {
  init: (cfg) => baseState({ rounds: [{ a: 0, b: 0, cards: [], pen: { a: 0, b: 0 } }], rounds_won: { a: 0, b: 0 }, mode: cfg.scoring === '10-point-must' ? 'judges' : 'points' }),
  apply(s0, e, cfg, now) {
    const s = clone(s0);
    const cur = s.rounds[s.rounds.length - 1];
    if (e.type === 'next_period') {
      if (s.mode === 'points') this._closeRound(s, cfg);
      if (s.status === 'finished') return s;
      if (s.rounds.length >= cfg.rounds && s.mode === 'judges') throw new ScoringError('no_more_rounds');
      lifecycle(s, e, now);
      s.rounds.push({ a: 0, b: 0, cards: [], pen: { a: 0, b: 0 } });
      return s;
    }
    if (e.type === 'end' && s.mode === 'points' && !cur.closed) this._closeRound(s, cfg);
    if (lifecycle(s, e, now)) return s;
    guardLive(s);
    const p = e.type === 'judge_card' ? null : side(e);
    if (e.type === 'score' && s.mode === 'points') {
      const v = Number(e.value);
      if (!(cfg.point_values || []).includes(v)) throw new ScoringError('invalid_value');
      cur[p] += v;
      if (cfg.point_gap_win && cur[p] - cur[other(p)] >= cfg.point_gap_win) this._closeRound(s, cfg, p, 'PTG');
    } else if (e.type === 'judge_card' && s.mode === 'judges') {
      const a = Number(e.a), b = Number(e.b);
      if (![a, b].every((x) => (cfg.point_values || []).includes(x))) throw new ScoringError('invalid_card');
      const judge = Number(e.judge);
      if (!Number.isInteger(judge) || judge < 1 || judge > cfg.judges) throw new ScoringError('invalid_judge');
      cur.cards = cur.cards.filter((c) => c.judge !== judge);
      cur.cards.push({ judge, a, b });
    } else if (e.type === 'penalty') {
      s.penalties[p].push({ code: e.code ?? cfg.penalty, round: s.rounds.length });
      cur.pen[p] += 1;
      if (s.mode === 'points' && cfg.penalty === 'gam-jeom') cur[other(p)] += 1;
      if (cfg.penalty_limit && cur.pen[p] >= cfg.penalty_limit) {
        if (s.mode === 'points') this._closeRound(s, cfg, other(p), 'PUN');
        else { s.decision = { side: other(p), method: 'DSQ' }; s.status = 'finished'; }
      }
    } else throw new ScoringError('unknown_event');
    return s;
  },
  _closeRound(s, cfg, forced, method) {
    const cur = s.rounds[s.rounds.length - 1];
    if (cur.closed) return;
    const w = forced ?? (cur.a > cur.b ? 'a' : cur.b > cur.a ? 'b' : null);
    cur.closed = true;
    cur.winner = w;
    cur.method = method ?? 'PTS';
    if (w) s.rounds_won[w] += 1;
    const need = Math.ceil(cfg.rounds / 2);
    if (s.rounds_won.a >= need || s.rounds_won.b >= need) s.status = 'finished';
  },
  judgeTotals(s, cfg) {
    // Per judge: total over rounds, minus penalty deductions for 'minus-point' systems; winner by judge majority.
    const totals = {};
    for (const r of s.rounds) for (const c of r.cards) {
      totals[c.judge] ??= { a: 0, b: 0 };
      totals[c.judge].a += c.a - (cfg.penalty === 'minus-point' ? r.pen.a : 0);
      totals[c.judge].b += c.b - (cfg.penalty === 'minus-point' ? r.pen.b : 0);
    }
    const votes = { a: 0, b: 0 };
    for (const t of Object.values(totals)) if (t.a !== t.b) votes[t.a > t.b ? 'a' : 'b'] += 1;
    return { totals, votes };
  },
  result(s, cfg) {
    if (s.mode === 'judges') {
      const { totals, votes } = this.judgeTotals(s, cfg);
      const summary = Object.entries(totals).map(([j, t]) => `J${j} ${t.a}-${t.b}`).join(', ') || 'no cards';
      const d = decisionResult(s, votes.a, votes.b, summary);
      if (d) return d;
      const complete = Object.keys(totals).length === cfg.judges && s.rounds.every((r) => r.cards.length === cfg.judges);
      const winner = votes.a > votes.b ? 'a' : votes.b > votes.a ? 'b' : null;
      return { winner, score_a: votes.a, score_b: votes.b, summary: `${summary} (${votes.a}-${votes.b} judges)`, decided: complete && !!winner };
    }
    const summary = s.rounds.map((r) => `${r.a}-${r.b}`).join(', ');
    const d = decisionResult(s, s.rounds_won.a, s.rounds_won.b, summary);
    if (d) return d;
    const need = Math.ceil(cfg.rounds / 2);
    const winner = s.rounds_won.a >= need ? 'a' : s.rounds_won.b >= need ? 'b' : null;
    return { winner, score_a: s.rounds_won.a, score_b: s.rounds_won.b, summary, decided: !!winner };
  },
};

// ── Judo ──
const judo = {
  init: () => baseState({ wazaari: { a: 0, b: 0 }, ippon: null, golden_score: false }),
  apply(s0, e, cfg, now) {
    const s = clone(s0);
    if (e.type === 'golden_score') { s.golden_score = true; s.clock.elapsed_ms = 0; return s; }
    if (lifecycle(s, e, now)) return s;
    guardLive(s);
    const p = side(e);
    if (e.type === 'score') {
      if (e.kind === 'ippon') { s.ippon = p; s.decision = { side: p, method: 'IPP' }; s.status = 'finished'; }
      else if (e.kind === 'waza-ari') {
        s.wazaari[p] += 1;
        if (s.wazaari[p] >= 2) { s.decision = { side: p, method: 'WAZ2' }; s.status = 'finished'; }
        else if (s.golden_score) { s.decision = { side: p, method: 'GS' }; s.status = 'finished'; }
      } else throw new ScoringError('invalid_value');
    } else if (e.type === 'penalty') {
      s.penalties[p].push({ code: 'shido' });
      if (s.penalties[p].length >= (cfg.penalty_limit || 3)) { s.decision = { side: other(p), method: 'HSK' }; s.status = 'finished'; }
    } else throw new ScoringError('unknown_event');
    return s;
  },
  result(s) {
    const summary = `W ${s.wazaari.a}–${s.wazaari.b}, S ${s.penalties.a.length}–${s.penalties.b.length}`;
    const d = decisionResult(s, s.wazaari.a, s.wazaari.b, summary);
    if (d) return d;
    const winner = s.wazaari.a > s.wazaari.b ? 'a' : s.wazaari.b > s.wazaari.a ? 'b' : null;
    return { winner, score_a: s.wazaari.a, score_b: s.wazaari.b, summary, decided: !!winner };
  },
};

// ── Timed heats (swimming, athletics): one "match" holds a heat; results are per lane ──
const timed = {
  init: () => baseState({ lanes: [], times: {} }),
  apply(s0, e, cfg, now) {
    const s = clone(s0);
    if (lifecycle(s, e, now)) return s;
    guardLive(s);
    if (e.type === 'time') {
      const lane = s.lanes.find((l) => l.regId === Number(e.regId));
      if (!lane) throw new ScoringError('not_in_heat');
      const ms = Number(e.time_ms);
      if (!(ms > 0)) throw new ScoringError('invalid_time');
      s.times[lane.regId] = { ms, status: 'OK' };
    } else if (e.type === 'dq' || e.type === 'dns') {
      const lane = s.lanes.find((l) => l.regId === Number(e.regId));
      if (!lane) throw new ScoringError('not_in_heat');
      s.times[lane.regId] = { ms: null, status: e.type.toUpperCase() };
    } else throw new ScoringError('unknown_event');
    return s;
  },
  ranking(s, cfg) {
    return s.lanes
      .map((l) => ({ regId: l.regId, lane: l.lane, ...(s.times[l.regId] || { ms: null, status: 'PENDING' }) }))
      .sort((x, y) => (x.ms == null) - (y.ms == null) || (cfg.lower_is_better === false ? y.ms - x.ms : x.ms - y.ms));
  },
  result(s, cfg) {
    const r = this.ranking(s, cfg);
    const fmt = (ms) => (ms == null ? '—' : `${Math.floor(ms / 60000) ? Math.floor(ms / 60000) + ':' : ''}${((ms % 60000) / 1000).toFixed(2)}`);
    return { winner: null, score_a: 0, score_b: 0, summary: r.map((x) => `L${x.lane} ${x.status === 'OK' ? fmt(x.ms) : x.status}`).join(', '), decided: r.every((x) => x.status !== 'PENDING'), ranking: r };
  },
};

export const ENGINES = { goals, points_periods: pointsPeriods, sets, runs, combat_points: combatPoints, combat_rounds: combatRounds, judo, timed };

export function engineFor(code) {
  const e = ENGINES[code];
  if (!e) throw new ScoringError('unknown_engine');
  return e;
}

/** Replay a list of events (oldest first) with void handling (type 'undo' voids target seq). */
export function replay(engineCode, cfg, events, initialExtra = {}) {
  const eng = engineFor(engineCode);
  const voided = new Set(events.filter((e) => e.type === 'undo').map((e) => Number(e.payload?.target_seq)));
  let s = { ...eng.init(cfg), ...initialExtra };
  for (const ev of events) {
    if (ev.type === 'undo' || voided.has(ev.seq)) continue;
    s = eng.apply(s, { type: ev.type, ...(ev.payload || {}) }, cfg, Date.parse(ev.created_at) || Date.now());
  }
  return s;
}

export { clockElapsed };
