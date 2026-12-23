// BIFA+ alliance: member nations, venue registry, world calendar, programmes, join roles, partnerships, donations.
import { Router } from 'express';
import { h, validate, HttpError, audit, rateLimit, paginate } from '../http.js';
import { requireRole } from '../auth.js';
import { json } from '../db.js';
import { getSetting } from '../services/settings.js';
import { PROGRAMS, ROLES, PARTNER_TIERS, CAUSES, DONATION_AMOUNTS_AED, REGIONS, ABOUT, COUNTRY_PROFILES, AFFILIATIONS, MFII, BRICS_SPORT } from '../services/allianceData.js';
import { notify } from '../services/notifications.js';
import { STATUS, LEADERSHIP, NETWORK_STATUS, ENGAGEMENT, INTENDED_NOTE, EVENTS, eventCountries, CAMPAIGN, IABRICS_LEADERS, CONTACT, PEOPLE } from '../services/bifaContent.js';
import { HOME, SOURCES, SOURCE_CLASSES, SOURCE_NOTES, POLICY, POLICY_WORDING, MILESTONES, SECTOR_NEWS, FOUNDER, PORTFOLIO, PORTFOLIO_NOTE, COOPERATION, GLOBAL_NEED, IDENTITY } from '../services/masterContent.js';
import { createDonationCheckout, paymentsConfigured } from '../integrations/payments.js';

/** Everything the public BIFA+ pages show (also the AI assistant's knowledge). */
export function alliancePayload(db) {
    const nations = db.prepare(`SELECT n.*, (SELECT COUNT(*) FROM venues v WHERE v.country=n.code) venues,
        (SELECT COALESCE(SUM(capacity),0) FROM venues v WHERE v.country=n.code) seats FROM nations n WHERE member=1 ORDER BY sort`).all();
    return {
      nations, regions: REGIONS, about: ABOUT, profiles: COUNTRY_PROFILES, affiliations: AFFILIATIONS, mfii: MFII, brics_sport: BRICS_SPORT,
      status_labels: STATUS, leadership: LEADERSHIP, network_status: NETWORK_STATUS, engagement: ENGAGEMENT, intended_note: INTENDED_NOTE,
      events: EVENTS.map((e) => ({ ...e, all_countries: eventCountries(e) })), campaign: CAMPAIGN, iabrics_leaders: IABRICS_LEADERS, contact: CONTACT, people: PEOPLE,
      master: { home: HOME, sources: SOURCES, source_classes: SOURCE_CLASSES, source_notes: SOURCE_NOTES, policy: POLICY, policy_wording: POLICY_WORDING, milestones: MILESTONES, sector_news: SECTOR_NEWS, founder: FOUNDER, portfolio: PORTFOLIO, portfolio_note: PORTFOLIO_NOTE, cooperation: COOPERATION, global_need: GLOBAL_NEED, identity: IDENTITY },
      calendar: db.prepare('SELECT * FROM calendar_events ORDER BY sort').all(),
      programs: PROGRAMS, roles: ROLES, partner_tiers: PARTNER_TIERS, causes: CAUSES, amounts_aed: DONATION_AMOUNTS_AED,
      venues: db.prepare('SELECT COUNT(*) n FROM venues').get().n,
      donations_available: !!getSetting(db, 'donations.page_enabled') && !!getSetting(db, 'payments.enabled') && paymentsConfigured(),
      donations_page: !!getSetting(db, 'donations.page_enabled'),
    };
}

export default function allianceRoutes(db) {
  const r = Router();
  const formLimiter = rateLimit({ windowMs: 60 * 60e3, max: 20 });
  const admin = requireRole('admin');

  r.get('/public/alliance', h((req, res) => res.json(alliancePayload(db))));

  r.get('/public/venues', h((req, res) => {
    const where = [];
    const args = [];
    if (req.query.country) { where.push('v.country=?'); args.push(String(req.query.country).toUpperCase()); }
    if (req.query.sport) { where.push('v.sports LIKE ?'); args.push(`%"${req.query.sport}"%`); }
    if (req.query.q) { where.push('(v.name LIKE ? OR v.city LIKE ?)'); args.push(`%${req.query.q}%`, `%${req.query.q}%`); }
    res.json(db.prepare(`SELECT v.id,v.name,v.name_ar,v.city,v.country,v.capacity,v.kind,v.sports,n.name_en country_en,n.name_ar country_ar,n.flag,n.color,
        (SELECT COUNT(*) FROM tournaments t WHERE t.venue_id=v.id AND t.status NOT IN ('draft','cancelled')) tournaments
      FROM venues v LEFT JOIN nations n ON n.code=v.country ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY n.sort, v.capacity DESC`).all(...args).map((v) => ({ ...v, sports: json(v.sports, []) })));
  }));

  // Applications (programmes, roles, partnership enquiries) are stored for admin review – never auto-accepted.
  r.post('/public/applications', formLimiter, h((req, res) => {
    const b = validate(req.body, { kind: ['enum!', 'program', 'role', 'partner'], ref: 'string!', full_name: 'string!', email: 'email!', phone: 'string', organisation: 'string', country: 'string', city: 'string', applicant_type: 'string', message: 'string' });
    const valid = { program: PROGRAMS, role: ROLES, partner: PARTNER_TIERS }[b.kind].some((x) => x.code === b.ref);
    if (!valid) throw new HttpError(422, 'unknown_option');
    if (b.country && !db.prepare('SELECT 1 FROM nations WHERE code=?').get(b.country)) throw new HttpError(422, 'unknown_country');
    if (b.kind === 'partner' && !b.organisation) throw new HttpError(422, 'organisation_required');
    if (db.prepare("SELECT 1 FROM applications WHERE email=? AND kind=? AND ref=? AND status IN ('new','reviewing')").get(b.email, b.kind, b.ref)) throw new HttpError(409, 'already_applied');
    const a = db.prepare('INSERT INTO applications(kind,ref,full_name,email,phone,organisation,country,city,applicant_type,message,user_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(b.kind, b.ref, b.full_name.slice(0, 120), b.email, b.phone?.slice(0, 40) ?? null, b.organisation?.slice(0, 160) ?? null, b.country ?? null, b.city?.slice(0, 80) ?? null, b.applicant_type?.slice(0, 40) ?? null, b.message?.slice(0, 2000) ?? null, req.user?.id ?? null);
    const admins = db.prepare("SELECT id FROM users WHERE role IN ('super_admin','admin') AND status='active'").all().map((u) => u.id);
    notify(db, admins, { type: 'system', dedupeKey: `application:${a.lastInsertRowid}`, title: `New ${b.kind} application: ${b.ref.replace(/_/g, ' ')} – ${b.full_name}`, link: '/admin/applications' });
    res.status(201).json({ id: Number(a.lastInsertRowid), status: 'new' });
  }));

  r.get('/me/applications', h((req, res) => {
    if (!req.user) throw new HttpError(401, 'auth_required');
    res.json(db.prepare('SELECT id,kind,ref,status,created_at FROM applications WHERE user_id=? ORDER BY id DESC').all(req.user.id));
  }));

  r.post('/public/donations', formLimiter, h(async (req, res) => {
    const b = validate(req.body, { cause: 'string!', amount_aed: 'number!', frequency: ['enum', 'one_off', 'monthly'], name: 'string', email: 'email' });
    const cause = CAUSES.find((c) => c.code === b.cause);
    if (!cause) throw new HttpError(422, 'unknown_cause');
    if (!(b.amount_aed >= 10 && b.amount_aed <= 100000)) throw new HttpError(422, 'amount_between_10_and_100000_aed');
    if (!getSetting(db, 'donations.page_enabled')) throw new HttpError(404, 'donations_disabled');
    if (!getSetting(db, 'payments.enabled') || !paymentsConfigured()) throw new HttpError(503, 'donations_not_yet_available');
    const d = db.prepare('INSERT INTO donations(user_id,name,email,cause,amount_fils,frequency,provider) VALUES (?,?,?,?,?,?,?)')
      .run(req.user?.id ?? null, b.name?.slice(0, 120) ?? null, b.email ?? null, cause.code, Math.round(b.amount_aed * 100), b.frequency || 'one_off', 'stripe');
    const donation = { id: Number(d.lastInsertRowid), amount_fils: Math.round(b.amount_aed * 100), frequency: b.frequency || 'one_off', email: b.email };
    const baseUrl = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;
    const c = await createDonationCheckout({ donation, causeName: cause.name_en, baseUrl });
    db.prepare('UPDATE donations SET provider_ref=? WHERE id=?').run(c.provider_ref, donation.id);
    res.json({ url: c.url });
  }));

  // ── Admin ──
  r.get('/admin/applications', admin, h((req, res) => {
    const { limit, offset } = paginate(req, 100);
    const where = [];
    const args = [];
    if (req.query.kind) { where.push('a.kind=?'); args.push(req.query.kind); }
    if (req.query.status) { where.push('a.status=?'); args.push(req.query.status); }
    res.json(db.prepare(`SELECT a.*, n.flag, n.name_en country_name FROM applications a LEFT JOIN nations n ON n.code=a.country ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY CASE a.status WHEN 'new' THEN 0 WHEN 'reviewing' THEN 1 ELSE 2 END, a.id DESC LIMIT ? OFFSET ?`).all(...args, limit, offset));
  }));
  r.post('/admin/applications/:id', admin, h((req, res) => {
    const b = validate(req.body, { status: ['enum!', 'reviewing', 'accepted', 'declined'], admin_note: 'string' });
    const a = db.prepare('SELECT * FROM applications WHERE id=?').get(req.params.id);
    if (!a) throw new HttpError(404, 'not_found');
    db.prepare('UPDATE applications SET status=?, admin_note=?, decided_by=? WHERE id=?').run(b.status, b.admin_note ?? null, req.user.id, a.id);
    audit(db, req, `application.${b.status}`, 'application', a.id);
    if (a.user_id) notify(db, [a.user_id], { type: 'registration_status', dedupeKey: `app:${a.id}:${b.status}`, title: `Your ${a.ref.replace(/_/g, ' ')} application: ${b.status}`, body: b.admin_note ?? null, link: '/my/account' });
    res.json({ ok: true });
  }));
  r.get('/admin/donations', admin, h((req, res) => {
    res.json({
      items: db.prepare('SELECT * FROM donations ORDER BY id DESC LIMIT 300').all(),
      by_cause: db.prepare("SELECT cause, COUNT(*) n, SUM(amount_fils) fils FROM donations WHERE status='paid' GROUP BY cause").all(),
    });
  }));
  r.put('/admin/calendar/:id', admin, h((req, res) => {
    const b = validate(req.body, { dates: 'string', status: 'string', venue: 'string' });
    db.prepare('UPDATE calendar_events SET dates=COALESCE(?,dates), status=COALESCE(?,status), venue=COALESCE(?,venue) WHERE id=?').run(b.dates ?? null, b.status ?? null, b.venue ?? null, req.params.id);
    audit(db, req, 'calendar.updated', 'calendar_event', Number(req.params.id), b);
    res.json({ ok: true });
  }));
  return r;
}
