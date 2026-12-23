// End-to-end acceptance test of Phases 1–2 through the real HTTP API.
process.env.DATABASE_FILE = ':memory:';
process.env.PRIVATE_UPLOAD_DIR = '/tmp/bifa-test-private';
process.env.BRAND_UPLOAD_DIR = '/tmp/bifa-test-brand';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDb } from '../server/db.js';
import { createApp } from '../server/index.js';
import { hashPassword, totp } from '../server/auth.js';
import { setSetting } from '../server/services/settings.js';
import { ingestItems, processClusters } from '../server/services/newsroom.js';

let server, base, db;
const day = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);

class Client {
  constructor() { this.cookie = ''; }
  async req(method, path, body) {
    const r = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'bifa', ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const sc = r.headers.get('set-cookie');
    if (sc) this.cookie = sc.split(';')[0];
    const j = await r.json().catch(() => null);
    return { status: r.status, body: j };
  }
  get(p) { return this.req('GET', p); }
  post(p, b) { return this.req('POST', p, b ?? {}); }
  put(p, b) { return this.req('PUT', p, b); }
}
const ok = (r, code = 200) => { assert.equal(r.status, code, JSON.stringify(r.body)); return r.body; };

before(async () => {
  db = openDb(':memory:');
  server = http.createServer(createApp(db));
  await new Promise((res) => server.listen(0, res));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('full tournament lifecycle with RBAC, MFA, draw, scoring, verification and rankings', async () => {
  // ── Owner bootstrap + MFA gate ──
  db.prepare("INSERT INTO users(email,password_hash,display_name,role) VALUES ('owner@bifa.test',?,'Owner','super_admin')").run(hashPassword('OwnerPass123'));
  const owner = new Client();
  assert.equal(ok(await owner.post('/api/auth/login', { email: 'owner@bifa.test', password: 'OwnerPass123' })).mfa, 'enroll');
  assert.equal((await owner.get('/api/admin/overview')).body.error, 'mfa_enrollment_required');
  const { secret } = ok(await owner.post('/api/auth/mfa/setup'));
  ok(await owner.post('/api/auth/mfa/enable', { code: totp(secret) }));
  const ov = ok(await owner.get('/api/admin/overview'));
  assert.equal(ov.integrations.sports_data[0].status, 'setup_required');

  // ── Public cannot reach admin; fans cannot self-elevate ──
  const anon = new Client();
  assert.equal((await anon.get('/api/admin/overview')).status, 401);
  const fan = new Client();
  ok(await fan.post('/api/auth/register', { email: 'fan@x.test', password: 'FanPass12345', display_name: 'Fan', role: 'super_admin' }), 201);
  assert.equal(ok(await fan.get('/api/auth/me')).user.role, 'fan');
  assert.equal((await fan.get('/api/admin/overview')).status, 403);

  // ── Two organizations apply and are approved ──
  const orgs = [];
  for (const [i, name] of ['Dubai Falcons Academy', 'Abu Dhabi Combat Club'].entries()) {
    const c = new Client();
    ok(await c.post('/api/auth/register', { email: `org${i}@x.test`, password: 'OrgPass12345', display_name: name }), 201);
    const { id } = ok(await c.post('/api/org/apply', { name, type: 'academy', contact_email: `org${i}@x.test`, sports: ['taekwondo'] }), 201);
    assert.equal((await c.get('/api/org/athletes')).status, 403); // still pending
    ok(await owner.post(`/api/admin/organizations/${id}/decision`, { status: 'approved' }));
    ok(await c.post('/api/auth/login', { email: `org${i}@x.test`, password: 'OrgPass12345' })); // new session picks up org_admin role
    orgs.push({ c, id });
  }

  // ── Athletes (with duplicate protection) ──
  const athletes = [[], []];
  for (let i = 0; i < 6; i++) {
    const o = orgs[i % 2];
    const a = ok(await o.c.post('/api/org/athletes', { first_name: `Ath${i}`, last_name: `Test${i}`, gender: 'M', date_of_birth: '2000-01-0' + (i + 1), primary_sport: 'taekwondo', weight_kg: 66, belt: 'black', identity_document: `784-2000-${i}` }), 201);
    assert.match(a.athlete_code, /^BP-AE-\d{6}$/);
    athletes[i % 2].push(a.id);
  }
  const dup = await orgs[1].c.post('/api/org/athletes', { first_name: 'Other', last_name: 'Name', gender: 'M', date_of_birth: '2000-01-01', primary_sport: 'taekwondo', identity_document: '784 2000 0' });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.error, 'athlete_exists_request_transfer');
  // Org isolation
  assert.equal((await orgs[1].c.put(`/api/org/athletes/${athletes[0][0]}`, { weight_kg: 70 })).status, 403);
  // Public profile hides DOB
  const pub = ok(await anon.get(`/api/public/athletes/${athletes[0][0]}`));
  assert.equal(pub.date_of_birth, undefined);
  assert.equal(pub.identity_hash, undefined);

  // ── Tournament setup ──
  const t = ok(await owner.post('/api/admin/tournaments', { name: 'UAE Taekwondo Open', sport: 'taekwondo', city: 'Dubai', starts_on: day(5), ends_on: day(6), registration_opens: day(-1), registration_closes: day(3) }), 201);
  ok(await owner.post(`/api/admin/tournaments/${t.id}/areas`, { name: 'Mat 1', kind: 'mat' }), 201);
  ok(await owner.post(`/api/admin/tournaments/${t.id}/areas`, { name: 'Mat 2', kind: 'mat' }), 201);
  const div = ok(await owner.post(`/api/admin/tournaments/${t.id}/divisions`, { name: 'Senior Men -68kg', participant_type: 'individual', gender: 'M', age_min: 17, weight_max: 68, format: 'single_elimination', format_config: { third_place: false }, match_minutes: 8, rest_minutes: 16 }), 201);
  const badFmt = await owner.post(`/api/admin/tournaments/${t.id}/divisions`, { name: 'x', participant_type: 'individual', format: 'round_robin' });
  assert.equal(badFmt.body.error, 'format_not_allowed_for_sport');
  ok(await owner.post(`/api/admin/tournaments/${t.id}/status`, { status: 'registration_open' }));

  // ── Registration with eligibility checks ──
  const regIds = [];
  for (const [oi, list] of athletes.entries()) for (const aid of list) regIds.push(ok(await orgs[oi].c.post('/api/org/registrations', { division_id: div.id, athlete_id: aid }), 201).id);
  const heavy = ok(await orgs[0].c.post('/api/org/athletes', { first_name: 'Heavy', last_name: 'Guy', gender: 'M', date_of_birth: '1999-05-05', primary_sport: 'taekwondo', weight_kg: 90 }), 201);
  const inel = await orgs[0].c.post('/api/org/registrations', { division_id: div.id, athlete_id: heavy.id });
  assert.deepEqual(inel.body.details, ['weight_above_category']);
  ok(await owner.post('/api/admin/registrations/decision', { ids: regIds, status: 'approved' }));

  // ── Draw → review/swap → approve → publish ──
  const draw = ok(await owner.post(`/api/admin/divisions/${div.id}/draw`, { seed: 123 }));
  assert.equal(draw.bracket_size, 8);
  assert.equal(draw.byes, 2);
  assert.equal(ok(await anon.get(`/api/public/divisions/${div.id}`)).published, false); // not visible before publication
  ok(await owner.post(`/api/admin/divisions/${div.id}/draw/swap`, { reg_a: regIds[0], reg_b: regIds[1] }));
  ok(await owner.post(`/api/admin/divisions/${div.id}/draw/approve`));
  assert.equal((await owner.post(`/api/admin/divisions/${div.id}/draw`)).status, 409); // locked after approval
  ok(await owner.post(`/api/admin/divisions/${div.id}/draw/publish`));
  const bracket = ok(await anon.get(`/api/public/divisions/${div.id}`));
  assert.equal(bracket.matches.length, 7);
  assert.equal(bracket.matches.filter((m) => m.is_bye).length, 2);

  // ── Schedule & conflicts ──
  const sched = ok(await owner.post(`/api/admin/tournaments/${t.id}/schedule`));
  assert.equal(sched.unscheduled.length, 0);
  assert.deepEqual(sched.conflicts, []);

  // ── Referee ──
  const refUser = ok(await owner.post('/api/admin/users', { email: 'ref@x.test', display_name: 'Ref One', role: 'referee' }), 201);
  ok(await owner.post(`/api/admin/tournaments/${t.id}/assign-referees`));
  const ref = new Client();
  ok(await ref.post('/api/auth/login', { email: 'ref@x.test', password: refUser.temporary_password }));
  const myMatches = ok(await ref.get('/api/referee/matches'));
  assert.ok(myMatches.length >= 1);

  // Play every match in bracket order: A wins each bout by scoring a 3 then closing two rounds.
  const fan2 = fan; // follows the tournament to receive notifications
  ok(await fan2.post('/api/me/follows', { entity_type: 'tournament', entity_key: String(t.id) }), 201);
  let evn = 0;
  const playAll = async () => {
    for (let guard = 0; guard < 10; guard++) {
      const list = ok(await ref.get('/api/referee/matches')).filter((m) => m.a?.reg && m.b?.reg && ['scheduled', 'live'].includes(m.status));
      if (!list.length) return;
      for (const m of list) {
        let v = (ok(await ref.get(`/api/referee/matches/${m.id}`))).version;
        const send = async (type, payload = {}) => { const r = ok(await ref.post(`/api/referee/matches/${m.id}/events`, { client_event_id: `e${++evn}`, type, payload, expected_version: v })); v = r.version; return r; };
        await send('start');
        await send('score', { side: 'a', value: 3 });
        await send('next_period');
        await send('score', { side: 'a', value: 2 });
        const last = await send('end');
        assert.equal(last.provisional.winner, 'a');
        // Idempotent replay of the same client_event_id
        const again = ok(await ref.post(`/api/referee/matches/${m.id}/events`, { client_event_id: `e${evn}`, type: 'end' }));
        assert.equal(again.duplicate, true);
        // Stale version is rejected
        assert.equal((await ref.post(`/api/referee/matches/${m.id}/events`, { client_event_id: `stale${evn}`, type: 'pause', expected_version: 0 })).status, 409);
        ok(await ref.post(`/api/referee/matches/${m.id}/submit`));
        // Unverified result does not yet progress the bracket or rankings
        assert.equal(ok(await anon.get('/api/public/rankings?sport=taekwondo')).items.length, 0);
        ok(await owner.post(`/api/admin/matches/${m.id}/verify`, { approve: true }));
      }
    }
  };
  await playAll();

  const final = ok(await anon.get(`/api/public/divisions/${div.id}`));
  assert.equal(final.placements.filter((p) => p.medal === 'gold').length, 1);
  assert.equal(final.placements.filter((p) => p.medal === 'bronze').length, 2);
  const rk = ok(await anon.get('/api/public/rankings?sport=taekwondo'));
  assert.ok(rk.items.length >= 4);
  assert.equal(rk.items[0].points, 60);
  assert.match(rk.label, /Not a federation-sanctioned ranking/);
  const tour = ok(await anon.get(`/api/public/tournaments/${t.id}`));
  assert.equal(tour.status, 'completed');
  const notes = ok(await fan2.get('/api/me/notifications'));
  assert.ok(notes.items.some((n) => ['match_start', 'final_result'].includes(n.type)));
  assert.ok(notes.items.length <= 6, 'hourly notification cap respected');

  // ── Audit trail recorded sensitive actions ──
  const audit = ok(await owner.get('/api/admin/audit?action=result.verify'));
  assert.ok(audit.length >= 5);
});

test('transfer keeps athlete history; global scores show setup state; payments gated', async () => {
  const owner = new Client();
  ok(await owner.post('/api/auth/login', { email: 'owner@bifa.test', password: 'OwnerPass123' }));
  const sec = db.prepare("SELECT mfa_secret FROM users WHERE email='owner@bifa.test'").get().mfa_secret;
  ok(await owner.post('/api/auth/mfa/verify', { code: totp(sec) }));
  const org1 = new Client();
  ok(await org1.post('/api/auth/login', { email: 'org1@x.test', password: 'OrgPass12345' }));
  const a = db.prepare("SELECT a.id, a.athlete_code FROM athletes a WHERE organization_id=(SELECT id FROM organizations WHERE name='Dubai Falcons Academy') LIMIT 1").get();
  const pointsBefore = db.prepare('SELECT SUM(points) p FROM ranking_points WHERE athlete_id=?').get(a.id).p;
  const tr = ok(await org1.post('/api/org/transfers', { athlete_code: a.athlete_code }), 201);
  ok(await owner.post(`/api/admin/transfers/${tr.id}`, { decision: 'approved' }));
  const after = db.prepare('SELECT organization_id FROM athletes WHERE id=?').get(a.id);
  assert.equal(after.organization_id, db.prepare("SELECT id FROM organizations WHERE name='Abu Dhabi Combat Club'").get().id);
  assert.equal(db.prepare('SELECT SUM(points) p FROM ranking_points WHERE athlete_id=?').get(a.id).p, pointsBefore);

  const g = ok(await new Client().get('/api/public/global/matches'));
  assert.equal(g.setup_required, true);
  assert.equal(g.items.length, 0);

  const fan = new Client();
  ok(await fan.post('/api/auth/login', { email: 'fan@x.test', password: 'FanPass12345' }));
  assert.equal((await fan.post('/api/me/checkout', { product_id: 1 })).body.error, 'payments_disabled');
  // Org admins cannot set prices
  assert.equal((await org1.post('/api/admin/products', { kind: 'tournament_pass', name: 'x', tournament_id: 1, price_aed: 10 })).status, 403);
  // Free promo flow works without a payment provider
  ok(await owner.put('/api/admin/settings', { 'payments.enabled': true }));
  const p = ok(await owner.post('/api/admin/products', { kind: 'tournament_pass', name: 'Open pass', tournament_id: 1, price_aed: 25 }), 201);
  ok(await owner.post('/api/admin/promo-codes', { code: 'MEDIA100', percent_off: 100 }), 201);
  assert.equal((await fan.post('/api/me/checkout', { product_id: p.id })).body.error, 'payment_provider_not_configured');
  assert.equal(ok(await fan.post('/api/me/checkout', { product_id: p.id, promo_code: 'media100' })).status, 'paid');
});

test('AI newsroom: rumours never auto-publish; official sources do; story upgrades are labelled', async () => {
  setSetting(db, 'news.ai.enabled', true);
  const mk = (name, url, trust) => Number(db.prepare('INSERT INTO news_sources(name,url,trust_level,license_note) VALUES (?,?,?,?)').run(name, url, trust, 'test').lastInsertRowid);
  const rumor = mk('Gossip Wire', 'https://g.test/rss', 'rumor');
  const official = mk('Club Official', 'https://club.test/rss', 'official');
  const fake = async (_db, items) => ({ category: 'transfer_official', sport: 'football', speculative: items.every((i) => i.trust_level === 'rumor'), title_en: 'Club X signs Player Y', title_ar: 'النادي X يتعاقد مع اللاعب Y', summary_en: 'Summary.', summary_ar: 'ملخص.', tags: ['club x'], model: 'test' });
  ingestItems(db, { id: rumor, name: 'Gossip Wire' }, [{ guid: 'r1', url: 'https://g.test/1', title: 'Club X close to signing striker Player Y', excerpt: '' }]);
  await processClusters(db, { summariser: fake });
  let art = db.prepare("SELECT * FROM articles WHERE origin='ai'").get();
  assert.equal(art.status, 'review');
  assert.equal(art.verification, 'rumor');
  assert.equal(art.category, 'transfer_rumor'); // model's "official" label was overridden
  ingestItems(db, { id: official, name: 'Club Official' }, [{ guid: 'o1', url: 'https://club.test/1', title: 'Club X signs striker Player Y', excerpt: '' }]);
  await processClusters(db, { summariser: fake });
  art = db.prepare('SELECT * FROM articles WHERE id=?').get(art.id);
  assert.equal(art.verification, 'official');
  assert.equal(art.status, 'published');
  assert.match(art.correction_note_en, /Updated: status changed from rumor to official/);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM article_sources WHERE article_id=?').get(art.id).n, 2);
});
