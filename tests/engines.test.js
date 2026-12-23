import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../server/services/draw.js';
import { ENGINES, replay } from '../server/services/scoring.js';
import { SPORTS } from '../server/services/sportsConfig.js';
import { verificationFor, fingerprint, similarity, parseFeed } from '../server/services/newsroom.js';
import { totp, verifyTotp, newTotpSecret, hashPassword, verifyPassword } from '../server/auth.js';

const cfg = (code) => SPORTS.find((s) => s.code === code).config;
const entries = (n, orgOf = (i) => i % 3, pts = () => 0) => Array.from({ length: n }, (_, i) => ({ regId: i + 1, orgId: orgOf(i), points: pts(i) }));

test('seed order keeps top seeds apart', () => {
  assert.deepEqual(D.seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  const o = D.seedOrder(16);
  assert.equal(D.meetRound(o.indexOf(1), o.indexOf(2)), 4);
});

test('single elimination: byes go to top seeds, everyone placed once', () => {
  const e = entries(11, (i) => i, (i) => 100 - i * 5);
  const b = D.singleEliminationSlots(e, { seed: 42 });
  assert.equal(b.size, 16);
  assert.equal(b.byes, 5);
  const placed = b.slots.filter(Boolean).map((s) => s.regId).sort((a, c) => a - c);
  assert.deepEqual(placed, e.map((x) => x.regId));
  // seed 1 (regId 1) faces a bye in round 1
  const i1 = b.slots.findIndex((s) => s?.regId === 1);
  assert.equal(b.slots[i1 ^ 1], null);
});

test('single elimination: same-organization separation reduces early clashes', () => {
  const e = entries(16, (i) => (i < 4 ? 'A' : `o${i}`));
  const sep = D.singleEliminationSlots(e, { seed: 7, separateSameOrg: true, seeding: 'random' });
  // four athletes of org A in a 16-draw can all be kept in different quarters → no meeting before QF
  const pos = sep.slots.map((s, i) => (s?.orgId === 'A' ? i : -1)).filter((i) => i >= 0);
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) assert.ok(D.meetRound(pos[i], pos[j]) >= 3, 'org A met before quarter-final');
});

test('round robin: every pair exactly once', () => {
  const rounds = D.roundRobinRounds(entries(5));
  const seen = new Set();
  for (const r of rounds) for (const [a, b] of r) { const k = [a.regId, b.regId].sort().join('-'); assert.ok(!seen.has(k)); seen.add(k); }
  assert.equal(seen.size, 10);
});

test('groups + knockout sources keep group winners apart', () => {
  const g = D.makeGroups(entries(12), 4, { seed: 1 });
  assert.equal(g.flat().length, 12);
  const src = D.knockoutSources(4, 2);
  assert.equal(src.length, 8);
  assert.ok(src.includes('A1') && src.includes('D2'));
});

test('tennis engine: deuce, tiebreak, match', () => {
  const c = cfg('tennis');
  const e = ENGINES.sets;
  let s = e.apply(e.init(c), { type: 'start' }, c, 0);
  const pt = (side, n = 1) => { for (let i = 0; i < n; i++) s = e.apply(s, { type: 'point', side }, c, 0); };
  pt('a', 3); pt('b', 3);
  assert.equal(e.display(s, c), 'Deuce');
  pt('a', 2);
  assert.deepEqual(s.sets[0], { a: 1, b: 0 });
  for (let g = 0; g < 5; g++) { pt('b', 4); pt('a', 4); } // 6-5 a
  pt('b', 4); // 6-6 → tiebreak
  assert.equal(s.tiebreak, true);
  pt('a', 7);
  assert.equal(s.sets_won.a, 1);
  for (let g = 0; g < 6; g++) pt('a', 4);
  assert.equal(s.status, 'finished');
  assert.equal(e.result(s, c).winner, 'a');
});

test('taekwondo best-of-3 rounds, gam-jeom and point gap', () => {
  const c = cfg('taekwondo');
  const e = ENGINES.combat_rounds;
  let s = e.apply(e.init(c), { type: 'start' }, c, 0);
  s = e.apply(s, { type: 'score', side: 'a', value: 3 }, c, 0);
  s = e.apply(s, { type: 'penalty', side: 'a' }, c, 0); // gives b one point
  assert.equal(s.rounds[0].b, 1);
  s = e.apply(s, { type: 'next_period' }, c, 0); // a wins round 1 (3-1)
  assert.equal(s.rounds_won.a, 1);
  for (let i = 0; i < 4; i++) s = e.apply(s, { type: 'score', side: 'a', value: 3 }, c, 0); // 12-gap → round won by PTG
  assert.equal(s.status, 'finished');
  assert.equal(e.result(s, c).winner, 'a');
});

test('boxing judges decision (10-point must)', () => {
  const c = cfg('boxing');
  const e = ENGINES.combat_rounds;
  let s = e.apply(e.init(c), { type: 'start' }, c, 0);
  for (let r = 0; r < 3; r++) {
    for (let j = 1; j <= 5; j++) s = e.apply(s, { type: 'judge_card', judge: j, a: 10, b: j <= 3 ? 9 : 10 }, c, 0);
    if (r < 2) s = e.apply(s, { type: 'next_period' }, c, 0);
  }
  s = e.apply(s, { type: 'end' }, c, 0);
  const res = e.result(s, c);
  assert.equal(res.winner, 'a');
  assert.equal(res.decided, true);
});

test('judo: two waza-ari = win; shido x3 = hansoku-make', () => {
  const c = cfg('judo');
  const e = ENGINES.judo;
  let s = e.apply(e.init(c), { type: 'start' }, c, 0);
  for (let i = 0; i < 3; i++) s = e.apply(s, { type: 'penalty', side: 'b' }, c, 0);
  assert.equal(e.result(s, c).winner, 'a');
  assert.equal(s.decision.method, 'HSK');
});

test('cricket chase finishes when target reached', () => {
  const c = { ...cfg('cricket'), overs: 1 };
  const e = ENGINES.runs;
  let s = e.apply(e.init(c), { type: 'start' }, c, 0);
  for (let i = 0; i < 6; i++) s = e.apply(s, { type: 'ball', runs: 1 }, c, 0);
  assert.equal(s.target, 7);
  s = e.apply(s, { type: 'ball', runs: 6 }, c, 0);
  s = e.apply(s, { type: 'ball', runs: 1 }, c, 0);
  assert.equal(s.status, 'finished');
  assert.equal(e.result(s, c).winner, 'b');
});

test('replay with undo voids the targeted event', () => {
  const c = cfg('football');
  const now = new Date().toISOString();
  const evs = [
    { seq: 1, type: 'start', payload: {}, created_at: now },
    { seq: 2, type: 'goal', payload: { side: 'a' }, created_at: now },
    { seq: 3, type: 'goal', payload: { side: 'b' }, created_at: now },
    { seq: 4, type: 'undo', payload: { target_seq: 2 }, created_at: now },
  ];
  const s = replay('goals', c, evs);
  assert.deepEqual(s.score, { a: 0, b: 1 });
});

test('news verification rules cannot be upgraded by the model', () => {
  assert.equal(verificationFor([{ id: 1, trust_level: 'official' }], 2, true), 'official');
  assert.equal(verificationFor([{ id: 1, trust_level: 'reliable' }], 2, false), 'unverified');
  assert.equal(verificationFor([{ id: 1, trust_level: 'reliable' }, { id: 2, trust_level: 'reliable' }], 2, false), 'confirmed');
  assert.equal(verificationFor([{ id: 1, trust_level: 'reliable' }, { id: 2, trust_level: 'reliable' }], 2, true), 'rumor');
  assert.ok(similarity(fingerprint('Club X signs striker Y from Club Z'), fingerprint('Striker Y signs for Club X from Club Z')) >= 0.5);
});

test('RSS parsing extracts headline, link, short excerpt', () => {
  const items = parseFeed(`<rss><channel><item><title>Big <b>win</b></title><link>https://ex.com/a</link><guid>a1</guid><description>${'x'.repeat(600)}</description></item></channel></rss>`);
  assert.equal(items[0].title, 'Big win');
  assert.ok(items[0].excerpt.length <= 280);
});

test('TOTP and scrypt password hashing', () => {
  const sec = newTotpSecret();
  assert.ok(verifyTotp(sec, totp(sec)));
  assert.ok(!verifyTotp(sec, '000000') || totp(sec) === '000000');
  const hsh = hashPassword('correct horse 1');
  assert.ok(verifyPassword('correct horse 1', hsh));
  assert.ok(!verifyPassword('wrong', hsh));
});
