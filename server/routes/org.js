// Organization portal: clubs, schools, universities, academies. Every query is scoped to the
// caller's organization server-side (assertOrgAccess); admins may act on any organization.
import { Router } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';
import { h, validate, HttpError, audit } from '../http.js';
import { requireAuth, requireRole, assertOrgAccess, hashIdentity, isAdmin } from '../auth.js';
import { json, tx } from '../db.js';
import { ageOn } from './public.js';
import { notify } from '../services/notifications.js';
import { getSetting } from '../services/settings.js';

const PRIVATE_DIR = path.resolve(process.env.PRIVATE_UPLOAD_DIR || 'data/private');
fs.mkdirSync(PRIVATE_DIR, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({ destination: PRIVATE_DIR, filename: (_r, f, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(f.originalname).toLowerCase().slice(0, 6)) }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_r, f, cb) => cb(null, ['application/pdf', 'image/jpeg', 'image/png'].includes(f.mimetype)),
});

export function nextAthleteCode(db, country = 'AE') {
  const n = db.prepare('SELECT COUNT(*) n FROM athletes').get().n + 1;
  return `BP-${country}-${String(n).padStart(6, '0')}`;
}

/** Duplicate detection: exact identity-document hash, or same normalized name + DOB + gender. */
export function findDuplicates(db, { identity_hash, first_name, last_name, date_of_birth, gender }, excludeId = -1) {
  const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}]/gu, '');
  const out = [];
  if (identity_hash) for (const a of db.prepare("SELECT id, athlete_code FROM athletes WHERE identity_hash=? AND id<>? AND status<>'merged'").all(identity_hash, excludeId)) out.push({ ...a, reason: 'identity_document_match' });
  for (const a of db.prepare("SELECT id, athlete_code, first_name, last_name FROM athletes WHERE date_of_birth=? AND gender=? AND id<>? AND status<>'merged'").all(date_of_birth, gender, excludeId)) {
    if (norm(a.first_name) === norm(first_name) && norm(a.last_name) === norm(last_name) && !out.some((o) => o.id === a.id)) out.push({ id: a.id, athlete_code: a.athlete_code, reason: 'name_dob_match' });
  }
  return out;
}

export default function orgRoutes(db) {
  const r = Router();
  r.use(requireAuth);

  const orgId = (req) => {
    const id = Number(req.query.org || req.body?.organization_id || req.user.organization_id);
    if (!id) throw new HttpError(403, 'no_organization');
    assertOrgAccess(req.user, id);
    const org = db.prepare('SELECT * FROM organizations WHERE id=?').get(id);
    if (!org) throw new HttpError(404, 'organization_not_found');
    if (org.status !== 'approved' && !isAdmin(req.user)) throw new HttpError(403, `organization_${org.status}`);
    return id;
  };

  // ── Application (any signed-in user can apply on behalf of an organization) ──
  r.post('/apply', h((req, res) => {
    const b = validate(req.body, { name: 'string!', name_ar: 'string', type: ['enum!', 'club', 'school', 'university', 'academy', 'federation', 'other'], emirate: 'string', license_no: 'string', contact_email: 'email!', contact_phone: 'string', sports: 'json' });
    if (req.user.organization_id) throw new HttpError(409, 'already_linked_to_organization');
    const sports = Array.isArray(b.sports) ? b.sports.filter((s) => db.prepare('SELECT 1 FROM sports WHERE code=?').get(s)) : [];
    const id = tx(db, () => {
      const o = db.prepare('INSERT INTO organizations(name,name_ar,type,emirate,license_no,contact_email,contact_phone,sports) VALUES (?,?,?,?,?,?,?,?)')
        .run(b.name, b.name_ar ?? null, b.type, b.emirate ?? null, b.license_no ?? null, b.contact_email, b.contact_phone ?? null, JSON.stringify(sports));
      const id = Number(o.lastInsertRowid);
      db.prepare('UPDATE users SET organization_id=? WHERE id=?').run(id, req.user.id);
      return id;
    });
    audit(db, req, 'org.applied', 'organization', id);
    const admins = db.prepare("SELECT id FROM users WHERE role IN ('super_admin','admin') AND status='active'").all().map((u) => u.id);
    notify(db, admins, { type: 'system', dedupeKey: `org-apply:${id}`, title: `New organization application: ${b.name}`, link: '/admin/organizations' });
    res.status(201).json({ id, status: 'pending' });
  }));

  r.get('/mine', h((req, res) => {
    if (!req.user.organization_id) return res.json({ organization: null });
    const o = db.prepare('SELECT * FROM organizations WHERE id=?').get(req.user.organization_id);
    res.json({ organization: o && { ...o, sports: json(o.sports, []) } });
  }));

  // Everything below requires an approved org admin (or platform admin).
  const orgOnly = requireRole('org_admin', 'admin');

  r.get('/overview', orgOnly, h((req, res) => {
    const id = orgId(req);
    const q = (sql) => db.prepare(sql).get(id);
    res.json({
      athletes: q("SELECT COUNT(*) n FROM athletes WHERE organization_id=? AND status IN ('active','pending_review')").n,
      teams: q('SELECT COUNT(*) n FROM teams WHERE organization_id=?').n,
      coaches: q('SELECT COUNT(*) n FROM coaches WHERE organization_id=?').n,
      registrations: db.prepare('SELECT status, COUNT(*) n FROM registrations WHERE organization_id=? GROUP BY status').all(id),
      medals: db.prepare("SELECT p.medal, COUNT(*) n FROM placements p JOIN registrations r ON r.id=p.registration_id WHERE r.organization_id=? AND p.medal IS NOT NULL GROUP BY p.medal").all(id),
      upcoming: db.prepare(`SELECT m.id, m.scheduled_at, m.status, d.name division, t.name tournament, a.name area FROM matches m JOIN divisions d ON d.id=m.division_id JOIN tournaments t ON t.id=d.tournament_id
            LEFT JOIN competition_areas a ON a.id=m.area_id JOIN registrations r ON r.id IN (m.reg_a, m.reg_b)
            WHERE r.organization_id=? AND d.draw_status='published' AND m.status NOT IN ('verified','cancelled','walkover') ORDER BY m.scheduled_at LIMIT 30`).all(id),
      results: db.prepare(`SELECT m.id, m.result_summary, m.winner_reg, r.id reg, t.name tournament, d.name division, m.verified_at FROM matches m JOIN divisions d ON d.id=m.division_id JOIN tournaments t ON t.id=d.tournament_id
            JOIN registrations r ON r.id IN (m.reg_a, m.reg_b) WHERE r.organization_id=? AND m.status='verified' AND m.is_bye=0 ORDER BY m.verified_at DESC LIMIT 30`).all(id),
      ranking_points: db.prepare("SELECT sport, ROUND(SUM(points),1) points FROM ranking_points WHERE organization_id=? GROUP BY sport").all(id),
    });
  }));

  // ── Athletes ──
  const athleteSpec = { first_name: 'string!', last_name: 'string!', name_ar: 'string', gender: ['enum!', 'M', 'F'], date_of_birth: 'date!', nationality: 'string', identity_document: 'string', primary_sport: 'string!', weight_kg: 'number', belt: 'string', skill_level: 'string', public_profile: 'bool' };

  r.get('/athletes', orgOnly, h((req, res) => {
    const id = orgId(req);
    // Org admins see their own athletes' private details (DOB) – never the identity hash.
    res.json(db.prepare(`SELECT id, athlete_code, first_name, last_name, name_ar, gender, date_of_birth, nationality, primary_sport, weight_kg, belt, skill_level, public_profile, status, created_at,
        (SELECT COUNT(*) FROM athlete_documents WHERE athlete_id=athletes.id) documents FROM athletes WHERE organization_id=? AND status<>'merged' ORDER BY last_name`).all(id));
  }));

  r.post('/athletes', orgOnly, h((req, res) => {
    const id = orgId(req);
    const b = validate(req.body, athleteSpec);
    if (!db.prepare('SELECT 1 FROM sports WHERE code=?').get(b.primary_sport)) throw new HttpError(422, 'unknown_sport');
    if (ageOn(b.date_of_birth) < 3 || ageOn(b.date_of_birth) > 100) throw new HttpError(422, 'implausible_date_of_birth');
    const identity_hash = hashIdentity(b.identity_document);
    const dups = findDuplicates(db, { ...b, identity_hash });
    // Exact identity match is never silently duplicated: the existing profile must be transferred instead.
    if (dups.some((d) => d.reason === 'identity_document_match')) throw new HttpError(409, 'athlete_exists_request_transfer', dups);
    const athlete = tx(db, () => {
      const code = nextAthleteCode(db);
      const a = db.prepare(`INSERT INTO athletes(athlete_code,first_name,last_name,name_ar,gender,date_of_birth,nationality,identity_hash,primary_sport,organization_id,weight_kg,belt,skill_level,public_profile,status,created_by)
                            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(code, b.first_name, b.last_name, b.name_ar ?? null, b.gender, b.date_of_birth, b.nationality ?? null, identity_hash, b.primary_sport, id, b.weight_kg ?? null, b.belt ?? null, b.skill_level ?? null, b.public_profile === false ? 0 : 1, dups.length ? 'pending_review' : 'active', req.user.id);
      const aid = Number(a.lastInsertRowid);
      for (const d of dups) db.prepare('INSERT INTO duplicate_reviews(athlete_id,candidate_id,reason) VALUES (?,?,?)').run(aid, d.id, d.reason);
      return { id: aid, athlete_code: code, status: dups.length ? 'pending_review' : 'active' };
    });
    audit(db, req, 'athlete.created', 'athlete', athlete.id, { duplicates: dups.length });
    res.status(201).json({ ...athlete, possible_duplicates: dups });
  }));

  r.put('/athletes/:id', orgOnly, h((req, res) => {
    const a = db.prepare('SELECT * FROM athletes WHERE id=?').get(req.params.id);
    if (!a) throw new HttpError(404, 'athlete_not_found');
    assertOrgAccess(req.user, a.organization_id);
    const b = validate(req.body, { weight_kg: 'number', belt: 'string', skill_level: 'string', public_profile: 'bool', name_ar: 'string' });
    db.prepare("UPDATE athletes SET weight_kg=COALESCE(?,weight_kg), belt=COALESCE(?,belt), skill_level=COALESCE(?,skill_level), public_profile=COALESCE(?,public_profile), name_ar=COALESCE(?,name_ar), updated_at=datetime('now') WHERE id=?")
      .run(b.weight_kg ?? null, b.belt ?? null, b.skill_level ?? null, b.public_profile == null ? null : b.public_profile ? 1 : 0, b.name_ar ?? null, a.id);
    audit(db, req, 'athlete.updated', 'athlete', a.id, b);
    res.json({ ok: true });
  }));

  r.post('/athletes/:id/documents', orgOnly, upload.single('file'), h((req, res) => {
    const a = db.prepare('SELECT organization_id FROM athletes WHERE id=?').get(req.params.id);
    if (!a) throw new HttpError(404, 'athlete_not_found');
    assertOrgAccess(req.user, a.organization_id);
    if (!req.file) throw new HttpError(422, 'pdf_jpeg_png_required');
    const { kind } = validate(req.body, { kind: ['enum!', 'id_card', 'passport', 'guardian_consent', 'medical'] });
    db.prepare('INSERT INTO athlete_documents(athlete_id,kind,file_path,uploaded_by) VALUES (?,?,?,?)').run(req.params.id, kind, req.file.path, req.user.id);
    audit(db, req, 'athlete.document_uploaded', 'athlete', Number(req.params.id), { kind });
    res.status(201).json({ ok: true });
  }));

  // Transfer: receiving organization requests an existing athlete (by BIFA+ athlete code); admin approves.
  r.post('/transfers', orgOnly, h((req, res) => {
    const id = orgId(req);
    const { athlete_code } = validate(req.body, { athlete_code: 'string!' });
    const a = db.prepare("SELECT id, organization_id FROM athletes WHERE athlete_code=? AND status='active'").get(athlete_code);
    if (!a) throw new HttpError(404, 'athlete_not_found');
    if (a.organization_id === id) throw new HttpError(409, 'already_in_organization');
    if (db.prepare("SELECT 1 FROM athlete_transfers WHERE athlete_id=? AND status='requested'").get(a.id)) throw new HttpError(409, 'transfer_pending');
    const t = db.prepare('INSERT INTO athlete_transfers(athlete_id,from_org,to_org,requested_by) VALUES (?,?,?,?)').run(a.id, a.organization_id, id, req.user.id);
    audit(db, req, 'athlete.transfer_requested', 'athlete', a.id, { to: id });
    res.status(201).json({ id: Number(t.lastInsertRowid), status: 'requested' });
  }));
  r.get('/transfers', orgOnly, h((req, res) => {
    const id = orgId(req);
    res.json(db.prepare(`SELECT t.*, a.athlete_code, a.first_name, a.last_name, fo.name from_name, tor.name to_name FROM athlete_transfers t JOIN athletes a ON a.id=t.athlete_id
         LEFT JOIN organizations fo ON fo.id=t.from_org JOIN organizations tor ON tor.id=t.to_org WHERE t.from_org=? OR t.to_org=? ORDER BY t.id DESC`).all(id, id));
  }));

  // ── Coaches & teams ──
  r.get('/coaches', orgOnly, h((req, res) => res.json(db.prepare('SELECT * FROM coaches WHERE organization_id=? ORDER BY full_name').all(orgId(req)))));
  r.post('/coaches', orgOnly, h((req, res) => {
    const id = orgId(req);
    const b = validate(req.body, { full_name: 'string!', sport: 'string', certification: 'string', email: 'email', phone: 'string' });
    const c = db.prepare('INSERT INTO coaches(organization_id,full_name,sport,certification,email,phone) VALUES (?,?,?,?,?,?)').run(id, b.full_name, b.sport ?? null, b.certification ?? null, b.email ?? null, b.phone ?? null);
    res.status(201).json({ id: Number(c.lastInsertRowid) });
  }));
  r.delete('/coaches/:id', orgOnly, h((req, res) => {
    const c = db.prepare('SELECT organization_id FROM coaches WHERE id=?').get(req.params.id);
    if (!c) throw new HttpError(404, 'not_found');
    assertOrgAccess(req.user, c.organization_id);
    db.prepare('UPDATE teams SET coach_id=NULL WHERE coach_id=?').run(req.params.id);
    db.prepare('DELETE FROM coaches WHERE id=?').run(req.params.id);
    res.json({ ok: true });
  }));

  r.get('/teams', orgOnly, h((req, res) => {
    const id = orgId(req);
    res.json(db.prepare('SELECT t.*, c.full_name coach FROM teams t LEFT JOIN coaches c ON c.id=t.coach_id WHERE t.organization_id=? ORDER BY t.name').all(id)
      .map((t) => ({ ...t, members: db.prepare('SELECT a.id, a.athlete_code, a.first_name, a.last_name, m.shirt_no FROM team_members m JOIN athletes a ON a.id=m.athlete_id WHERE m.team_id=?').all(t.id) })));
  }));
  r.post('/teams', orgOnly, h((req, res) => {
    const id = orgId(req);
    const b = validate(req.body, { name: 'string!', sport: 'string!', gender: ['enum', 'M', 'F', 'X'], age_group: 'string', coach_id: 'int' });
    if (b.coach_id && db.prepare('SELECT organization_id FROM coaches WHERE id=?').get(b.coach_id)?.organization_id !== id) throw new HttpError(422, 'coach_not_in_organization');
    const t = db.prepare('INSERT INTO teams(organization_id,name,sport,gender,age_group,coach_id) VALUES (?,?,?,?,?,?)').run(id, b.name, b.sport, b.gender ?? null, b.age_group ?? null, b.coach_id ?? null);
    res.status(201).json({ id: Number(t.lastInsertRowid) });
  }));
  r.post('/teams/:id/members', orgOnly, h((req, res) => {
    const t = db.prepare('SELECT * FROM teams WHERE id=?').get(req.params.id);
    if (!t) throw new HttpError(404, 'team_not_found');
    assertOrgAccess(req.user, t.organization_id);
    const b = validate(req.body, { athlete_id: 'int!', shirt_no: 'int' });
    const a = db.prepare('SELECT organization_id FROM athletes WHERE id=?').get(b.athlete_id);
    if (a?.organization_id !== t.organization_id) throw new HttpError(422, 'athlete_not_in_organization');
    db.prepare('INSERT OR REPLACE INTO team_members(team_id,athlete_id,shirt_no) VALUES (?,?,?)').run(t.id, b.athlete_id, b.shirt_no ?? null);
    res.status(201).json({ ok: true });
  }));
  r.delete('/teams/:id/members/:athleteId', orgOnly, h((req, res) => {
    const t = db.prepare('SELECT organization_id FROM teams WHERE id=?').get(req.params.id);
    if (!t) throw new HttpError(404, 'team_not_found');
    assertOrgAccess(req.user, t.organization_id);
    db.prepare('DELETE FROM team_members WHERE team_id=? AND athlete_id=?').run(req.params.id, req.params.athleteId);
    res.json({ ok: true });
  }));

  // ── Tournament registration ──
  r.get('/registrations', orgOnly, h((req, res) => {
    const id = orgId(req);
    res.json(db.prepare(`SELECT r.id, r.status, r.payment_status, r.created_at, d.id division_id, d.name division, t.id tournament_id, t.name tournament, t.starts_on,
          a.first_name||' '||a.last_name athlete, tm.name team FROM registrations r JOIN divisions d ON d.id=r.division_id JOIN tournaments t ON t.id=d.tournament_id
          LEFT JOIN athletes a ON a.id=r.athlete_id LEFT JOIN teams tm ON tm.id=r.team_id WHERE r.organization_id=? ORDER BY r.id DESC`).all(id));
  }));

  r.post('/registrations', orgOnly, h((req, res) => {
    const id = orgId(req);
    const b = validate(req.body, { division_id: 'int!', athlete_id: 'int', team_id: 'int' });
    if (!!b.athlete_id === !!b.team_id) throw new HttpError(422, 'athlete_or_team_required');
    const d = db.prepare(`SELECT d.*, t.sport, t.status t_status, t.registration_opens, t.registration_closes, t.starts_on, t.registration_fee_aed FROM divisions d JOIN tournaments t ON t.id=d.tournament_id WHERE d.id=?`).get(b.division_id);
    if (!d) throw new HttpError(404, 'division_not_found');
    const now = new Date().toISOString().slice(0, 10);
    if (!['published', 'registration_open'].includes(d.t_status) || now < d.registration_opens || now > d.registration_closes) throw new HttpError(409, 'registration_closed');
    if (d.draw_status !== 'none') throw new HttpError(409, 'draw_already_generated');
    const problems = [];
    if (b.athlete_id) {
      if (d.participant_type !== 'individual') throw new HttpError(422, 'division_is_team_event');
      const a = db.prepare('SELECT * FROM athletes WHERE id=?').get(b.athlete_id);
      if (!a || a.organization_id !== id) throw new HttpError(422, 'athlete_not_in_organization');
      if (a.status !== 'active') problems.push('athlete_not_active');
      if (a.primary_sport !== d.sport) problems.push('sport_mismatch');
      if (d.gender && d.gender !== 'X' && a.gender !== d.gender) problems.push('gender');
      const age = ageOn(a.date_of_birth, new Date(d.starts_on));
      if (d.age_min != null && age < d.age_min) problems.push('too_young');
      if (d.age_max != null && age > d.age_max) problems.push('too_old');
      if (d.weight_min != null && !(a.weight_kg >= d.weight_min)) problems.push('weight_below_category');
      if (d.weight_max != null && !(a.weight_kg <= d.weight_max)) problems.push('weight_above_category');
      const belts = json(d.belt_levels, null);
      if (belts?.length && !belts.includes(a.belt)) problems.push('belt_not_eligible');
      if (age < (getSetting(db, 'privacy.minor_age') ?? 18) && !db.prepare("SELECT 1 FROM athlete_documents WHERE athlete_id=? AND kind='guardian_consent'").get(a.id)) problems.push('guardian_consent_missing');
    } else {
      if (d.participant_type !== 'team') throw new HttpError(422, 'division_is_individual_event');
      const t = db.prepare('SELECT * FROM teams WHERE id=?').get(b.team_id);
      if (!t || t.organization_id !== id) throw new HttpError(422, 'team_not_in_organization');
      if (t.sport !== d.sport) problems.push('sport_mismatch');
      if (d.gender && d.gender !== 'X' && t.gender && t.gender !== d.gender) problems.push('gender');
    }
    if (problems.length) throw new HttpError(422, 'not_eligible', problems);
    const count = db.prepare("SELECT COUNT(*) n FROM registrations WHERE division_id=? AND status IN ('pending','approved')").get(d.id).n;
    if (d.max_participants && count >= d.max_participants) throw new HttpError(409, 'division_full');
    const paid = getSetting(db, 'registration.paid_enabled') && d.registration_fee_aed > 0;
    try {
      const reg = db.prepare('INSERT INTO registrations(division_id,organization_id,athlete_id,team_id,payment_status,submitted_by) VALUES (?,?,?,?,?,?)')
        .run(d.id, id, b.athlete_id ?? null, b.team_id ?? null, paid ? 'pending' : 'not_required', req.user.id);
      audit(db, req, 'registration.submitted', 'registration', Number(reg.lastInsertRowid));
      res.status(201).json({ id: Number(reg.lastInsertRowid), status: 'pending', payment_required: paid });
    } catch (e) {
      if (String(e.message).includes('UNIQUE')) throw new HttpError(409, 'already_registered');
      throw e;
    }
  }));

  r.post('/registrations/:id/withdraw', orgOnly, h((req, res) => {
    const reg = db.prepare('SELECT r.*, d.draw_status FROM registrations r JOIN divisions d ON d.id=r.division_id WHERE r.id=?').get(req.params.id);
    if (!reg) throw new HttpError(404, 'not_found');
    assertOrgAccess(req.user, reg.organization_id);
    if (reg.draw_status !== 'none') throw new HttpError(409, 'contact_administrator_after_draw');
    db.prepare("UPDATE registrations SET status='withdrawn' WHERE id=?").run(reg.id);
    audit(db, req, 'registration.withdrawn', 'registration', reg.id);
    res.json({ ok: true });
  }));

  return r;
}
