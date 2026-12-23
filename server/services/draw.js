// Draw generation engine – pure functions (no DB) so they are unit-testable.
// Entry shape: { regId, orgId, points }  (points = current BIFA+ ranking points, 0 if unranked)

export const SUPPORTED_FORMATS = ['single_elimination', 'round_robin', 'groups_knockout', 'timed_heats'];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const nextPow2 = (n) => (n <= 1 ? 2 : 2 ** Math.ceil(Math.log2(n)));

/** Standard bracket seed order, e.g. 8 → [1,8,4,5,2,7,3,6]: seeds 1 & 2 can only meet in the final. */
export function seedOrder(size) {
  let order = [1, 2];
  while (order.length < size) {
    const n = order.length * 2 + 1;
    order = order.flatMap((s) => [s, n - s]);
  }
  return order;
}

/** Earliest round (1-based) in which bracket slots i and j could meet. */
export const meetRound = (i, j) => Math.floor(Math.log2(i ^ j)) + 1;

/** Penalty for same-organization pairs meeting early. Earlier meeting = exponentially worse. */
export function orgConflictCost(slots) {
  const rounds = Math.log2(slots.length);
  let cost = 0;
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i], b = slots[j];
      if (a && b && a.orgId != null && a.orgId === b.orgId) cost += 2 ** (rounds - meetRound(i, j));
    }
  }
  return cost;
}

/**
 * Single-elimination slot assignment.
 * - ranking seeding when ≥2 entries have points and seeding !== 'random'
 * - byes automatically go to the top seeds (seed order pairs seed k with seed size+1-k)
 * - same-org separation by local search swapping only unseeded entries (protected seeds keep their lines)
 */
export function singleEliminationSlots(entries, { seeding = 'auto', separateSameOrg = true, seed = Date.now(), protectedSeeds } = {}) {
  const rng = mulberry32(seed);
  const n = entries.length;
  if (n < 2) throw new Error('need_at_least_two_participants');
  const size = nextPow2(n);
  const ranked = entries.filter((e) => e.points > 0);
  const useRanking = seeding === 'ranking' || (seeding === 'auto' && ranked.length >= 2);
  let ordered;
  let nProtected = 0;
  if (useRanking) {
    const r = [...ranked].sort((a, b) => b.points - a.points);
    const unranked = shuffle(entries.filter((e) => !(e.points > 0)), rng);
    ordered = [...r, ...unranked];
    nProtected = protectedSeeds ?? Math.min(r.length, Math.max(2, size / 4));
  } else {
    ordered = shuffle(entries, rng);
  }
  const order = seedOrder(size);
  const slots = order.map((s) => (s <= n ? { ...ordered[s - 1], seedNo: useRanking && s <= nProtected ? s : null } : null));

  if (separateSameOrg) {
    // Movable slots: occupied, not a protected seed, and not opposite a bye (keeps bye distribution intact).
    const movable = () => slots.map((e, i) => (e && !e.seedNo && slots[i ^ 1] ? i : -1)).filter((i) => i >= 0);
    let best = orgConflictCost(slots);
    for (let iter = 0; iter < 4000 && best > 0; iter++) {
      const m = movable();
      if (m.length < 2) break;
      const i = m[Math.floor(rng() * m.length)], j = m[Math.floor(rng() * m.length)];
      if (i === j) continue;
      [slots[i], slots[j]] = [slots[j], slots[i]];
      const c = orgConflictCost(slots);
      if (c <= best) best = c;
      else [slots[i], slots[j]] = [slots[j], slots[i]];
    }
  }
  return { size, rounds: Math.log2(size), slots, useRanking, byes: size - n };
}

/** Round-robin pairings via the circle method. Returns rounds: [[a,b],...] using entry objects. */
export function roundRobinRounds(entries) {
  const list = [...entries];
  if (list.length % 2) list.push(null);
  const n = list.length;
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i], b = list[n - 1 - i];
      if (a && b) pairs.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(pairs);
    list.splice(1, 0, list.pop());
  }
  return rounds;
}

/** Snake-seed entries into groups, then swap within pots to separate organizations. */
export function makeGroups(entries, groupCount, { seed = Date.now(), separateSameOrg = true } = {}) {
  const rng = mulberry32(seed);
  const sorted = [...entries].sort((a, b) => (b.points || 0) - (a.points || 0) || rng() - 0.5);
  const groups = Array.from({ length: groupCount }, () => []);
  sorted.forEach((e, i) => {
    const pot = Math.floor(i / groupCount);
    const g = pot % 2 === 0 ? i % groupCount : groupCount - 1 - (i % groupCount);
    groups[g].push({ ...e, pot });
  });
  if (separateSameOrg) {
    const cost = () => groups.reduce((s, g) => s + g.reduce((t, e, i) => t + g.slice(i + 1).filter((f) => f.orgId != null && f.orgId === e.orgId).length, 0), 0);
    let best = cost();
    for (let it = 0; it < 2000 && best > 0; it++) {
      const g1 = Math.floor(rng() * groupCount), g2 = Math.floor(rng() * groupCount);
      if (g1 === g2) continue;
      const i = Math.floor(rng() * groups[g1].length);
      const j = groups[g2].findIndex((e) => e.pot === groups[g1][i]?.pot);
      if (j < 0) continue;
      [groups[g1][i], groups[g2][j]] = [groups[g2][j], groups[g1][i]];
      const c = cost();
      if (c <= best) best = c;
      else [groups[g1][i], groups[g2][j]] = [groups[g2][j], groups[g1][i]];
    }
  }
  return groups;
}

export const groupLabel = (i) => String.fromCharCode(65 + i);

/** Knockout pairing sources after groups: A1 v B2, B1 v A2, C1 v D2 … (winners kept apart). */
export function knockoutSources(groupCount, advance) {
  const qualifiers = [];
  for (let p = 1; p <= advance; p++) for (let g = 0; g < groupCount; g++) qualifiers.push(`${groupLabel(g)}${p}`);
  const size = nextPow2(qualifiers.length);
  const order = seedOrder(size);
  // Rank qualifiers: all group winners first (A1,B1,..), then runners-up in reverse group order to avoid rematches.
  const winners = qualifiers.filter((q) => q.endsWith('1'));
  const rest = qualifiers.filter((q) => !q.endsWith('1'));
  const ranked = [...winners, ...rest.reverse()];
  return order.map((s) => ranked[s - 1] ?? null);
}

/** Heats for timed events: serpentine by seed time/points across heats, centre lanes to fastest. */
export function timedHeats(entries, lanes = 8) {
  const sorted = [...entries].sort((a, b) => (b.points || 0) - (a.points || 0));
  const heatCount = Math.ceil(sorted.length / lanes);
  const heats = Array.from({ length: heatCount }, () => []);
  sorted.forEach((e, i) => heats[heatCount - 1 - (i % heatCount)].push(e));
  const laneOrder = centreOut(lanes);
  return heats.map((h) => h.map((e, i) => ({ ...e, lane: laneOrder[i] })));
}
function centreOut(lanes) {
  const mid = Math.ceil(lanes / 2);
  const out = [mid];
  for (let d = 1; out.length < lanes; d++) {
    if (mid + d <= lanes) out.push(mid + d);
    if (mid - d >= 1 && out.length < lanes) out.push(mid - d);
  }
  return out;
}

/** Group standings: 3/1/0 by default (configurable), tie-break: points, diff, scored, head-to-head wins. */
export function groupStandings(regIds, finishedMatches, { win = 3, draw = 1, loss = 0 } = {}) {
  const t = Object.fromEntries(regIds.map((id) => [id, { regId: id, played: 0, won: 0, drawn: 0, lost: 0, for: 0, against: 0, pts: 0 }]));
  for (const m of finishedMatches) {
    const a = t[m.reg_a], b = t[m.reg_b];
    if (!a || !b) continue;
    a.played++; b.played++;
    a.for += m.score_a; a.against += m.score_b; b.for += m.score_b; b.against += m.score_a;
    if (m.winner_reg === m.reg_a) { a.won++; b.lost++; a.pts += win; b.pts += loss; }
    else if (m.winner_reg === m.reg_b) { b.won++; a.lost++; b.pts += win; a.pts += loss; }
    else { a.drawn++; b.drawn++; a.pts += draw; b.pts += draw; }
  }
  return Object.values(t).sort((x, y) => y.pts - x.pts || (y.for - y.against) - (x.for - x.against) || y.for - x.for || x.regId - y.regId);
}
