// Master administrator API. Every route is server-side authorised; admin roles also require MFA.
import { Router } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';
import { h, validate, HttpError, audit, slugify, paginate } from '../http.js';
import { requireRole, hashPassword } from '../auth.js';
import { json, tx } from '../db.js';
import { allSettings, setSetting, getSetting, DEFAULT_SETTINGS } from '../services/settings.js';
import * as T from '../services/tournament.js';
import { SUPPORTED_FORMATS } from '../services/draw.js';
import { notify, followersOf } from '../services/notifications.js';
import { announceArticle, pollSources, processClusters, aiConfigured } from '../services/newsroom.js';
import { STREAM_PROVIDERS, streamingStatus } from '../integrations/streaming.js';
import { paymentsConfigured, refund as providerRefund } from '../integrations/payments.js';
import { coverage, footballData, setFootballDataKey, footballKeySource } from '../integrations/sportsData.js';
import Anthropic from '@anthropic-ai/sdk';
import { setAnthropicKey, anthropicKeySource, anthropicClientOptions, looksLikeAnthropicKey } from '../integrations/anthropicKey.js';
import { pushProvider } from '../integrations/push.js';
import { publish } from '../realtime.js';

const BRAND_DIR = path.resolve(process.env.BRAND_UPLOAD_DIR || 'data/brand');
fs.mkdirSync(BRAND_DIR, { recursive: true });
const brandUpload = multer({
  storage: multer.diskStorage({ destination: BRAND_DIR, filename: (_r, f, cb) => cb(null, crypto.randomBytes(12).toString('hex') + path.extname(f.originalname).toLowerCase().slice(0, 6)) }),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_r, f, cb) => cb(null, ['image/png', 'image/svg+xml', 'image/webp', 'image/jpeg'].includes(f.mimetype)),
});

export default function adminRoutes(db) {
  const r = Router();
  const admin = requireRole('admin');
  const editor = requireRole('admin', 'editor');
  const superOnly = requireRole('super_admin');
  const one = (sql, ...a) => db.prepare(sql).get(...a);
  const all = (sql, ...a) => db.prepare(sql).all(...a);
  const mustGet = (table, id) => {
    const row = one(`SELECT * FROM ${table} WHERE id=?`, id);
    if (!row) throw new HttpError(404, `${table}_not_found`);
    return row;
  };

  // ── Overview & analytics ──
  r.get('/overview', editor, h((req, res) => {
    const c = (sql) => one(sql).n;
    res.json({
      users: c("SELECT COUNT(*) n FROM users WHERE status='active'"),
      organizations: all('SELECT status, COUNT(*) n FROM organizations GROUP BY status'),
      athletes: c("SELECT COUNT(*) n FROM athletes WHERE status='active'"),
      pending_athlete_reviews: c("SELECT COUNT(*) n FROM duplicate_reviews WHERE status='open'"),
      pending_transfers: c("SELECT COUNT(*) n FROM athlete_transfers WHERE status='requested'"),
      pending_registrations: c("SELECT COUNT(*) n FROM registrations WHERE status='pending'"),
      tournaments: all('SELECT status, COUNT(*) n FROM tournaments GROUP BY status'),
      live_matches: c("SELECT COUNT(*) n FROM matches WHERE status IN ('live','paused')"),
      results_awaiting_verification: c("SELECT COUNT(*) n FROM matches WHERE status='submitted'"),
      news_review_queue: c("SELECT COUNT(*) n FROM articles WHERE status='review'"),
      news_detected_unprocessed: c('SELECT COUNT(*) n FROM news_items WHERE processed=0'),
      live_streams: c("SELECT COUNT(*) n FROM streams WHERE status='live'"),
      revenue_30d_fils: c("SELECT COALESCE(SUM(amount_fils),0) n FROM orders WHERE status='paid' AND paid_at > datetime('now','-30 days')"),
      signups_by_day: all("SELECT substr(created_at,1,10) day, COUNT(*) n FROM users WHERE created_at > datetime('now','-30 days') GROUP BY day ORDER BY day"),
      integrations: integrationStatus(),
    });
  }));

  function integrationStatus() {
    return {
      sports_data: coverage(), football_data_source: footballKeySource(),
      ai_news: { configured: aiConfigured(), source: anthropicKeySource(), env: 'ANTHROPIC_API_KEY' },
      ai_assistant: { configured: aiConfigured(), source: anthropicKeySource(), enabled: !!getSetting(db, 'assistant.enabled'), env: 'ANTHROPIC_API_KEY' },
      streaming: streamingStatus(),
      payments: { stripe: paymentsConfigured(), env: 'STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET', apple_iap: !!process.env.APPLE_IAP_KEY_ID, google_play: !!process.env.GOOGLE_PLAY_SERVICE_ACCOUNT },
      push: { configured: pushProvider.configured, env: 'VAPID_PRIVATE_KEY / FCM_SERVER_KEY' },
      brand_assets: { logo_uploaded: !!one("SELECT 1 n FROM brand_assets WHERE kind='logo' AND approved=1"), theme_configured: !!allSettings(db)['brand.theme']?.configured },
    };
  }

  // ── Organizations ──
  r.get('/organizations', admin, h((req, res) => {
    const st = req.query.status;
    res.json(all(`SELECT o.*, (SELECT COUNT(*) FROM athletes WHERE organization_id=o.id) athletes,
        (SELECT email FROM users WHERE organization_id=o.id ORDER BY id LIMIT 1) applicant FROM organizations o ${st ? 'WHERE status=?' : ''} ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC`, ...(st ? [st] : [])));
  }));
  r.post('/organizations/:id/decision', admin, h((req, res) => {
    const o = mustGet('organizations', req.params.id);
    const b = validate(req.body, { status: ['enum!', 'approved', 'rejected', 'suspended'], note: 'string', can_host_tournaments: 'bool' });
    tx(db, () => {
      db.prepare("UPDATE organizations SET status=?, review_note=?, reviewed_by=?, reviewed_at=datetime('now'), can_host_tournaments=COALESCE(?,can_host_tournaments) WHERE id=?")
        .run(b.status, b.note ?? null, req.user.id, b.can_host_tournaments == null ? null : b.can_host_tournaments ? 1 : 0, o.id);
      // Applicant user(s) become org admins on approval; lose org rights otherwise.
      if (b.status === 'approved') db.prepare("UPDATE users SET role='org_admin' WHERE organization_id=? AND role='fan'").run(o.id);
      else db.prepare("UPDATE users SET role='fan' WHERE organization_id=? AND role='org_admin'").run(o.id);
    });
    audit(db, req, `org.${b.status}`, 'organization', o.id, { note: b.note });
    notify(db, all('SELECT id FROM users WHERE organization_id=?', o.id).map((u) => u.id), { type: 'org_status', dedupeKey: `org:${o.id}:${b.status}:${Date.now()}`, title: `Organization ${b.status}: ${o.name}`, body: b.note ?? null, link: '/org' });
    res.json({ ok: true });
  }));

  // ── Users & roles ──
  r.get('/users', admin, h((req, res) => {
    const { limit, offset } = paginate(req);
    const q = req.query.q ? `%${req.query.q}%` : '%';
    res.json(all(`SELECT u.id,u.email,u.display_name,u.role,u.status,u.organization_id,o.name org,u.mfa_enabled,u.created_at FROM users u LEFT JOIN organizations o ON o.id=u.organization_id
        WHERE (u.email LIKE ? OR u.display_name LIKE ?) ${req.query.role ? 'AND u.role=?' : ''} ORDER BY u.id DESC LIMIT ? OFFSET ?`, q, q, ...(req.query.role ? [req.query.role] : []), limit, offset));
  }));
  r.post('/users/:id/role', admin, h((req, res) => {
    const u = mustGet('users', req.params.id);
    const b = validate(req.body, { role: ['enum!', 'admin', 'editor', 'org_admin', 'referee', 'fan'], organization_id: 'int' });
    // Only the platform owner can create or demote administrators; the owner account can never be changed here.
    if (u.role === 'super_admin') throw new HttpError(403, 'owner_immutable');
    if ((b.role === 'admin' || u.role === 'admin') && req.user.role !== 'super_admin') throw new HttpError(403, 'owner_only');
    if (b.role === 'org_admin') {
      const org = b.organization_id ? one("SELECT id FROM organizations WHERE id=? AND status='approved'", b.organization_id) : null;
      if (!org) throw new HttpError(422, 'approved_organization_required');
    }
    tx(db, () => {
      db.prepare('UPDATE users SET role=?, organization_id=? WHERE id=?').run(b.role, b.role === 'org_admin' ? b.organization_id : u.organization_id, u.id);
      if (b.role === 'referee') db.prepare('INSERT OR IGNORE INTO referees(user_id) VALUES (?)').run(u.id);
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id); // force re-login with new privileges
    });
    audit(db, req, 'user.role_changed', 'user', u.id, { from: u.role, to: b.role });
    res.json({ ok: true });
  }));
  r.post('/users/:id/status', admin, h((req, res) => {
    const u = mustGet('users', req.params.id);
    if (u.role === 'super_admin') throw new HttpError(403, 'owner_immutable');
    const { status } = validate(req.body, { status: ['enum!', 'active', 'suspended'] });
    db.prepare('UPDATE users SET status=? WHERE id=?').run(status, u.id);
    if (status === 'suspended') db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id);
    audit(db, req, `user.${status}`, 'user', u.id);
    res.json({ ok: true });
  }));
  r.post('/users/:id/reset-mfa', superOnly, h((req, res) => {
    db.prepare('UPDATE users SET mfa_enabled=0, mfa_secret=NULL WHERE id=?').run(req.params.id);
    audit(db, req, 'user.mfa_reset', 'user', Number(req.params.id));
    res.json({ ok: true });
  }));
  r.post('/users', admin, h((req, res) => {
    const b = validate(req.body, { email: 'email!', display_name: 'string!', role: ['enum!', 'editor', 'referee', 'org_admin', 'fan'], organization_id: 'int' });
    if (one('SELECT 1 n FROM users WHERE email=?', b.email)) throw new HttpError(409, 'email_taken');
    const tempPw = crypto.randomBytes(9).toString('base64url') + '7a';
    const u = db.prepare('INSERT INTO users(email,password_hash,display_name,role,organization_id) VALUES (?,?,?,?,?)').run(b.email, hashPassword(tempPw), b.display_name, b.role, b.organization_id ?? null);
    if (b.role === 'referee') db.prepare('INSERT INTO referees(user_id) VALUES (?)').run(Number(u.lastInsertRowid));
    audit(db, req, 'user.created', 'user', Number(u.lastInsertRowid), { role: b.role });
    res.status(201).json({ id: Number(u.lastInsertRowid), temporary_password: tempPw, note: 'Share via a secure channel; the user must change it at first login.' });
  }));

  // ── Athletes: search, duplicates, transfers ──
  r.get('/athletes', admin, h((req, res) => {
    const { limit, offset } = paginate(req);
    const q = req.query.q ? `%${req.query.q}%` : '%';
    res.json(all(`SELECT a.id,a.athlete_code,a.first_name,a.last_name,a.gender,a.date_of_birth,a.primary_sport,a.status,a.weight_kg,a.belt,o.name org,
        (SELECT COUNT(*) FROM athlete_documents WHERE athlete_id=a.id) documents FROM athletes a LEFT JOIN organizations o ON o.id=a.organization_id
        WHERE (a.first_name||' '||a.last_name LIKE ? OR a.athlete_code LIKE ?) ${req.query.status ? 'AND a.status=?' : ''} ORDER BY a.id DESC LIMIT ? OFFSET ?`, q, q, ...(req.query.status ? [req.query.status] : []), limit, offset));
  }));
  r.get('/athletes/:id/documents', admin, h((req, res) => res.json(all('SELECT id,kind,created_at FROM athlete_documents WHERE athlete_id=?', req.params.id))));
  r.get('/documents/:id', admin, h((req, res) => {
    const d = mustGet('athlete_documents', req.params.id);
    audit(db, req, 'document.viewed', 'athlete', d.athlete_id, { document: d.id });
    res.sendFile(d.file_path);
  }));
  r.get('/duplicate-reviews', admin, h((req, res) => res.json(all(`SELECT r.*, a.athlete_code a_code, a.first_name||' '||a.last_name a_name, a.date_of_birth a_dob, ao.name a_org,
      c.athlete_code c_code, c.first_name||' '||c.last_name c_name, c.date_of_birth c_dob, co.name c_org
      FROM duplicate_reviews r JOIN athletes a ON a.id=r.athlete_id JOIN athletes c ON c.id=r.candidate_id LEFT JOIN organizations ao ON ao.id=a.organization_id LEFT JOIN organizations co ON co.id=c.organization_id
      WHERE r.status='open' ORDER BY r.id`))));
  r.post('/duplicate-reviews/:id', admin, h((req, res) => {
    const rv = mustGet('duplicate_reviews', req.params.id);
    const { decision } = validate(req.body, { decision: ['enum!', 'not_duplicate', 'merge'] });
    tx(db, () => {
      if (decision === 'merge') {
        // Keep the original (candidate) record: move history from the new record, then retire it.
        for (const t of ['registrations', 'ranking_points', 'achievements', 'team_members', 'athlete_documents']) db.prepare(`UPDATE OR IGNORE ${t} SET athlete_id=? WHERE athlete_id=?`).run(rv.candidate_id, rv.athlete_id);
        db.prepare("UPDATE athletes SET status='merged', merged_into=? WHERE id=?").run(rv.candidate_id, rv.athlete_id);
      } else {
        const open = one("SELECT COUNT(*) n FROM duplicate_reviews WHERE athlete_id=? AND status='open' AND id<>?", rv.athlete_id, rv.id).n;
        if (!open) db.prepare("UPDATE athletes SET status='active' WHERE id=? AND status='pending_review'").run(rv.athlete_id);
      }
      db.prepare('UPDATE duplicate_reviews SET status=?, decided_by=? WHERE id=?').run(decision === 'merge' ? 'merged' : 'not_duplicate', req.user.id, rv.id);
    });
    audit(db, req, `athlete.duplicate_${decision}`, 'athlete', rv.athlete_id, { candidate: rv.candidate_id });
    res.json({ ok: true });
  }));
  r.get('/transfers', admin, h((req, res) => res.json(all(`SELECT t.*, a.athlete_code, a.first_name||' '||a.last_name athlete, fo.name from_name, tor.name to_name FROM athlete_transfers t
      JOIN athletes a ON a.id=t.athlete_id LEFT JOIN organizations fo ON fo.id=t.from_org JOIN organizations tor ON tor.id=t.to_org ORDER BY CASE t.status WHEN 'requested' THEN 0 ELSE 1 END, t.id DESC LIMIT 200`))));
  r.post('/transfers/:id', admin, h((req, res) => {
    const t = mustGet('athlete_transfers', req.params.id);
    if (t.status !== 'requested') throw new HttpError(409, 'already_decided');
    const { decision } = validate(req.body, { decision: ['enum!', 'approved', 'rejected'] });
    tx(db, () => {
      db.prepare("UPDATE athlete_transfers SET status=?, decided_by=?, decided_at=datetime('now') WHERE id=?").run(decision, req.user.id, t.id);
      // Profile, history, medals and ranking points stay on the same athlete record; only current affiliation changes.
      if (decision === 'approved') {
        db.prepare("UPDATE athletes SET organization_id=?, updated_at=datetime('now') WHERE id=?").run(t.to_org, t.athlete_id);
        db.prepare('DELETE FROM team_members WHERE athlete_id=? AND team_id IN (SELECT id FROM teams WHERE organization_id=?)').run(t.athlete_id, t.from_org ?? -1);
      }
    });
    audit(db, req, `athlete.transfer_${decision}`, 'athlete', t.athlete_id, { from: t.from_org, to: t.to_org });
    res.json({ ok: true });
  }));

  // ── Referees & scoring devices ──
  r.get('/referees', admin, h((req, res) => res.json(all(`SELECT r.*, u.display_name, u.email, (SELECT COUNT(*) FROM matches WHERE referee_user_id=u.id AND status NOT IN ('verified','cancelled')) assigned
      FROM referees r JOIN users u ON u.id=r.user_id ORDER BY u.display_name`).map((x) => ({ ...x, sports: json(x.sports, []) })))));
  r.put('/referees/:userId', admin, h((req, res) => {
    const b = validate(req.body, { sports: 'json', license_level: 'string', active: 'bool' });
    db.prepare('UPDATE referees SET sports=COALESCE(?,sports), license_level=COALESCE(?,license_level), active=COALESCE(?,active) WHERE user_id=?')
      .run(b.sports ? JSON.stringify(b.sports) : null, b.license_level ?? null, b.active == null ? null : b.active ? 1 : 0, req.params.userId);
    audit(db, req, 'referee.updated', 'user', Number(req.params.userId), b);
    res.json({ ok: true });
  }));
  r.get('/devices', admin, h((req, res) => res.json(all('SELECT id,name,vendor,area_id,active,created_at FROM scoring_devices ORDER BY id DESC'))));
  r.post('/devices', admin, h((req, res) => {
    const b = validate(req.body, { name: 'string!', vendor: 'string!', area_id: 'int' });
    const key = `bpdev_${crypto.randomBytes(24).toString('base64url')}`;
    const d = db.prepare('INSERT INTO scoring_devices(name,vendor,api_key_hash,area_id) VALUES (?,?,?,?)').run(b.name, b.vendor, crypto.createHash('sha256').update(key).digest('hex'), b.area_id ?? null);
    audit(db, req, 'device.registered', 'scoring_device', Number(d.lastInsertRowid));
    res.status(201).json({ id: Number(d.lastInsertRowid), api_key: key, note: 'Shown once. Store it in the scoring device configuration.' });
  }));
  r.post('/devices/:id/revoke', admin, h((req, res) => {
    db.prepare('UPDATE scoring_devices SET active=0 WHERE id=?').run(req.params.id);
    audit(db, req, 'device.revoked', 'scoring_device', Number(req.params.id));
    res.json({ ok: true });
  }));

  // ── Sports configuration ──
  r.get('/sports', admin, h((req, res) => res.json(all('SELECT * FROM sports ORDER BY name_en').map((s) => ({ ...s, config: json(s.config), ranking_config: json(s.ranking_config) })))));
  r.put('/sports/:code', admin, h((req, res) => {
    const b = validate(req.body, { name_en: 'string', name_ar: 'string', config: 'json', ranking_config: 'json', active: 'bool' });
    const s = one('SELECT * FROM sports WHERE code=?', req.params.code);
    if (!s) throw new HttpError(404, 'sport_not_found');
    db.prepare('UPDATE sports SET name_en=COALESCE(?,name_en), name_ar=COALESCE(?,name_ar), config=COALESCE(?,config), ranking_config=COALESCE(?,ranking_config), active=COALESCE(?,active) WHERE code=?')
      .run(b.name_en ?? null, b.name_ar ?? null, b.config ? JSON.stringify(b.config) : null, b.ranking_config ? JSON.stringify(b.ranking_config) : null, b.active == null ? null : b.active ? 1 : 0, s.code);
    audit(db, req, 'sport.updated', 'sport', s.id, b);
    res.json({ ok: true });
  }));
  r.post('/sports', admin, h((req, res) => {
    const b = validate(req.body, { code: 'string!', name_en: 'string!', name_ar: 'string!', kind: ['enum!', 'individual', 'team', 'both'], scoring_engine: ['enum!', 'goals', 'sets', 'points_periods', 'combat_points', 'combat_rounds', 'judo', 'timed', 'runs'], config: 'json', ranking_config: 'json' });
    if (!/^[a-z_]{2,30}$/.test(b.code)) throw new HttpError(422, 'invalid_code');
    db.prepare('INSERT INTO sports(code,name_en,name_ar,kind,scoring_engine,config,ranking_config) VALUES (?,?,?,?,?,?,?)')
      .run(b.code, b.name_en, b.name_ar, b.kind, b.scoring_engine, JSON.stringify(b.config || {}), JSON.stringify(b.ranking_config || { placements: { 1: 60, 2: 40, 3: 25 }, participation: 1, window_months: 12 }));
    audit(db, req, 'sport.created', 'sport', null, { code: b.code });
    res.status(201).json({ ok: true });
  }));

  // ── Venues & tournaments ──
  r.get('/venues', admin, (req, res) => res.json(all('SELECT * FROM venues ORDER BY name')));
  r.post('/venues', admin, h((req, res) => {
    const b = validate(req.body, { name: 'string!', name_ar: 'string', city: 'string!', country: 'string', address: 'string' });
    const v = db.prepare('INSERT INTO venues(name,name_ar,city,country,address) VALUES (?,?,?,?,?)').run(b.name, b.name_ar ?? null, b.city, b.country || 'AE', b.address ?? null);
    res.status(201).json({ id: Number(v.lastInsertRowid) });
  }));

  const tSpec = { name: 'string!', name_ar: 'string', sport: 'string!', country: 'string', city: 'string', venue_id: 'int', starts_on: 'date!', ends_on: 'date!', registration_opens: 'date!', registration_closes: 'date!', eligibility: 'text', rules: 'text', is_official: 'bool', host_org_id: 'int', registration_fee_aed: 'int', daily_start: 'string', daily_end: 'string' };
  const checkDates = (b) => {
    if (b.ends_on < b.starts_on) throw new HttpError(422, 'ends_before_start');
    if (b.registration_closes < b.registration_opens) throw new HttpError(422, 'registration_window_invalid');
    if (b.registration_closes > b.starts_on) throw new HttpError(422, 'registration_must_close_before_start');
    for (const k of ['daily_start', 'daily_end']) if (b[k] && !/^\d{2}:\d{2}$/.test(b[k])) throw new HttpError(422, `${k}_invalid`);
  };

  r.get('/tournaments', admin, (req, res) => res.json(all(`SELECT t.*, (SELECT COUNT(*) FROM divisions WHERE tournament_id=t.id) divisions,
      (SELECT COUNT(*) FROM registrations r JOIN divisions d ON d.id=r.division_id WHERE d.tournament_id=t.id AND r.status='pending') pending_registrations FROM tournaments t ORDER BY t.starts_on DESC`)));
  r.post('/tournaments', admin, h((req, res) => {
    const b = validate(req.body, tSpec);
    checkDates(b);
    if (!one('SELECT 1 n FROM sports WHERE code=? AND active=1', b.sport)) throw new HttpError(422, 'unknown_sport');
    if (b.host_org_id && !one("SELECT 1 n FROM organizations WHERE id=? AND status='approved' AND can_host_tournaments=1", b.host_org_id)) throw new HttpError(422, 'organization_not_permitted_to_host');
    const slug = `${slugify(b.name)}-${b.starts_on.slice(0, 4)}-${crypto.randomBytes(2).toString('hex')}`;
    const t = db.prepare(`INSERT INTO tournaments(slug,name,name_ar,sport,country,city,venue_id,starts_on,ends_on,registration_opens,registration_closes,eligibility,rules,is_official,host_org_id,registration_fee_aed,daily_start,daily_end,created_by)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(slug, b.name, b.name_ar ?? null, b.sport, b.country || 'AE', b.city ?? null, b.venue_id ?? null, b.starts_on, b.ends_on, b.registration_opens, b.registration_closes, b.eligibility ?? null, b.rules ?? null, b.is_official === false ? 0 : 1, b.host_org_id ?? null, b.registration_fee_aed ?? 0, b.daily_start || '09:00', b.daily_end || '21:00', req.user.id);
    audit(db, req, 'tournament.created', 'tournament', Number(t.lastInsertRowid));
    res.status(201).json({ id: Number(t.lastInsertRowid), slug });
  }));
  r.get('/tournaments/:id', admin, h((req, res) => {
    const t = mustGet('tournaments', req.params.id);
    res.json({
      ...t,
      areas: all('SELECT * FROM competition_areas WHERE tournament_id=? ORDER BY id', t.id),
      divisions: all(`SELECT d.*, (SELECT COUNT(*) FROM registrations WHERE division_id=d.id AND status='approved') approved, (SELECT COUNT(*) FROM registrations WHERE division_id=d.id AND status='pending') pending FROM divisions d WHERE tournament_id=? ORDER BY name`, t.id)
        .map((d) => ({ ...d, format_config: json(d.format_config, {}), belt_levels: json(d.belt_levels) })),
      supported_formats: SUPPORTED_FORMATS,
    });
  }));
  r.put('/tournaments/:id', admin, h((req, res) => {
    const t = mustGet('tournaments', req.params.id);
    const b = validate(req.body, tSpec);
    checkDates(b);
    db.prepare(`UPDATE tournaments SET name=?,name_ar=?,sport=?,country=?,city=?,venue_id=?,starts_on=?,ends_on=?,registration_opens=?,registration_closes=?,eligibility=?,rules=?,is_official=?,host_org_id=?,registration_fee_aed=?,daily_start=?,daily_end=? WHERE id=?`)
      .run(b.name, b.name_ar ?? null, b.sport, b.country || 'AE', b.city ?? null, b.venue_id ?? null, b.starts_on, b.ends_on, b.registration_opens, b.registration_closes, b.eligibility ?? null, b.rules ?? null, b.is_official === false ? 0 : 1, b.host_org_id ?? null, b.registration_fee_aed ?? 0, b.daily_start || t.daily_start, b.daily_end || t.daily_end, t.id);
    if (t.status !== 'draft' && (t.starts_on !== b.starts_on || t.ends_on !== b.ends_on)) {
      notify(db, followersOf(db, [['tournament', t.id]]), { type: 'schedule_change', dedupeKey: `tdates:${t.id}:${b.starts_on}:${b.ends_on}`, title: `Dates changed: ${b.name}`, body: `${b.starts_on} → ${b.ends_on}`, link: `/tournaments/${t.id}` });
    }
    audit(db, req, 'tournament.updated', 'tournament', t.id);
    res.json({ ok: true });
  }));
  r.post('/tournaments/:id/status', admin, h((req, res) => {
    const t = mustGet('tournaments', req.params.id);
    const { status } = validate(req.body, { status: ['enum!', 'draft', 'published', 'registration_open', 'registration_closed', 'in_progress', 'completed', 'cancelled'] });
    if (status !== 'draft' && status !== 'cancelled' && !one('SELECT 1 n FROM divisions WHERE tournament_id=?', t.id)) throw new HttpError(422, 'add_divisions_first');
    db.prepare("UPDATE tournaments SET status=?, published_at=CASE WHEN published_at IS NULL AND ?<>'draft' THEN datetime('now') ELSE published_at END WHERE id=?").run(status, status, t.id);
    audit(db, req, `tournament.${status}`, 'tournament', t.id);
    publish(`tournament:${t.id}`, 'status', { status });
    if (status === 'cancelled') notify(db, followersOf(db, [['tournament', t.id]]), { type: 'schedule_change', dedupeKey: `tcancel:${t.id}`, title: `Cancelled: ${t.name}`, link: `/tournaments/${t.id}` });
    res.json({ ok: true });
  }));

  r.post('/tournaments/:id/areas', admin, h((req, res) => {
    mustGet('tournaments', req.params.id);
    const b = validate(req.body, { name: 'string!', kind: ['enum', 'court', 'mat', 'ring', 'pool', 'pitch', 'track', 'cage'] });
    const a = db.prepare('INSERT INTO competition_areas(tournament_id,name,kind) VALUES (?,?,?)').run(req.params.id, b.name, b.kind || 'court');
    res.status(201).json({ id: Number(a.lastInsertRowid) });
  }));
  r.delete('/areas/:id', admin, h((req, res) => {
    if (one("SELECT 1 n FROM matches WHERE area_id=? AND status IN ('live','paused')", req.params.id)) throw new HttpError(409, 'area_in_use');
    db.prepare('UPDATE matches SET area_id=NULL WHERE area_id=?').run(req.params.id);
    db.prepare('DELETE FROM competition_areas WHERE id=?').run(req.params.id);
    res.json({ ok: true });
  }));

  const dSpec = { name: 'string!', name_ar: 'string', participant_type: ['enum!', 'individual', 'team'], gender: ['enum', 'M', 'F', 'X'], age_min: 'int', age_max: 'int', weight_min: 'number', weight_max: 'number', belt_levels: 'json', max_participants: 'int', format: ['enum!', ...SUPPORTED_FORMATS], format_config: 'json', seeding: ['enum', 'auto', 'random', 'ranking'], separate_same_org: 'bool', match_minutes: 'int', rest_minutes: 'int' };
  r.post('/tournaments/:id/divisions', admin, h((req, res) => {
    const t = mustGet('tournaments', req.params.id);
    const b = validate(req.body, dSpec);
    const sport = T.getSport(db, t.sport);
    if (sport.kind !== 'both' && sport.kind !== b.participant_type) throw new HttpError(422, `sport_is_${sport.kind}`);
    if (sport.config.formats && !sport.config.formats.includes(b.format)) throw new HttpError(422, 'format_not_allowed_for_sport', sport.config.formats);
    const d = db.prepare(`INSERT INTO divisions(tournament_id,name,name_ar,participant_type,gender,age_min,age_max,weight_min,weight_max,belt_levels,max_participants,format,format_config,seeding,separate_same_org,match_minutes,rest_minutes)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(t.id, b.name, b.name_ar ?? null, b.participant_type, b.gender ?? null, b.age_min ?? null, b.age_max ?? null, b.weight_min ?? null, b.weight_max ?? null, b.belt_levels ? JSON.stringify(b.belt_levels) : null, b.max_participants ?? null, b.format, JSON.stringify(b.format_config || {}), b.seeding || 'auto', b.separate_same_org === false ? 0 : 1, b.match_minutes || 10, b.rest_minutes ?? 20);
    audit(db, req, 'division.created', 'division', Number(d.lastInsertRowid));
    res.status(201).json({ id: Number(d.lastInsertRowid) });
  }));
  r.delete('/divisions/:id', admin, h((req, res) => {
    const d = T.getDivision(db, req.params.id);
    if (d.draw_status !== 'none' || one("SELECT 1 n FROM registrations WHERE division_id=? AND status<>'withdrawn'", d.id)) throw new HttpError(409, 'division_in_use');
    db.prepare('DELETE FROM divisions WHERE id=?').run(d.id);
    audit(db, req, 'division.deleted', 'division', d.id);
    res.json({ ok: true });
  }));

  // ── Registrations ──
  r.get('/tournaments/:id/registrations', admin, h((req, res) => res.json(all(`SELECT r.*, d.name division, o.name org, a.athlete_code, a.first_name||' '||a.last_name athlete, a.gender, a.date_of_birth, a.weight_kg, a.belt, tm.name team
      FROM registrations r JOIN divisions d ON d.id=r.division_id JOIN organizations o ON o.id=r.organization_id LEFT JOIN athletes a ON a.id=r.athlete_id LEFT JOIN teams tm ON tm.id=r.team_id
      WHERE d.tournament_id=? ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, d.name, r.id`, req.params.id))));
  r.post('/registrations/decision', admin, h((req, res) => {
    const b = validate(req.body, { ids: 'json!', status: ['enum!', 'approved', 'rejected'], note: 'string' });
    if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 500) throw new HttpError(422, 'ids_required');
    let n = 0;
    tx(db, () => {
      for (const id of b.ids) {
        const reg = one('SELECT r.*, d.draw_status FROM registrations r JOIN divisions d ON d.id=r.division_id WHERE r.id=?', Number(id));
        if (!reg || reg.draw_status !== 'none' || reg.status === 'withdrawn') continue;
        if (b.status === 'approved' && reg.payment_status === 'pending') continue; // paid registration must be settled first
        db.prepare('UPDATE registrations SET status=?, decided_by=?, note=? WHERE id=?').run(b.status, req.user.id, b.note ?? null, reg.id);
        n++;
      }
    });
    audit(db, req, `registration.${b.status}`, 'registration', null, { ids: b.ids, updated: n });
    res.json({ updated: n });
  }));

  // ── Draws & scheduling ──
  r.post('/divisions/:id/draw', admin, h((req, res) => res.json(T.generateDraw(db, Number(req.params.id), { seed: req.body?.seed ? Number(req.body.seed) : undefined, actorId: req.user.id }))));
  r.post('/divisions/:id/draw/swap', admin, h((req, res) => {
    const b = validate(req.body, { reg_a: 'int!', reg_b: 'int!' });
    T.swapInDraw(db, Number(req.params.id), b.reg_a, b.reg_b, req.user.id);
    res.json({ ok: true });
  }));
  r.post('/divisions/:id/draw/:action', admin, h((req, res) => {
    const map = { approve: 'approved', publish: 'published', reopen: 'generated' };
    if (!map[req.params.action]) throw new HttpError(404, 'unknown_action');
    T.setDrawStatus(db, Number(req.params.id), map[req.params.action], req.user.id);
    res.json({ ok: true });
  }));
  r.get('/divisions/:id/entries', admin, h((req, res) => {
    const d = T.getDivision(db, req.params.id);
    res.json(T.divisionEntries(db, d).map((e) => ({ ...e, name: T.participantName(db, e.regId), org: one('SELECT name FROM organizations WHERE id=?', e.orgId)?.name })));
  }));
  r.post('/tournaments/:id/schedule', admin, h((req, res) => res.json(T.scheduleTournament(db, Number(req.params.id), req.user.id))));
  r.get('/tournaments/:id/conflicts', admin, h((req, res) => res.json(T.detectConflicts(db, Number(req.params.id)))));
  r.get('/tournaments/:id/matches', admin, h((req, res) => res.json(all(`SELECT m.id,m.division_id,d.name division,m.stage,m.group_label,m.round,m.position,m.reg_a,m.reg_b,m.status,m.scheduled_at,m.area_id,a.name area,m.referee_user_id,u.display_name referee,m.result_summary
      FROM matches m JOIN divisions d ON d.id=m.division_id LEFT JOIN competition_areas a ON a.id=m.area_id LEFT JOIN users u ON u.id=m.referee_user_id
      WHERE d.tournament_id=? AND m.is_bye=0 ORDER BY m.scheduled_at IS NULL, m.scheduled_at, m.area_id`, req.params.id).map((m) => ({ ...m, a: T.participantName(db, m.reg_a), b: T.participantName(db, m.reg_b) })))));
  r.put('/matches/:id', admin, h((req, res) => {
    const m = mustGet('matches', req.params.id);
    const b = validate(req.body, { scheduled_at: 'string', area_id: 'int', referee_user_id: 'int' });
    if (b.referee_user_id && !one("SELECT 1 n FROM users u JOIN referees r ON r.user_id=u.id WHERE u.id=? AND u.role='referee' AND r.active=1", b.referee_user_id)) throw new HttpError(422, 'not_an_active_referee');
    if (b.scheduled_at && isNaN(Date.parse(b.scheduled_at))) throw new HttpError(422, 'invalid_time');
    db.prepare('UPDATE matches SET scheduled_at=COALESCE(?,scheduled_at), area_id=COALESCE(?,area_id), referee_user_id=COALESCE(?,referee_user_id) WHERE id=?')
      .run(b.scheduled_at ? new Date(b.scheduled_at).toISOString() : null, b.area_id ?? null, b.referee_user_id ?? null, m.id);
    audit(db, req, 'match.updated', 'match', m.id, b);
    if (b.scheduled_at && m.scheduled_at && new Date(b.scheduled_at).toISOString() !== m.scheduled_at) {
      const regs = all('SELECT athlete_id, team_id, organization_id FROM registrations WHERE id IN (?,?)', m.reg_a ?? 0, m.reg_b ?? 0);
      const users = [...followersOf(db, regs.map((x) => (x.athlete_id ? ['athlete', x.athlete_id] : ['team', x.team_id]))),
        ...all(`SELECT id FROM users WHERE role='org_admin' AND organization_id IN (${regs.map(() => '?').join(',') || 'NULL'})`, ...regs.map((x) => x.organization_id)).map((u) => u.id)];
      notify(db, users, { type: 'schedule_change', dedupeKey: `resched:${m.id}:${b.scheduled_at}`, title: 'Match rescheduled', body: new Date(b.scheduled_at).toUTCString(), link: `/match/${m.id}` });
      publish(`match:${m.id}`, 'rescheduled', { scheduled_at: b.scheduled_at });
    }
    res.json({ ok: true });
  }));
  r.post('/tournaments/:id/assign-referees', admin, h((req, res) => {
    // Round-robin referees across areas (one referee per area per session); admins can then fine-tune per match.
    const refs = all("SELECT u.id FROM users u JOIN referees r ON r.user_id=u.id WHERE u.role='referee' AND r.active=1 AND u.status='active' ORDER BY u.id").map((x) => x.id);
    if (!refs.length) throw new HttpError(422, 'no_active_referees');
    const areas = all('SELECT id FROM competition_areas WHERE tournament_id=? ORDER BY id', req.params.id).map((a) => a.id);
    const n = db.prepare(`UPDATE matches SET referee_user_id = ? WHERE id=?`);
    let count = 0;
    for (const m of all("SELECT m.id, m.area_id FROM matches m JOIN divisions d ON d.id=m.division_id WHERE d.tournament_id=? AND m.is_bye=0 AND m.referee_user_id IS NULL AND m.area_id IS NOT NULL", req.params.id)) {
      n.run(refs[areas.indexOf(m.area_id) % refs.length], m.id);
      count++;
    }
    audit(db, req, 'referees.auto_assigned', 'tournament', Number(req.params.id), { count });
    res.json({ assigned: count });
  }));

  // ── Results verification ──
  r.get('/results/pending', admin, h((req, res) => res.json(all(`SELECT m.id, m.result_summary, m.winner_reg, m.reg_a, m.reg_b, d.name division, t.name tournament, u.display_name submitted_by, m.updated_at
      FROM matches m JOIN divisions d ON d.id=m.division_id JOIN tournaments t ON t.id=d.tournament_id LEFT JOIN users u ON u.id=m.submitted_by WHERE m.status='submitted' ORDER BY m.updated_at`)
    .map((m) => ({ ...m, a: T.participantName(db, m.reg_a), b: T.participantName(db, m.reg_b), winner: T.participantName(db, m.winner_reg) })))));
  r.post('/matches/:id/verify', admin, h((req, res) => {
    const b = validate(req.body, { approve: 'bool', note: 'string' });
    res.json(T.verifyResult(db, Number(req.params.id), req.user, { approve: b.approve !== false, note: b.note }));
  }));
  r.get('/matches/:id/events', admin, h((req, res) => res.json(all(`SELECT e.seq,e.type,e.payload,e.source,e.client_ts,e.created_at,u.display_name actor FROM score_events e LEFT JOIN users u ON u.id=e.actor_id WHERE match_id=? ORDER BY seq`, req.params.id).map((e) => ({ ...e, payload: json(e.payload) })))));

  // ── Announcements (official, admin-approved) ──
  r.get('/announcements', editor, (req, res) => res.json(all('SELECT * FROM announcements ORDER BY id DESC')));
  r.post('/announcements', editor, h((req, res) => {
    const b = validate(req.body, { tournament_id: 'int', title_en: 'string!', title_ar: 'string!', body_en: 'text!', body_ar: 'text!' });
    const a = db.prepare('INSERT INTO announcements(tournament_id,title_en,title_ar,body_en,body_ar,created_by) VALUES (?,?,?,?,?,?)').run(b.tournament_id ?? null, b.title_en, b.title_ar, b.body_en, b.body_ar, req.user.id);
    res.status(201).json({ id: Number(a.lastInsertRowid) });
  }));
  r.post('/announcements/:id/publish', admin, h((req, res) => {
    const a = mustGet('announcements', req.params.id);
    db.prepare("UPDATE announcements SET status='published', published_by=?, published_at=datetime('now') WHERE id=?").run(req.user.id, a.id);
    audit(db, req, 'announcement.published', 'announcement', a.id);
    if (a.tournament_id) {
      notify(db, followersOf(db, [['tournament', a.tournament_id]]), { type: 'major_news', dedupeKey: `ann:${a.id}`, title: a.title_en, link: `/tournaments/${a.tournament_id}` });
      publish(`tournament:${a.tournament_id}`, 'announcement', { id: a.id });
    }
    res.json({ ok: true });
  }));

  // ── News & AI newsroom ──
  r.get('/news/sources', editor, (req, res) => res.json(all('SELECT * FROM news_sources ORDER BY name').map((s) => ({ ...s, sports: json(s.sports, []) }))));
  r.post('/news/sources', admin, h((req, res) => {
    const b = validate(req.body, { name: 'string!', url: 'url!', trust_level: ['enum!', 'official', 'reliable', 'aggregator', 'rumor'], sports: 'json', license_note: 'string!' });
    const s = db.prepare('INSERT INTO news_sources(name,url,trust_level,sports,license_note) VALUES (?,?,?,?,?)').run(b.name, b.url, b.trust_level, JSON.stringify(b.sports || []), b.license_note);
    audit(db, req, 'news.source_added', 'news_source', Number(s.lastInsertRowid), { trust: b.trust_level });
    res.status(201).json({ id: Number(s.lastInsertRowid) });
  }));
  r.put('/news/sources/:id', admin, h((req, res) => {
    const b = validate(req.body, { trust_level: ['enum', 'official', 'reliable', 'aggregator', 'rumor'], active: 'bool', license_note: 'string' });
    db.prepare('UPDATE news_sources SET trust_level=COALESCE(?,trust_level), active=COALESCE(?,active), license_note=COALESCE(?,license_note) WHERE id=?').run(b.trust_level ?? null, b.active == null ? null : b.active ? 1 : 0, b.license_note ?? null, req.params.id);
    audit(db, req, 'news.source_updated', 'news_source', Number(req.params.id), b);
    res.json({ ok: true });
  }));
  r.get('/news/items', editor, (req, res) => res.json(all('SELECT i.*, s.name source, s.trust_level FROM news_items i JOIN news_sources s ON s.id=i.source_id ORDER BY i.id DESC LIMIT 200')));
  r.post('/news/run', admin, h(async (req, res) => {
    const polled = await pollSources(db);
    const processed = await processClusters(db);
    audit(db, req, 'news.pipeline_run', null, null, { polled, processed });
    res.json({ polled, processed });
  }));
  r.get('/news/articles', editor, h((req, res) => res.json(all(`SELECT id,slug,category,sport,title_en,title_ar,verification,status,origin,published_at,updated_at,corrected_at FROM articles
      ${req.query.status ? 'WHERE status=?' : ''} ORDER BY CASE status WHEN 'review' THEN 0 ELSE 1 END, id DESC LIMIT 300`, ...(req.query.status ? [req.query.status] : [])))));
  r.get('/news/articles/:id', editor, h((req, res) => {
    const a = mustGet('articles', req.params.id);
    res.json({ ...a, tags: json(a.tags, []), sources: all('SELECT * FROM article_sources WHERE article_id=?', a.id), log: all('SELECT l.*, u.display_name actor FROM editorial_log l LEFT JOIN users u ON u.id=l.actor_id WHERE article_id=? ORDER BY id', a.id) });
  }));
  const artSpec = { category: ['enum!', 'breaking', 'transfer_official', 'transfer_rumor', 'injury', 'preview', 'report', 'tournament', 'interview', 'results', 'bifa_official', 'general'], sport: 'string', title_en: 'string!', title_ar: 'string!', summary_en: 'text!', summary_ar: 'text!', body_en: 'text', body_ar: 'text', image_path: 'string', image_credit: 'string', video_url: 'url', verification: ['enum', 'official', 'confirmed', 'unverified', 'rumor'], tags: 'json', sources: 'json' };
  r.post('/news/articles', editor, h((req, res) => {
    const b = validate(req.body, artSpec);
    if (b.image_path && !b.image_credit) throw new HttpError(422, 'image_credit_required');
    const a = db.prepare(`INSERT INTO articles(slug,category,sport,title_en,title_ar,summary_en,summary_ar,body_en,body_ar,image_path,image_credit,video_url,verification,status,origin,tags,created_by)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'draft','editorial',?,?)`)
      .run(`${slugify(b.title_en)}-${crypto.randomBytes(3).toString('hex')}`, b.category, b.sport ?? null, b.title_en, b.title_ar, b.summary_en, b.summary_ar, b.body_en ?? null, b.body_ar ?? null, b.image_path ?? null, b.image_credit ?? null, b.video_url ?? null, b.verification || (b.category === 'bifa_official' ? 'official' : 'unverified'), JSON.stringify(b.tags || []), req.user.id);
    const id = Number(a.lastInsertRowid);
    for (const s of Array.isArray(b.sources) ? b.sources.slice(0, 10) : []) if (s?.url && s?.name) db.prepare('INSERT INTO article_sources(article_id,source_name,url,is_primary) VALUES (?,?,?,?)').run(id, String(s.name).slice(0, 120), String(s.url).slice(0, 1000), s.primary ? 1 : 0);
    db.prepare('INSERT INTO editorial_log(article_id,actor_id,action) VALUES (?,?,?)').run(id, req.user.id, 'drafted');
    res.status(201).json({ id });
  }));
  r.put('/news/articles/:id', editor, h((req, res) => {
    const a = mustGet('articles', req.params.id);
    const b = validate(req.body, artSpec);
    db.prepare(`UPDATE articles SET category=?,sport=?,title_en=?,title_ar=?,summary_en=?,summary_ar=?,body_en=?,body_ar=?,image_path=?,image_credit=?,video_url=?,verification=COALESCE(?,verification),tags=?,updated_at=datetime('now') WHERE id=?`)
      .run(b.category, b.sport ?? null, b.title_en, b.title_ar, b.summary_en, b.summary_ar, b.body_en ?? null, b.body_ar ?? null, b.image_path ?? null, b.image_credit ?? null, b.video_url ?? null, b.verification ?? null, JSON.stringify(b.tags || []), a.id);
    db.prepare('INSERT INTO editorial_log(article_id,actor_id,action,details) VALUES (?,?,?,?)').run(a.id, req.user.id, 'edited', JSON.stringify({ fields: Object.keys(b) }));
    res.json({ ok: true });
  }));
  r.post('/news/articles/:id/:action', editor, h((req, res) => {
    const a = mustGet('articles', req.params.id);
    const action = req.params.action;
    const isAdminUser = ['super_admin', 'admin'].includes(req.user.role);
    if (action === 'publish') {
      // Official BIFA+/tournament announcements and unverified/rumour items need an administrator.
      if ((['bifa_official', 'tournament'].includes(a.category) || ['unverified', 'rumor'].includes(a.verification)) && !isAdminUser) throw new HttpError(403, 'administrator_approval_required');
      if (a.category === 'transfer_official' && !['official', 'confirmed'].includes(a.verification)) throw new HttpError(422, 'unverified_transfer_cannot_be_official');
      db.prepare("UPDATE articles SET status='published', published_by=?, published_at=COALESCE(published_at, datetime('now')) WHERE id=?").run(req.user.id, a.id);
      announceArticle(db, a.id);
    } else if (action === 'suspend') db.prepare("UPDATE articles SET status='suspended' WHERE id=?").run(a.id);
    else if (action === 'remove') { if (!isAdminUser) throw new HttpError(403, 'forbidden'); db.prepare("UPDATE articles SET status='removed' WHERE id=?").run(a.id); }
    else if (action === 'reject') db.prepare("UPDATE articles SET status='removed' WHERE id=? AND status='review'").run(a.id);
    else if (action === 'correct') {
      const b = validate(req.body, { note_en: 'string!', note_ar: 'string!', verification: ['enum', 'official', 'confirmed', 'unverified', 'rumor'] });
      db.prepare("UPDATE articles SET correction_note_en=?, correction_note_ar=?, corrected_at=datetime('now'), verification=COALESCE(?,verification), category=CASE WHEN ? IN ('unverified','rumor') AND category='transfer_official' THEN 'transfer_rumor' ELSE category END, updated_at=datetime('now') WHERE id=?")
        .run(b.note_en, b.note_ar, b.verification ?? null, b.verification ?? '', a.id);
    } else throw new HttpError(404, 'unknown_action');
    db.prepare('INSERT INTO editorial_log(article_id,actor_id,action,details) VALUES (?,?,?,?)').run(a.id, req.user.id, action === 'publish' ? 'approved' : action === 'correct' ? 'corrected' : action, req.body ? JSON.stringify(req.body).slice(0, 2000) : null);
    publish('news', 'article_changed', { id: a.id, action });
    res.json({ ok: true });
  }));
  r.get('/news/log', editor, (req, res) => res.json(all('SELECT l.*, u.display_name actor, a.title_en FROM editorial_log l LEFT JOIN users u ON u.id=l.actor_id LEFT JOIN articles a ON a.id=l.article_id ORDER BY l.id DESC LIMIT 300')));

  // ── Streaming ──
  r.get('/streams', admin, (req, res) => res.json(all(`SELECT s.*, t.name tournament, a.name area, p.price_aed_fils FROM streams s LEFT JOIN tournaments t ON t.id=s.tournament_id LEFT JOIN competition_areas a ON a.id=s.area_id LEFT JOIN products p ON p.id=s.product_id ORDER BY s.id DESC`)));
  r.post('/streams', admin, h(async (req, res) => {
    const b = validate(req.body, { title: 'string!', title_ar: 'string', kind: ['enum!', 'live', 'replay', 'highlight', 'interview', 'ceremony'], tournament_id: 'int', area_id: 'int', match_id: 'int', provider: ['enum', 'manual', 'mux'], ingest_url: 'url', stream_key: 'string', playback_url: 'url', scheduled_at: 'string', access: ['enum', 'free', 'paid'], product_id: 'int', sport: 'string' });
    const provider = STREAM_PROVIDERS[b.provider || 'manual'];
    if (!provider.configured()) throw new HttpError(503, `${provider.id}_not_configured`);
    if (b.access === 'paid' && !b.product_id && !b.tournament_id) throw new HttpError(422, 'paid_stream_needs_product_or_tournament_pass');
    const live = b.kind === 'live' && provider.id !== 'manual' ? await provider.createLiveInput({ paid: b.access === 'paid' }) : {};
    const s = db.prepare(`INSERT INTO streams(tournament_id,area_id,match_id,title,title_ar,kind,provider,provider_ref,ingest_url,stream_key,playback_url,scheduled_at,status,access,product_id,sport,created_by)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(b.tournament_id ?? null, b.area_id ?? null, b.match_id ?? null, b.title, b.title_ar ?? null, b.kind, provider.id, live.provider_ref ?? null, live.ingest_url ?? b.ingest_url ?? null, live.stream_key ?? b.stream_key ?? null, live.playback_url ?? b.playback_url ?? null, b.scheduled_at ?? null, b.kind === 'live' ? 'scheduled' : 'vod', b.access || 'free', b.product_id ?? null, b.sport ?? null, req.user.id);
    const id = Number(s.lastInsertRowid);
    audit(db, req, 'stream.created', 'stream', id, { provider: provider.id, access: b.access });
    if (b.kind === 'live' && b.scheduled_at && b.tournament_id) notify(db, followersOf(db, [['tournament', b.tournament_id]]), { type: 'broadcast_upcoming', dedupeKey: `stream:${id}`, title: `Upcoming broadcast: ${b.title}`, body: b.scheduled_at, link: `/live/${id}` });
    res.status(201).json({ id });
  }));
  r.put('/streams/:id', admin, h((req, res) => {
    const s = mustGet('streams', req.params.id);
    const b = validate(req.body, { status: ['enum', 'scheduled', 'live', 'ended', 'vod', 'cancelled'], playback_url: 'url', access: ['enum', 'free', 'paid'], product_id: 'int', match_id: 'int', area_id: 'int', scheduled_at: 'string', title: 'string' });
    db.prepare('UPDATE streams SET status=COALESCE(?,status), playback_url=COALESCE(?,playback_url), access=COALESCE(?,access), product_id=COALESCE(?,product_id), match_id=COALESCE(?,match_id), area_id=COALESCE(?,area_id), scheduled_at=COALESCE(?,scheduled_at), title=COALESCE(?,title) WHERE id=?')
      .run(b.status ?? null, b.playback_url ?? null, b.access ?? null, b.product_id ?? null, b.match_id ?? null, b.area_id ?? null, b.scheduled_at ?? null, b.title ?? null, s.id);
    audit(db, req, 'stream.updated', 'stream', s.id, b);
    publish(`stream:${s.id}`, 'status', { status: b.status ?? s.status });
    publish('live', 'stream_update', { id: s.id, status: b.status ?? s.status });
    res.json({ ok: true });
  }));

  // ── Commerce: products, promo codes, orders, refunds, revenue (admin-exclusive) ──
  r.get('/products', admin, (req, res) => res.json(all('SELECT p.*, t.name tournament FROM products p LEFT JOIN tournaments t ON t.id=p.tournament_id ORDER BY p.id DESC').map((p) => ({ ...p, store_product_ids: json(p.store_product_ids, {}) }))));
  r.post('/products', admin, h((req, res) => {
    const b = validate(req.body, { kind: ['enum!', 'event_pass', 'tournament_pass', 'registration_fee'], name: 'string!', name_ar: 'string', tournament_id: 'int', stream_id: 'int', price_aed: 'number!', store_product_ids: 'json' });
    if (b.price_aed < 0 || b.price_aed > 100000) throw new HttpError(422, 'invalid_price');
    if (b.kind === 'tournament_pass' && !b.tournament_id) throw new HttpError(422, 'tournament_required');
    if (b.kind === 'event_pass' && !b.stream_id) throw new HttpError(422, 'stream_required');
    const p = db.prepare('INSERT INTO products(kind,name,name_ar,tournament_id,stream_id,price_aed_fils,store_product_ids,created_by) VALUES (?,?,?,?,?,?,?,?)')
      .run(b.kind, b.name, b.name_ar ?? null, b.tournament_id ?? null, b.stream_id ?? null, Math.round(b.price_aed * 100), JSON.stringify(b.store_product_ids || {}), req.user.id);
    audit(db, req, 'product.created', 'product', Number(p.lastInsertRowid), { price_aed: b.price_aed });
    res.status(201).json({ id: Number(p.lastInsertRowid) });
  }));
  r.put('/products/:id', admin, h((req, res) => {
    const b = validate(req.body, { price_aed: 'number', active: 'bool', name: 'string' });
    db.prepare('UPDATE products SET price_aed_fils=COALESCE(?,price_aed_fils), active=COALESCE(?,active), name=COALESCE(?,name) WHERE id=?')
      .run(b.price_aed != null ? Math.round(b.price_aed * 100) : null, b.active == null ? null : b.active ? 1 : 0, b.name ?? null, req.params.id);
    audit(db, req, 'product.updated', 'product', Number(req.params.id), b);
    res.json({ ok: true });
  }));
  r.get('/promo-codes', admin, (req, res) => res.json(all('SELECT * FROM promo_codes ORDER BY id DESC')));
  r.post('/promo-codes', admin, h((req, res) => {
    const b = validate(req.body, { code: 'string!', percent_off: 'int', amount_off_aed: 'number', product_id: 'int', max_redemptions: 'int', expires_at: 'date' });
    if (!b.percent_off === !b.amount_off_aed) throw new HttpError(422, 'percent_or_amount_required');
    if (b.percent_off && (b.percent_off < 1 || b.percent_off > 100)) throw new HttpError(422, 'invalid_percent');
    db.prepare('INSERT INTO promo_codes(code,percent_off,amount_off_fils,product_id,max_redemptions,expires_at) VALUES (?,?,?,?,?,?)')
      .run(b.code.toUpperCase(), b.percent_off ?? null, b.amount_off_aed ? Math.round(b.amount_off_aed * 100) : null, b.product_id ?? null, b.max_redemptions ?? null, b.expires_at ?? null);
    audit(db, req, 'promo.created', 'promo_code', null, { code: b.code });
    res.status(201).json({ ok: true });
  }));
  r.post('/promo-codes/:id/deactivate', admin, h((req, res) => { db.prepare('UPDATE promo_codes SET active=0 WHERE id=?').run(req.params.id); res.json({ ok: true }); }));
  r.get('/orders', admin, h((req, res) => {
    const { limit, offset } = paginate(req);
    res.json(all(`SELECT o.*, u.email, p.name product FROM orders o JOIN users u ON u.id=o.user_id JOIN products p ON p.id=o.product_id ${req.query.status ? 'WHERE o.status=?' : ''} ORDER BY o.id DESC LIMIT ? OFFSET ?`, ...(req.query.status ? [req.query.status] : []), limit, offset));
  }));
  r.get('/refunds', admin, (req, res) => res.json(all('SELECT r.*, o.user_id, o.provider_ref, o.channel, u.email FROM refunds r JOIN orders o ON o.id=r.order_id JOIN users u ON u.id=o.user_id ORDER BY r.id DESC')));
  r.post('/refunds/:id', admin, h(async (req, res) => {
    const rf = mustGet('refunds', req.params.id);
    if (rf.status !== 'requested') throw new HttpError(409, 'already_decided');
    const { decision } = validate(req.body, { decision: ['enum!', 'approved', 'rejected'] });
    const o = mustGet('orders', rf.order_id);
    if (decision === 'approved' && o.channel === 'web' && o.amount_fils > 0) await providerRefund(o.provider_ref, rf.amount_fils);
    if (decision === 'approved' && ['apple_iap', 'google_play'].includes(o.channel)) throw new HttpError(422, 'store_refunds_are_handled_by_apple_or_google');
    tx(db, () => {
      db.prepare('UPDATE refunds SET status=?, decided_by=? WHERE id=?').run(decision === 'approved' ? 'processed' : 'rejected', req.user.id, rf.id);
      db.prepare('UPDATE orders SET status=? WHERE id=?').run(decision === 'approved' ? 'refunded' : 'paid', o.id);
      if (decision === 'approved') db.prepare('UPDATE entitlements SET revoked=1 WHERE order_id=?').run(o.id);
    });
    audit(db, req, `refund.${decision}`, 'order', o.id, { amount: rf.amount_fils });
    res.json({ ok: true });
  }));
  r.get('/revenue', admin, h((req, res) => {
    const from = req.query.from || '2000-01-01', to = req.query.to || '2999-12-31';
    res.json({
      currency: 'AED',
      totals: one(`SELECT COALESCE(SUM(CASE WHEN status='paid' THEN amount_fils END),0) gross_fils, COALESCE(SUM(CASE WHEN status='refunded' THEN amount_fils END),0) refunded_fils, COUNT(CASE WHEN status='paid' THEN 1 END) paid_orders FROM orders WHERE created_at BETWEEN ? AND ?`, from, to),
      by_product: all(`SELECT p.name, p.kind, COUNT(*) orders, SUM(o.amount_fils) fils FROM orders o JOIN products p ON p.id=o.product_id WHERE o.status='paid' AND o.created_at BETWEEN ? AND ? GROUP BY p.id ORDER BY fils DESC`, from, to),
      by_channel: all(`SELECT channel, COUNT(*) orders, SUM(amount_fils) fils FROM orders WHERE status='paid' AND created_at BETWEEN ? AND ? GROUP BY channel`, from, to),
      by_day: all(`SELECT substr(paid_at,1,10) day, SUM(amount_fils) fils FROM orders WHERE status='paid' AND created_at BETWEEN ? AND ? GROUP BY day ORDER BY day`, from, to),
    });
  }));

  // ── Notifications broadcast (admin) ──
  r.post('/notifications/broadcast', admin, h((req, res) => {
    const b = validate(req.body, { type: ['enum!', 'major_news', 'schedule_change', 'broadcast_upcoming', 'system'], title: 'string!', body: 'string', link: 'string', sport: 'string', tournament_id: 'int' });
    const pairs = [];
    if (b.sport) pairs.push(['sport', b.sport]);
    if (b.tournament_id) pairs.push(['tournament', b.tournament_id]);
    const users = pairs.length ? followersOf(db, pairs) : all("SELECT id FROM users WHERE status='active'").map((u) => u.id);
    const n = notify(db, users, { type: b.type, dedupeKey: `bc:${crypto.randomBytes(6).toString('hex')}`, title: b.title, body: b.body ?? null, link: b.link ?? null });
    audit(db, req, 'notification.broadcast', null, null, { ...b, delivered: n });
    res.json({ delivered: n, audience: users.length });
  }));

  // ── Partners ──
  r.get('/partners', admin, (req, res) => res.json(all('SELECT * FROM partners ORDER BY name').map((p) => ({ ...p, permissions: json(p.permissions, []) }))));
  r.post('/partners', admin, h((req, res) => {
    const b = validate(req.body, { name: 'string!', kind: ['enum!', 'federation', 'media', 'data', 'sponsor', 'technology'], permissions: 'json', contact_email: 'email' });
    // Partners can never be granted platform-owner powers.
    const allowed = ['read_results', 'read_rankings', 'submit_federation_results', 'embed_streams', 'publish_news_drafts'];
    const perms = (Array.isArray(b.permissions) ? b.permissions : []).filter((p) => allowed.includes(p));
    const p = db.prepare('INSERT INTO partners(name,kind,permissions,contact_email) VALUES (?,?,?,?)').run(b.name, b.kind, JSON.stringify(perms), b.contact_email ?? null);
    audit(db, req, 'partner.created', 'partner', Number(p.lastInsertRowid), { perms });
    res.status(201).json({ id: Number(p.lastInsertRowid), permissions: perms });
  }));
  r.put('/partners/:id', admin, h((req, res) => {
    const b = validate(req.body, { permissions: 'json', active: 'bool' });
    const allowed = ['read_results', 'read_rankings', 'submit_federation_results', 'embed_streams', 'publish_news_drafts'];
    db.prepare('UPDATE partners SET permissions=COALESCE(?,permissions), active=COALESCE(?,active) WHERE id=?')
      .run(b.permissions ? JSON.stringify(b.permissions.filter((p) => allowed.includes(p))) : null, b.active == null ? null : b.active ? 1 : 0, req.params.id);
    audit(db, req, 'partner.updated', 'partner', Number(req.params.id), b);
    res.json({ ok: true });
  }));

  // ── Integrations: licensed sports data (football-data.org) ──
  r.get('/integrations/football-data', admin, (req, res) => res.json({ configured: footballData.configured(), source: footballKeySource() }));
  r.put('/integrations/football-data', admin, h(async (req, res) => {
    const { api_key } = validate(req.body, { api_key: 'string' });
    if (!api_key) {
      db.prepare("DELETE FROM settings WHERE key='secret.football_data_key'").run();
      setFootballDataKey(null);
      audit(db, req, 'integration.football_data_removed');
      return res.json({ configured: footballData.configured() });
    }
    if (!/^[A-Za-z0-9]{16,64}$/.test(api_key)) throw new HttpError(422, 'key_format_looks_wrong');
    let test;
    try { test = await footballData.test(api_key); } catch (e) { throw new HttpError(422, 'football_data_rejected_key', e.message); }
    setSetting(db, 'secret.football_data_key', api_key, req.user.id);
    setFootballDataKey(api_key);
    audit(db, req, 'integration.football_data_connected', null, null, { competitions: test.competitions }); // never log the key
    res.json({ configured: true, test });
  }));
  r.post('/integrations/football-data/test', admin, h(async (req, res) => {
    if (!footballData.configured()) throw new HttpError(422, 'not_configured');
    try { res.json(await footballData.test()); } catch (e) { throw new HttpError(502, 'football_data_error', e.message); }
  }));

  // ── Integrations: Claude API (AI newsroom + BIFA+ assistant) ──
  // Checking a key only reads the model's details (no tokens used, nothing billed).
  const testAnthropic = async (opts) => {
    const model = getSetting(db, 'assistant.model') || 'claude-opus-5-6';
    const m = await new Anthropic({ ...opts, maxRetries: 0, timeout: 20000 }).models.retrieve(model);
    return { model: m.id, name: m.display_name };
  };
  const anthropicError = (e) => (e instanceof Anthropic.AuthenticationError ? 'The key was not accepted. Check that you copied it fully.'
    : e instanceof Anthropic.PermissionDeniedError ? 'This key is not allowed to use the model.'
    : e instanceof Anthropic.NotFoundError ? 'The selected model is not available for this key.'
    : e instanceof Anthropic.APIConnectionError ? 'Could not reach the Claude API from this server.' : 'The Claude API returned an error.');
  r.get('/integrations/anthropic', admin, (req, res) => res.json({
    configured: aiConfigured(), source: anthropicKeySource(),
    assistant_enabled: !!getSetting(db, 'assistant.enabled'), model: getSetting(db, 'assistant.model'),
  }));
  r.put('/integrations/anthropic', admin, h(async (req, res) => {
    const api_key = String(req.body?.api_key || '').trim();
    if (!api_key) {
      db.prepare("DELETE FROM settings WHERE key='secret.anthropic_key'").run();
      setAnthropicKey(null);
      audit(db, req, 'integration.anthropic_removed');
      return res.json({ configured: aiConfigured(), source: anthropicKeySource() });
    }
    if (anthropicKeySource() === 'environment') throw new HttpError(409, 'key_set_in_server_environment');
    if (!looksLikeAnthropicKey(api_key)) throw new HttpError(422, 'key_format_looks_wrong', 'A Claude API key starts with sk-ant-');
    let test;
    try { test = await testAnthropic({ apiKey: api_key }); } catch (e) { throw new HttpError(422, 'anthropic_rejected_key', anthropicError(e)); }
    setSetting(db, 'secret.anthropic_key', api_key, req.user.id);
    setAnthropicKey(api_key);
    audit(db, req, 'integration.anthropic_connected', null, null, { model: test.model }); // never log the key
    res.json({ configured: true, source: 'admin', test });
  }));
  r.post('/integrations/anthropic/test', admin, h(async (req, res) => {
    if (!aiConfigured()) throw new HttpError(422, 'not_configured');
    try { res.json(await testAnthropic(anthropicClientOptions())); } catch (e) { throw new HttpError(502, 'anthropic_error', anthropicError(e)); }
  }));

  // ── Settings & branding ──
  r.get('/settings', admin, (req, res) => res.json({ settings: allSettings(db), integrations: integrationStatus() }));
  r.put('/settings', admin, h((req, res) => {
    const changes = {};
    for (const [k, v] of Object.entries(req.body || {})) {
      if (!(k in DEFAULT_SETTINGS)) continue;
      if (k.startsWith('security.') && req.user.role !== 'super_admin') throw new HttpError(403, 'owner_only');
      if (k === 'brand.theme') {
        const hex = /^#[0-9a-fA-F]{6}$/;
        for (const c of ['primary', 'secondary', 'accent']) if (v?.[c] != null && !hex.test(v[c])) throw new HttpError(422, 'theme_colors_must_be_hex');
        v.configured = !!v.primary;
      }
      setSetting(db, k, v, req.user.id);
      changes[k] = v;
    }
    audit(db, req, 'settings.updated', null, null, changes);
    res.json({ ok: true, changes });
  }));
  r.get('/brand-assets', admin, (req, res) => res.json(all('SELECT id,kind,mime,approved,created_at FROM brand_assets ORDER BY id DESC')));
  r.post('/brand-assets', admin, brandUpload.single('file'), h((req, res) => {
    if (!req.file) throw new HttpError(422, 'png_svg_webp_jpeg_required');
    const { kind } = validate(req.body, { kind: ['enum!', 'logo', 'logo_dark', 'icon', 'other'] });
    const a = db.prepare('INSERT INTO brand_assets(kind,file_path,mime,uploaded_by) VALUES (?,?,?,?)').run(kind, req.file.path, req.file.mimetype, req.user.id);
    audit(db, req, 'brand.asset_uploaded', 'brand_asset', Number(a.lastInsertRowid), { kind });
    res.status(201).json({ id: Number(a.lastInsertRowid) });
  }));
  r.get('/brand-assets/:id/preview', admin, h((req, res) => { const a = mustGet('brand_assets', req.params.id); res.type(a.mime).sendFile(a.file_path); }));
  r.post('/brand-assets/:id/approve', admin, h((req, res) => {
    const a = mustGet('brand_assets', req.params.id);
    db.prepare('UPDATE brand_assets SET approved=0 WHERE kind=?').run(a.kind);
    db.prepare('UPDATE brand_assets SET approved=1 WHERE id=?').run(a.id);
    audit(db, req, 'brand.asset_approved', 'brand_asset', a.id);
    res.json({ ok: true });
  }));

  // ── Audit trail ──
  r.get('/audit', admin, h((req, res) => {
    const { limit, offset } = paginate(req, 100);
    const where = [];
    const args = [];
    if (req.query.action) { where.push('l.action LIKE ?'); args.push(`${req.query.action}%`); }
    if (req.query.entity_type) { where.push('l.entity_type=?'); args.push(req.query.entity_type); }
    if (req.query.entity_id) { where.push('l.entity_id=?'); args.push(Number(req.query.entity_id)); }
    if (req.query.actor) { where.push('u.email LIKE ?'); args.push(`%${req.query.actor}%`); }
    res.json(all(`SELECT l.*, u.email actor FROM audit_log l LEFT JOIN users u ON u.id=l.actor_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY l.id DESC LIMIT ? OFFSET ?`, ...args, limit, offset));
  }));

  return r;
}
