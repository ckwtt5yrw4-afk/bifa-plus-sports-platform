// Tournament engine: draws → schedule → live scoring → verification → progression → placements → rankings.
import { json, tx } from '../db.js';
import { HttpError } from '../http.js';
import { publish } from '../realtime.js';
import * as D from './draw.js';
import { engineFor, replay, ScoringError } from './scoring.js';
import { notify, followersOf } from './notifications.js';

// ───────────── helpers ─────────────
export const getDivision = (db, id) => {
  const d = db.prepare(`SELECT d.*, t.sport, t.status t_status, t.name t_name, t.id tournament_id, t.is_official
                        FROM divisions d JOIN tournaments t ON t.id=d.tournament_id WHERE d.id=?`).get(id);
  if (!d) throw new HttpError(404, 'division_not_found');
  d.format_config = json(d.format_config, {});
  return d;
};
export const getSport = (db, code) => {
  const s = db.prepare('SELECT * FROM sports WHERE code=?').get(code);
  if (!s) throw new HttpError(404, 'sport_not_found');
  return { ...s, config: json(s.config, {}), ranking_config: json(s.ranking_config, {}) };
};

/** Approved entries with their organization and current ranking points in this sport (rolling window). */
export function divisionEntries(db, division) {
  const sport = getSport(db, division.sport);
  const months = sport.ranking_config.window_months || 12;
  return db.prepare(`
    SELECT r.id regId, r.organization_id orgId, r.athlete_id, r.team_id,
      COALESCE((SELECT SUM(points) FROM ranking_points rp
                WHERE rp.sport=? AND ((r.athlete_id IS NOT NULL AND rp.athlete_id=r.athlete_id) OR (r.team_id IS NOT NULL AND rp.team_id=r.team_id))
                  AND rp.awarded_at > datetime('now', ?)), 0) points
    FROM registrations r WHERE r.division_id=? AND r.status='approved' ORDER BY r.id`)
    .all(division.sport, `-${months} months`, division.id);
}

function insertMatch(db, m) {
  const r = db.prepare(`INSERT INTO matches(division_id,stage,group_label,round,position,reg_a,reg_b,is_bye,status,state)
                        VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run(m.division_id, m.stage, m.group_label ?? null, m.round, m.position, m.reg_a ?? null, m.reg_b ?? null, m.is_bye ? 1 : 0, m.status ?? 'scheduled', JSON.stringify(m.state ?? {}));
  return Number(r.lastInsertRowid);
}

/** Build a KO bracket from slot list (length = power of two). Returns match ids per round. */
function buildBracket(db, divisionId, slots, { stage = 'main', thirdPlace = false, sources = null } = {}) {
  const size = slots.length;
  const rounds = Math.log2(size);
  const ids = [];
  for (let r = 1; r <= rounds; r++) {
    ids[r] = [];
    const count = size / 2 ** r;
    for (let p = 0; p < count; p++) {
      const m = { division_id: divisionId, stage, round: r, position: p + 1 };
      if (r === 1) {
        m.reg_a = slots[2 * p]?.regId ?? null;
        m.reg_b = slots[2 * p + 1]?.regId ?? null;
        if (sources) m.state = { source_a: sources[2 * p], source_b: sources[2 * p + 1] };
        else if (!m.reg_a || !m.reg_b) m.is_bye = 1;
      }
      ids[r].push(insertMatch(db, m));
    }
  }
  const link = db.prepare('UPDATE matches SET next_match_id=?, next_slot=? WHERE id=?');
  for (let r = 1; r < rounds; r++) ids[r].forEach((id, p) => link.run(ids[r + 1][Math.floor(p / 2)], p % 2 ? 'b' : 'a', id));
  if (thirdPlace && rounds >= 2) {
    const tp = insertMatch(db, { division_id: divisionId, stage: 'third_place', round: rounds, position: 2 });
    const l = db.prepare('UPDATE matches SET loser_next_match_id=?, loser_next_slot=? WHERE id=?');
    ids[rounds - 1].forEach((id, p) => l.run(tp, p % 2 ? 'b' : 'a', id));
  }
  return ids;
}

/** Resolve bye matches: winner advances automatically (repeatable after manual adjustments). */
function resolveByes(db, divisionId) {
  const byes = db.prepare("SELECT * FROM matches WHERE division_id=? AND is_bye=1 AND stage IN ('main','knockout') AND round=1").all(divisionId);
  for (const m of byes) {
    const w = m.reg_a ?? m.reg_b;
    db.prepare("UPDATE matches SET status=?, winner_reg=?, result_summary='BYE' WHERE id=?").run(w ? 'walkover' : 'cancelled', w, m.id);
    if (m.next_match_id) db.prepare(`UPDATE matches SET reg_${m.next_slot}=? WHERE id=?`).run(w, m.next_match_id);
  }
}

// ───────────── Draw generation ─────────────
export function generateDraw(db, divisionId, { seed = Date.now(), actorId } = {}) {
  const div = getDivision(db, divisionId);
  if (['approved', 'published'].includes(div.draw_status)) throw new HttpError(409, 'draw_already_approved');
  if (!D.SUPPORTED_FORMATS.includes(div.format)) throw new HttpError(422, 'format_not_supported_yet');
  const started = db.prepare("SELECT COUNT(*) n FROM matches m JOIN score_events e ON e.match_id=m.id WHERE m.division_id=?").get(divisionId).n;
  if (started) throw new HttpError(409, 'scoring_already_started');
  const entries = divisionEntries(db, div);
  if (entries.length < 2) throw new HttpError(422, 'not_enough_approved_registrations');
  const sport = getSport(db, div.sport);
  const opts = { seeding: div.seeding, separateSameOrg: !!div.separate_same_org, seed };
  const report = { format: div.format, participants: entries.length, seed };

  tx(db, () => {
    db.prepare('UPDATE matches SET next_match_id=NULL, loser_next_match_id=NULL WHERE division_id=?').run(divisionId);
    db.prepare('DELETE FROM matches WHERE division_id=?').run(divisionId);
    if (div.format === 'single_elimination') {
      const b = D.singleEliminationSlots(entries, opts);
      buildBracket(db, divisionId, b.slots, { thirdPlace: !!div.format_config.third_place });
      resolveByes(db, divisionId);
      Object.assign(report, { bracket_size: b.size, byes: b.byes, ranking_seeded: b.useRanking, org_conflict_cost: D.orgConflictCost(b.slots) });
    } else if (div.format === 'round_robin') {
      D.roundRobinRounds(D.shuffle(entries, D.mulberry32(seed))).forEach((pairs, r) =>
        pairs.forEach(([a, b], p) => insertMatch(db, { division_id: divisionId, stage: 'group', group_label: 'A', round: r + 1, position: p + 1, reg_a: a.regId, reg_b: b.regId })));
      report.rounds = entries.length - 1 + (entries.length % 2);
    } else if (div.format === 'groups_knockout') {
      const groupSize = div.format_config.group_size || 4;
      const advance = div.format_config.advance || 2;
      const gCount = Math.max(2, Math.round(entries.length / groupSize));
      const groups = D.makeGroups(entries, gCount, opts);
      groups.forEach((g, gi) => D.roundRobinRounds(g).forEach((pairs, r) => pairs.forEach(([a, b], p) =>
        insertMatch(db, { division_id: divisionId, stage: 'group', group_label: D.groupLabel(gi), round: r + 1, position: p + 1, reg_a: a.regId, reg_b: b.regId }))));
      const sources = D.knockoutSources(gCount, advance);
      buildBracket(db, divisionId, sources.map(() => null), { stage: 'knockout', thirdPlace: !!div.format_config.third_place, sources });
      report.groups = groups.map((g, i) => ({ group: D.groupLabel(i), size: g.length }));
    } else if (div.format === 'timed_heats') {
      D.timedHeats(entries, sport.config.lanes || 8).forEach((heat, i) =>
        insertMatch(db, { division_id: divisionId, stage: 'heat', round: 1, position: i + 1, state: { lanes: heat.map((e) => ({ regId: e.regId, lane: e.lane })) } }));
    }
    db.prepare("UPDATE divisions SET draw_status='generated' WHERE id=?").run(divisionId);
    db.prepare('INSERT INTO audit_log(actor_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?)')
      .run(actorId ?? null, 'draw.generate', 'division', divisionId, JSON.stringify(report));
  });
  return report;
}

/** Admin adjustment: swap two registrations everywhere in the not-yet-approved draw. */
export function swapInDraw(db, divisionId, regX, regY, actorId) {
  const div = getDivision(db, divisionId);
  if (div.draw_status !== 'generated') throw new HttpError(409, 'draw_not_editable');
  tx(db, () => {
    const ms = db.prepare('SELECT * FROM matches WHERE division_id=?').all(divisionId);
    // undo bye propagation, then re-apply after the swap
    for (const m of ms.filter((m) => m.round > 1 && m.stage !== 'group')) db.prepare('UPDATE matches SET reg_a=NULL, reg_b=NULL WHERE id=?').run(m.id);
    const sw = (v) => (v === regX ? regY : v === regY ? regX : v);
    for (const m of ms) {
      if (m.round > 1 && m.stage !== 'group') continue;
      const st = json(m.state, {});
      if (st.lanes) st.lanes = st.lanes.map((l) => ({ ...l, regId: sw(l.regId) }));
      const a = sw(m.reg_a), b = sw(m.reg_b);
      db.prepare("UPDATE matches SET reg_a=?, reg_b=?, is_bye=?, status='scheduled', winner_reg=NULL, result_summary=NULL, state=? WHERE id=?")
        .run(a, b, m.stage === 'group' || m.stage === 'heat' || st.source_a ? 0 : !a || !b ? 1 : 0, JSON.stringify(st), m.id);
    }
    resolveByes(db, divisionId);
    db.prepare('INSERT INTO audit_log(actor_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?)')
      .run(actorId, 'draw.swap', 'division', divisionId, JSON.stringify({ regX, regY }));
  });
}

export function setDrawStatus(db, divisionId, status, actorId) {
  const div = getDivision(db, divisionId);
  const allowed = { approved: ['generated'], published: ['approved'], generated: ['approved'] };
  if (!allowed[status]?.includes(div.draw_status)) throw new HttpError(409, `cannot_${status}_from_${div.draw_status}`);
  db.prepare('UPDATE divisions SET draw_status=? WHERE id=?').run(status, divisionId);
  db.prepare('INSERT INTO audit_log(actor_id,action,entity_type,entity_id) VALUES (?,?,?,?)').run(actorId, `draw.${status}`, 'division', divisionId);
  if (status === 'published') {
    const pending = db.prepare("SELECT COUNT(*) n FROM divisions WHERE tournament_id=? AND draw_status<>'published'").get(div.tournament_id).n;
    if (!pending) db.prepare("UPDATE tournaments SET status='draws_published' WHERE id=? AND status IN ('published','registration_open','registration_closed')").run(div.tournament_id);
    const users = new Set([
      ...followersOf(db, [['tournament', div.tournament_id], ['sport', div.sport]]),
      ...db.prepare(`SELECT DISTINCT u.id FROM users u JOIN registrations r ON r.organization_id=u.organization_id WHERE r.division_id=? AND u.role='org_admin'`).all(divisionId).map((r) => r.id),
    ]);
    notify(db, [...users], { type: 'draw_published', dedupeKey: `draw:${divisionId}`, title: `Draw published: ${div.t_name} – ${div.name}`, link: `/tournaments/${div.tournament_id}?division=${divisionId}` });
    publish(`tournament:${div.tournament_id}`, 'draw_published', { divisionId });
  }
}

// ───────────── Scheduling & conflict detection ─────────────
const addMin = (iso, m) => new Date(Date.parse(iso) + m * 60000).toISOString();

export function scheduleTournament(db, tournamentId, actorId) {
  const t = db.prepare('SELECT * FROM tournaments WHERE id=?').get(tournamentId);
  if (!t) throw new HttpError(404, 'tournament_not_found');
  const areas = db.prepare('SELECT id FROM competition_areas WHERE tournament_id=? ORDER BY id').all(tournamentId).map((a) => a.id);
  if (!areas.length) throw new HttpError(422, 'no_competition_areas');
  const divs = db.prepare("SELECT * FROM divisions WHERE tournament_id=? AND draw_status IN ('generated','approved','published')").all(tournamentId);
  if (!divs.length) throw new HttpError(422, 'no_draws');
  const matches = db.prepare(`SELECT m.*, d.match_minutes, d.rest_minutes FROM matches m JOIN divisions d ON d.id=m.division_id
     WHERE d.tournament_id=? AND m.status IN ('scheduled','ready') AND m.is_bye=0 ORDER BY
     CASE m.stage WHEN 'heat' THEN 0 WHEN 'group' THEN 1 WHEN 'main' THEN 2 WHEN 'knockout' THEN 3 ELSE 4 END, m.round, m.division_id, m.position`).all(tournamentId);

  const dayStart = (d) => `${d}T${t.daily_start}:00.000Z`;
  const dayEnd = (d) => `${d}T${t.daily_end}:00.000Z`;
  const areaFree = Object.fromEntries(areas.map((a) => [a, dayStart(t.starts_on)]));
  const partFree = {}; // regId -> earliest start (incl. rest)
  const matchEnd = {}; // matchId -> end
  const feeders = {};
  for (const m of db.prepare('SELECT m.id,m.next_match_id,m.loser_next_match_id FROM matches m JOIN divisions d ON d.id=m.division_id WHERE d.tournament_id=?').all(tournamentId)) {
    for (const n of [m.next_match_id, m.loser_next_match_id]) if (n) (feeders[n] ??= []).push(m.id);
  }
  // Group-stage completion gates the knockout stage of the same division.
  const groupEnd = {};
  const upd = db.prepare('UPDATE matches SET scheduled_at=?, area_id=? WHERE id=?');
  const unscheduled = [];
  tx(db, () => {
    for (const m of matches) {
      let earliest = dayStart(t.starts_on);
      for (const r of [m.reg_a, m.reg_b, ...(json(m.state, {}).lanes || []).map((l) => l.regId)]) if (r && partFree[r] > earliest) earliest = partFree[r];
      for (const f of feeders[m.id] || []) if (matchEnd[f]) { const e = addMin(matchEnd[f], m.rest_minutes); if (e > earliest) earliest = e; }
      if (m.stage === 'knockout' && groupEnd[m.division_id]) { const e = addMin(groupEnd[m.division_id], m.rest_minutes); if (e > earliest) earliest = e; }
      // pick the area that can start soonest
      let best = null;
      for (const a of areas) {
        let start = areaFree[a] > earliest ? areaFree[a] : earliest;
        let day = start.slice(0, 10);
        if (addMin(start, m.match_minutes) > dayEnd(day)) {
          const next = new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10);
          start = dayStart(next);
          day = next;
        }
        if (day > t.ends_on) continue;
        if (!best || start < best.start) best = { area: a, start };
      }
      if (!best) { unscheduled.push(m.id); continue; }
      const end = addMin(best.start, m.match_minutes);
      upd.run(best.start, best.area, m.id);
      areaFree[best.area] = end;
      matchEnd[m.id] = end;
      for (const r of [m.reg_a, m.reg_b, ...(json(m.state, {}).lanes || []).map((l) => l.regId)]) if (r) partFree[r] = addMin(end, m.rest_minutes);
      if (m.stage === 'group' && (!groupEnd[m.division_id] || end > groupEnd[m.division_id])) groupEnd[m.division_id] = end;
    }
    db.prepare('INSERT INTO audit_log(actor_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?)')
      .run(actorId ?? null, 'schedule.generate', 'tournament', tournamentId, JSON.stringify({ scheduled: matches.length - unscheduled.length, unscheduled: unscheduled.length }));
  });
  return { scheduled: matches.length - unscheduled.length, unscheduled, conflicts: detectConflicts(db, tournamentId) };
}

export function detectConflicts(db, tournamentId) {
  const t = db.prepare('SELECT * FROM tournaments WHERE id=?').get(tournamentId);
  const ms = db.prepare(`SELECT m.id, m.reg_a, m.reg_b, m.state, m.area_id, m.scheduled_at, d.match_minutes, d.rest_minutes, d.name division
       FROM matches m JOIN divisions d ON d.id=m.division_id WHERE d.tournament_id=? AND m.scheduled_at IS NOT NULL AND m.status NOT IN ('cancelled','walkover')
       ORDER BY m.scheduled_at`).all(tournamentId);
  const conflicts = [];
  const span = (m) => [Date.parse(m.scheduled_at), Date.parse(m.scheduled_at) + m.match_minutes * 60000];
  for (let i = 0; i < ms.length; i++) {
    const a = ms[i], [as, ae] = span(a);
    const hh = a.scheduled_at.slice(11, 16);
    if (hh < t.daily_start || a.scheduled_at.slice(0, 10) < t.starts_on || a.scheduled_at.slice(0, 10) > t.ends_on) conflicts.push({ type: 'outside_window', matches: [a.id] });
    const partsA = [a.reg_a, a.reg_b, ...(json(a.state, {}).lanes || []).map((l) => l.regId)].filter(Boolean);
    for (let j = i + 1; j < ms.length; j++) {
      const b = ms[j], [bs, be] = span(b);
      if (bs >= ae + 24 * 3600e3) break;
      if (a.area_id === b.area_id && bs < ae && as < be) conflicts.push({ type: 'area_overlap', matches: [a.id, b.id], area_id: a.area_id });
      const partsB = [b.reg_a, b.reg_b, ...(json(b.state, {}).lanes || []).map((l) => l.regId)].filter(Boolean);
      const shared = partsA.filter((p) => partsB.includes(p));
      if (shared.length) {
        if (bs < ae && as < be) conflicts.push({ type: 'participant_double_booked', matches: [a.id, b.id], registrations: shared });
        else if (bs < ae + a.rest_minutes * 60000) conflicts.push({ type: 'insufficient_rest', matches: [a.id, b.id], registrations: shared });
      }
    }
  }
  return conflicts;
}

// ───────────── Live scoring ─────────────
function loadMatch(db, id) {
  const m = db.prepare(`SELECT m.*, d.tournament_id, d.format, d.participant_type, t.sport, s.scoring_engine, s.config sport_config
                        FROM matches m JOIN divisions d ON d.id=m.division_id JOIN tournaments t ON t.id=d.tournament_id
                        JOIN sports s ON s.code=t.sport WHERE m.id=?`).get(id);
  if (!m) throw new HttpError(404, 'match_not_found');
  m.cfg = json(m.sport_config, {});
  m.stateObj = json(m.state, {});
  return m;
}

export function canScore(user, m) {
  if (!user) return false;
  if (['super_admin', 'admin'].includes(user.role)) return true;
  return user.role === 'referee' && m.referee_user_id === user.id;
}

function initialState(m) {
  const eng = engineFor(m.scoring_engine);
  const base = eng.init(m.cfg);
  if (m.stateObj.lanes) base.lanes = m.stateObj.lanes;
  return base;
}

export function applyScoreEvent(db, matchId, user, { client_event_id, type, payload = {}, expected_version, client_ts, source = 'manual' }, { deviceAreaId } = {}) {
  if (!client_event_id || typeof client_event_id !== 'string' || client_event_id.length > 64) throw new HttpError(422, 'client_event_id_required');
  if (typeof type !== 'string' || !/^[a-z_]{2,30}$/.test(type)) throw new HttpError(422, 'invalid_event_type');
  return tx(db, () => {
    const m = loadMatch(db, matchId);
    // Electronic scoring devices are authenticated separately (API key) and bound to one competition area.
    const deviceOk = deviceAreaId != null && m.area_id === deviceAreaId && m.status !== 'scheduled';
    if (!canScore(user, m) && !deviceOk) throw new HttpError(403, 'not_assigned_referee');
    const dup = db.prepare('SELECT seq, state_after FROM score_events WHERE match_id=? AND client_event_id=?').get(matchId, client_event_id);
    if (dup) return { duplicate: true, version: m.state_version, state: json(m.state) };
    if (['submitted', 'verified', 'cancelled', 'walkover'].includes(m.status)) throw new HttpError(409, `match_${m.status}`);
    if (!m.reg_a && !m.reg_b && !m.stateObj.lanes) throw new HttpError(409, 'participants_not_set');
    if (expected_version != null && Number(expected_version) !== m.state_version) {
      throw new HttpError(409, 'version_conflict', { version: m.state_version, state: m.stateObj });
    }
    const eng = engineFor(m.scoring_engine);
    const now = Date.now();
    let state;
    try {
      if (type === 'undo') {
        const evs = db.prepare('SELECT seq,type,payload,created_at FROM score_events WHERE match_id=? ORDER BY seq').all(matchId).map((e) => ({ ...e, payload: json(e.payload, {}) }));
        const target = Number(payload.target_seq) || [...evs].reverse().find((e) => e.type !== 'undo' && !evs.some((u) => u.type === 'undo' && Number(u.payload.target_seq) === e.seq))?.seq;
        if (!target) throw new ScoringError('nothing_to_undo');
        payload = { target_seq: target };
        state = replay(m.scoring_engine, m.cfg, [...evs, { seq: m.state_version + 1, type: 'undo', payload }], m.stateObj.lanes ? { lanes: m.stateObj.lanes } : {});
      } else {
        const cur = m.stateObj.status ? m.stateObj : initialState(m);
        state = eng.apply(cur, { type, ...payload }, m.cfg, now);
      }
    } catch (e) {
      if (e instanceof ScoringError) throw new HttpError(422, e.code);
      throw e;
    }
    const seq = m.state_version + 1;
    db.prepare(`INSERT INTO score_events(match_id,client_event_id,seq,actor_id,source,type,payload,state_after,client_ts,created_at)
                VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(matchId, client_event_id, seq, user?.id ?? null, source, type, JSON.stringify(payload), JSON.stringify(state), client_ts ?? null, new Date(now).toISOString());
    const status = state.status === 'finished' ? 'finished' : state.status === 'paused' ? 'paused' : state.status === 'live' ? 'live' : m.status;
    db.prepare("UPDATE matches SET state=?, state_version=?, status=?, updated_at=datetime('now') WHERE id=?").run(JSON.stringify(state), seq, status, matchId);
    const res = eng.result(state, m.cfg, { allowDraw: m.stage === 'group' });
    const out = { version: seq, state, status, provisional: res };
    publish(`match:${matchId}`, 'score', { matchId, ...out });
    publish(`division:${m.division_id}`, 'match_update', { matchId, status, summary: res.summary });
    publish('live', 'match_update', { matchId, status, summary: res.summary, tournamentId: m.tournament_id });
    if (m.status !== 'live' && status === 'live') announceMatchStart(db, m);
    return out;
  });
}

function announceMatchStart(db, m) {
  const ath = db.prepare('SELECT athlete_id, team_id FROM registrations WHERE id IN (?,?)').all(m.reg_a ?? 0, m.reg_b ?? 0);
  const pairs = [['tournament', m.tournament_id], ...ath.map((a) => (a.athlete_id ? ['athlete', a.athlete_id] : ['team', a.team_id]))];
  notify(db, followersOf(db, pairs), { type: 'match_start', dedupeKey: `start:${m.id}`, title: 'Match started', body: participantsLabel(db, m), link: `/match/${m.id}` });
}

export function participantName(db, regId) {
  if (!regId) return null;
  const r = db.prepare(`SELECT r.id, a.first_name, a.last_name, a.public_profile, t.name team, o.name org
                        FROM registrations r LEFT JOIN athletes a ON a.id=r.athlete_id LEFT JOIN teams t ON t.id=r.team_id
                        JOIN organizations o ON o.id=r.organization_id WHERE r.id=?`).get(regId);
  if (!r) return null;
  if (r.team) return r.team;
  return r.public_profile ? `${r.first_name} ${r.last_name}` : `${r.first_name} ${r.last_name[0]}.`;
}
const participantsLabel = (db, m) => `${participantName(db, m.reg_a) ?? 'TBD'} vs ${participantName(db, m.reg_b) ?? 'TBD'}`;

/** Referee submits the final result for verification. */
export function submitResult(db, matchId, user) {
  return tx(db, () => {
    const m = loadMatch(db, matchId);
    if (!canScore(user, m)) throw new HttpError(403, 'not_assigned_referee');
    if (m.status !== 'finished') throw new HttpError(409, 'match_not_finished');
    const res = engineFor(m.scoring_engine).result(m.stateObj, m.cfg, { allowDraw: m.stage === 'group' });
    if (!res.decided) throw new HttpError(422, 'result_undecided');
    const winner = res.winner === 'a' ? m.reg_a : res.winner === 'b' ? m.reg_b : null;
    db.prepare("UPDATE matches SET status='submitted', winner_reg=?, result_summary=?, submitted_by=?, updated_at=datetime('now') WHERE id=?").run(winner, res.summary, user.id, matchId);
    db.prepare('INSERT INTO audit_log(actor_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?)').run(user.id, 'result.submit', 'match', matchId, JSON.stringify(res));
    publish(`match:${matchId}`, 'status', { matchId, status: 'submitted', summary: res.summary });
    return { status: 'submitted', result: res };
  });
}

/** Verification gate: only verified results progress brackets and affect rankings. */
export function verifyResult(db, matchId, user, { approve = true, note } = {}) {
  return tx(db, () => {
    const m = loadMatch(db, matchId);
    if (m.status !== 'submitted') throw new HttpError(409, 'not_submitted');
    if (!approve) {
      db.prepare("UPDATE matches SET status='finished', winner_reg=NULL WHERE id=?").run(matchId);
      db.prepare('INSERT INTO audit_log(actor_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?)').run(user.id, 'result.reject', 'match', matchId, JSON.stringify({ note }));
      publish(`match:${matchId}`, 'status', { matchId, status: 'finished', rejected: true });
      return { status: 'finished' };
    }
    db.prepare("UPDATE matches SET status='verified', verified_by=?, verified_at=datetime('now') WHERE id=?").run(user.id, matchId);
    db.prepare('INSERT INTO audit_log(actor_id,action,entity_type,entity_id) VALUES (?,?,?,?)').run(user.id, 'result.verify', 'match', matchId);
    advance(db, { ...m, status: 'verified' });
    publish(`match:${matchId}`, 'status', { matchId, status: 'verified', summary: m.result_summary });
    publish(`division:${m.division_id}`, 'match_update', { matchId, status: 'verified' });
    const pairs = [['tournament', m.tournament_id], ...db.prepare('SELECT athlete_id, team_id FROM registrations WHERE id IN (?,?)').all(m.reg_a ?? 0, m.reg_b ?? 0).map((a) => (a.athlete_id ? ['athlete', a.athlete_id] : ['team', a.team_id]))];
    notify(db, followersOf(db, pairs), { type: 'final_result', dedupeKey: `result:${matchId}`, title: `Final: ${participantsLabel(db, m)}`, body: m.result_summary, link: `/match/${matchId}` });
    maybeCompleteDivision(db, m.division_id, user.id);
    return { status: 'verified' };
  });
}

function advance(db, m) {
  const loser = m.winner_reg === m.reg_a ? m.reg_b : m.winner_reg === m.reg_b ? m.reg_a : null;
  if (m.next_match_id && m.winner_reg) db.prepare(`UPDATE matches SET reg_${m.next_slot}=? WHERE id=?`).run(m.winner_reg, m.next_match_id);
  if (m.loser_next_match_id && loser) db.prepare(`UPDATE matches SET reg_${m.loser_next_slot}=? WHERE id=?`).run(loser, m.loser_next_match_id);
  if (m.stage === 'group') fillKnockoutIfGroupsDone(db, m.division_id);
}

export function standings(db, divisionId) {
  const ms = db.prepare("SELECT * FROM matches WHERE division_id=? AND stage='group'").all(divisionId);
  const sportCode = getDivision(db, divisionId).sport;
  const sport = getSport(db, sportCode);
  const eng = engineFor(sport.scoring_engine);
  const groups = {};
  for (const m of ms) {
    groups[m.group_label] ??= { regs: new Set(), done: [] };
    groups[m.group_label].regs.add(m.reg_a).add(m.reg_b);
    if (m.status === 'verified') {
      const r = eng.result(json(m.state, {}), sport.config, { allowDraw: true });
      groups[m.group_label].done.push({ ...m, score_a: r.score_a, score_b: r.score_b });
    }
  }
  const pts = { win: sport.ranking_config.win_points ?? 3, draw: 1, loss: 0 };
  return Object.fromEntries(Object.entries(groups).sort().map(([g, v]) => [g, {
    complete: v.done.length === ms.filter((m) => m.group_label === g).length,
    table: D.groupStandings([...v.regs].filter(Boolean), v.done, pts).map((r) => ({ ...r, name: participantName(db, r.regId) })),
  }]));
}

function fillKnockoutIfGroupsDone(db, divisionId) {
  const st = standings(db, divisionId);
  if (!Object.values(st).every((g) => g.complete)) return;
  const ko = db.prepare("SELECT * FROM matches WHERE division_id=? AND stage='knockout' AND round=1").all(divisionId);
  for (const m of ko) {
    const s = json(m.state, {});
    const pick = (src) => (src ? st[src[0]]?.table[Number(src.slice(1)) - 1]?.regId ?? null : null);
    const a = pick(s.source_a), b = pick(s.source_b);
    db.prepare('UPDATE matches SET reg_a=?, reg_b=?, is_bye=?, state=? WHERE id=?').run(a, b, !a || !b ? 1 : 0, JSON.stringify({ source_a: s.source_a, source_b: s.source_b }), m.id);
  }
  resolveByes(db, divisionId);
}

// ───────────── Placements, medals, rankings ─────────────
function maybeCompleteDivision(db, divisionId, actorId) {
  const open = db.prepare("SELECT COUNT(*) n FROM matches WHERE division_id=? AND status NOT IN ('verified','walkover','cancelled')").get(divisionId).n;
  if (open) return;
  const div = getDivision(db, divisionId);
  const places = computePlacements(db, div);
  db.prepare('DELETE FROM placements WHERE division_id=?').run(divisionId);
  const ins = db.prepare('INSERT INTO placements(division_id,registration_id,place,medal,official) VALUES (?,?,?,?,1)');
  for (const p of places) ins.run(divisionId, p.regId, p.place, p.place === 1 ? 'gold' : p.place === 2 ? 'silver' : p.place === 3 ? 'bronze' : null);
  if (div.is_official) awardRankingPoints(db, div, places);
  db.prepare('INSERT INTO audit_log(actor_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?)').run(actorId, 'division.complete', 'division', divisionId, JSON.stringify(places));
  publish(`tournament:${div.tournament_id}`, 'division_complete', { divisionId });
  const open2 = db.prepare("SELECT COUNT(*) n FROM matches m JOIN divisions d ON d.id=m.division_id WHERE d.tournament_id=? AND m.status NOT IN ('verified','walkover','cancelled')").get(div.tournament_id).n;
  if (!open2) db.prepare("UPDATE tournaments SET status='completed' WHERE id=?").run(div.tournament_id);
}

export function computePlacements(db, div) {
  const ms = db.prepare('SELECT * FROM matches WHERE division_id=? ORDER BY round').all(div.id);
  if (div.format === 'round_robin') {
    return Object.values(standings(db, div.id))[0].table.map((r, i) => ({ regId: r.regId, place: i + 1 }));
  }
  if (div.format === 'timed_heats') {
    const sport = getSport(db, div.sport);
    const all = ms.flatMap((m) => engineFor('timed').ranking(json(m.state, {}), sport.config)).filter((x) => x.status === 'OK');
    all.sort((a, b) => (sport.config.lower_is_better === false ? b.ms - a.ms : a.ms - b.ms));
    return all.map((x, i) => ({ regId: x.regId, place: i + 1 }));
  }
  const ko = ms.filter((m) => m.stage === 'main' || m.stage === 'knockout');
  const maxRound = Math.max(...ko.map((m) => m.round));
  const final = ko.find((m) => m.round === maxRound);
  const out = [];
  const loserOf = (m) => (m.winner_reg === m.reg_a ? m.reg_b : m.reg_a);
  if (final?.winner_reg) out.push({ regId: final.winner_reg, place: 1 }, { regId: loserOf(final), place: 2 });
  const tp = ms.find((m) => m.stage === 'third_place');
  if (tp?.winner_reg) out.push({ regId: tp.winner_reg, place: 3 }, { regId: loserOf(tp), place: 4 });
  else ko.filter((m) => m.round === maxRound - 1 && !m.is_bye).forEach((m) => out.push({ regId: loserOf(m), place: 3 }));
  ko.filter((m) => m.round === maxRound - 2 && !m.is_bye).forEach((m) => out.push({ regId: loserOf(m), place: 5 }));
  return out.filter((p) => p.regId);
}

const band = (min, max, unit) => (min == null && max == null ? null : `${min ?? ''}-${max ?? ''}${unit}`);

function awardRankingPoints(db, div, places) {
  const sport = getSport(db, div.sport);
  const rc = sport.ranking_config;
  const ins = db.prepare(`INSERT OR REPLACE INTO ranking_points(sport,athlete_id,team_id,organization_id,division_id,tournament_id,gender,age_band,weight_band,skill_band,points,reason)
                          VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  const regs = db.prepare("SELECT * FROM registrations WHERE division_id=? AND status='approved'").all(div.id);
  const placeOf = Object.fromEntries(places.map((p) => [p.regId, p.place]));
  const wins = Object.fromEntries(db.prepare("SELECT winner_reg, COUNT(*) n FROM matches WHERE division_id=? AND status='verified' AND winner_reg IS NOT NULL GROUP BY winner_reg").all(div.id).map((r) => [r.winner_reg, r.n]));
  const bands = [div.gender, band(div.age_min, div.age_max, 'y'), band(div.weight_min, div.weight_max, 'kg'), json(div.belt_levels, null)?.join('/') ?? null];
  for (const r of regs) {
    const place = placeOf[r.id];
    const placePts = place ? (rc.placements?.[place] ?? (place >= 5 ? rc.placements?.[5] : 0) ?? 0) : 0;
    const total = (placePts || rc.participation || 0) + (rc.win_bonus || 0) * (wins[r.id] || 0);
    if (total > 0) ins.run(div.sport, r.athlete_id, r.team_id, r.organization_id, div.id, div.tournament_id, ...bands, total, place ? `place_${place}` : 'participation');
    if (place && place <= 3 && r.athlete_id) {
      const medal = ['gold', 'silver', 'bronze'][place - 1];
      db.prepare('INSERT INTO achievements(athlete_id,title_en,title_ar,tournament_id) VALUES (?,?,?,?)')
        .run(r.athlete_id, `${medal[0].toUpperCase() + medal.slice(1)} – ${div.t_name} (${div.name})`, `${{ gold: 'ذهبية', silver: 'فضية', bronze: 'برونزية' }[medal]} – ${div.t_name} (${div.name_ar || div.name})`, div.tournament_id);
      notify(db, followersOf(db, [['athlete', r.athlete_id]]), { type: 'athlete_achievement', dedupeKey: `medal:${div.id}:${r.athlete_id}`, title: `${medal.toUpperCase()} medal`, body: `${participantName(db, r.id)} – ${div.t_name}`, link: `/athletes/${r.athlete_id}` });
    }
  }
}

/** Rankings query: BIFA+ points (source='bifa_plus') within the sport's rolling window. */
export function rankings(db, { sport, entity = 'athlete', gender, age_band, weight_band, skill_band, limit = 100 }) {
  const s = getSport(db, sport);
  const months = s.ranking_config.window_months || 12;
  const filters = ['rp.sport=?', "rp.source='bifa_plus'", 'rp.awarded_at > datetime(\'now\', ?)'];
  const args = [sport, `-${months} months`];
  for (const [col, v] of [['gender', gender], ['age_band', age_band], ['weight_band', weight_band], ['skill_band', skill_band]]) if (v) { filters.push(`rp.${col}=?`); args.push(v); }
  const key = entity === 'team' ? 'team_id' : entity === 'organization' ? 'organization_id' : 'athlete_id';
  const join = entity === 'team' ? 'JOIN teams x ON x.id=rp.team_id' : entity === 'organization' ? 'JOIN organizations x ON x.id=rp.organization_id' : "JOIN athletes x ON x.id=rp.athlete_id AND x.status='active'";
  const name = entity === 'athlete' ? "CASE WHEN x.public_profile=1 THEN x.first_name||' '||x.last_name ELSE x.first_name||' '||substr(x.last_name,1,1)||'.' END" : 'x.name';
  const extra = entity === 'athlete' ? ', x.athlete_code, x.public_profile, (SELECT name FROM organizations WHERE id=x.organization_id) org_name' : '';
  return db.prepare(`SELECT rp.${key} id, ${name} name ${extra}, ROUND(SUM(rp.points),1) points, COUNT(DISTINCT rp.tournament_id) events,
       SUM(CASE WHEN rp.reason='place_1' THEN 1 ELSE 0 END) gold, SUM(CASE WHEN rp.reason='place_2' THEN 1 ELSE 0 END) silver,
       SUM(CASE WHEN rp.reason IN ('place_3') THEN 1 ELSE 0 END) bronze
     FROM ranking_points rp ${join} WHERE ${filters.join(' AND ')} AND rp.${key} IS NOT NULL
     GROUP BY rp.${key} ORDER BY points DESC, gold DESC, silver DESC LIMIT ?`).all(...args, limit)
    .map((r, i) => ({ rank: i + 1, ...r }));
}
