import { Router } from 'express';
import { h, validate, HttpError, audit, rateLimit } from '../http.js';
import * as A from '../auth.js';
import { getSetting } from '../services/settings.js';

export default function authRoutes(db) {
  const r = Router();
  const loginLimiter = rateLimit({ windowMs: 15 * 60e3, max: 20 });
  const LOCK_AFTER = 8;

  const me = (u) => u && ({ id: u.id, email: u.email, display_name: u.display_name, role: u.role, organization_id: u.organization_id, locale: u.locale, mfa_enabled: !!u.mfa_enabled, mfa_passed: !!u.mfa_passed });

  r.post('/register', loginLimiter, h((req, res) => {
    const b = validate(req.body, { email: 'email!', password: 'string!', display_name: 'string!', locale: ['enum', 'en', 'ar'] });
    const probs = A.passwordProblems(b.password);
    if (probs.length) throw new HttpError(422, 'weak_password', probs);
    if (db.prepare('SELECT 1 FROM users WHERE email=?').get(b.email)) throw new HttpError(409, 'email_taken');
    // Public sign-up always creates a fan account. Elevated roles are only assigned by administrators.
    const info = db.prepare('INSERT INTO users(email,password_hash,display_name,role,locale) VALUES (?,?,?,?,?)')
      .run(b.email, A.hashPassword(b.password), b.display_name.slice(0, 80), 'fan', b.locale || 'en');
    const token = A.createSession(db, Number(info.lastInsertRowid), req);
    res.cookie('bp_session', token, A.cookieOpts());
    audit(db, { ...req, user: { id: Number(info.lastInsertRowid) } }, 'user.register', 'user', Number(info.lastInsertRowid));
    res.status(201).json({ ok: true, token: req.get('x-client') === 'native' ? token : undefined });
  }));

  r.post('/login', loginLimiter, h((req, res) => {
    const b = validate(req.body, { email: 'email!', password: 'string!' });
    const u = db.prepare('SELECT * FROM users WHERE email=?').get(b.email);
    if (u?.locked_until && u.locked_until > new Date().toISOString()) throw new HttpError(423, 'account_locked');
    if (!u || u.status !== 'active' || !A.verifyPassword(b.password, u.password_hash)) {
      if (u) {
        const n = u.failed_logins + 1;
        db.prepare('UPDATE users SET failed_logins=?, locked_until=? WHERE id=?').run(n, n >= LOCK_AFTER ? new Date(Date.now() + 15 * 60e3).toISOString() : null, u.id);
      }
      throw new HttpError(401, 'invalid_credentials');
    }
    db.prepare('UPDATE users SET failed_logins=0, locked_until=NULL WHERE id=?').run(u.id);
    const token = A.createSession(db, u.id, req, false);
    res.cookie('bp_session', token, A.cookieOpts());
    audit(db, { ...req, user: u }, 'user.login', 'user', u.id);
    const needsMfa = A.ADMIN_ROLES.includes(u.role) && getSetting(db, 'security.admin_mfa_required');
    res.json({ ok: true, mfa: needsMfa ? (u.mfa_enabled ? 'challenge' : 'enroll') : 'none', token: req.get('x-client') === 'native' ? token : undefined });
  }));

  r.post('/logout', h((req, res) => {
    A.destroySession(db, req.sessionToken);
    res.clearCookie('bp_session', { path: '/' });
    res.json({ ok: true });
  }));

  r.get('/me', (req, res) => res.json({ user: me(req.user) }));

  // MFA enrolment: generate secret → user adds to authenticator → confirms with a code.
  r.post('/mfa/setup', A.requireAuth, h((req, res) => {
    const u = db.prepare('SELECT mfa_enabled FROM users WHERE id=?').get(req.user.id);
    if (u.mfa_enabled) throw new HttpError(409, 'mfa_already_enabled');
    const secret = A.newTotpSecret();
    db.prepare('UPDATE users SET mfa_secret=? WHERE id=?').run(secret, req.user.id);
    const label = encodeURIComponent(`BIFA Plus:${req.user.email}`);
    res.json({ secret, otpauth: `otpauth://totp/${label}?secret=${secret}&issuer=BIFA%20Plus&digits=6&period=30` });
  }));
  r.post('/mfa/enable', A.requireAuth, loginLimiter, h((req, res) => {
    const { code } = validate(req.body, { code: 'string!' });
    const u = db.prepare('SELECT mfa_secret FROM users WHERE id=?').get(req.user.id);
    if (!u.mfa_secret || !A.verifyTotp(u.mfa_secret, code)) throw new HttpError(422, 'invalid_code');
    db.prepare('UPDATE users SET mfa_enabled=1 WHERE id=?').run(req.user.id);
    A.markMfa(db, req.sessionToken);
    audit(db, req, 'user.mfa_enabled', 'user', req.user.id);
    res.json({ ok: true });
  }));
  r.post('/mfa/verify', A.requireAuth, loginLimiter, h((req, res) => {
    const { code } = validate(req.body, { code: 'string!' });
    const u = db.prepare('SELECT mfa_secret, mfa_enabled FROM users WHERE id=?').get(req.user.id);
    if (!u.mfa_enabled || !A.verifyTotp(u.mfa_secret, code)) {
      audit(db, req, 'user.mfa_failed', 'user', req.user.id);
      throw new HttpError(422, 'invalid_code');
    }
    A.markMfa(db, req.sessionToken);
    res.json({ ok: true });
  }));

  r.post('/password', A.requireAuth, loginLimiter, h((req, res) => {
    const b = validate(req.body, { current: 'string!', next: 'string!' });
    const u = db.prepare('SELECT password_hash FROM users WHERE id=?').get(req.user.id);
    if (!A.verifyPassword(b.current, u.password_hash)) throw new HttpError(401, 'invalid_credentials');
    const probs = A.passwordProblems(b.next);
    if (probs.length) throw new HttpError(422, 'weak_password', probs);
    db.prepare("UPDATE users SET password_hash=?, updated_at=datetime('now') WHERE id=?").run(A.hashPassword(b.next), req.user.id);
    db.prepare('DELETE FROM sessions WHERE user_id=? AND id<>?').run(req.user.id, req.user.sid); // sign out other devices
    audit(db, req, 'user.password_changed', 'user', req.user.id);
    res.json({ ok: true });
  }));

  // Privacy: data export and account deletion (UAE PDPL / GDPR-style data-subject rights).
  r.get('/export', A.requireAuth, h((req, res) => {
    const uid = req.user.id;
    res.setHeader('Content-Disposition', 'attachment; filename="bifa-plus-my-data.json"');
    res.json({
      user: db.prepare('SELECT id,email,display_name,role,locale,created_at FROM users WHERE id=?').get(uid),
      follows: db.prepare('SELECT entity_type,entity_key,label,created_at FROM follows WHERE user_id=?').all(uid),
      notification_prefs: db.prepare('SELECT prefs FROM notification_prefs WHERE user_id=?').get(uid) ?? null,
      notifications: db.prepare('SELECT type,title,body,created_at,read_at FROM notifications WHERE user_id=?').all(uid),
      orders: db.prepare('SELECT id,product_id,amount_fils,currency,channel,status,created_at FROM orders WHERE user_id=?').all(uid),
    });
  }));
  r.delete('/account', A.requireAuth, h((req, res) => {
    if (req.user.role === 'super_admin') throw new HttpError(409, 'transfer_ownership_first');
    const uid = req.user.id;
    // Orders are kept (financial record-keeping obligations) but de-identified.
    db.prepare("UPDATE users SET status='deleted', email=?, display_name='Deleted user', password_hash='!', mfa_secret=NULL, updated_at=datetime('now') WHERE id=?").run(`deleted-${uid}@invalid`, uid);
    for (const t of ['sessions', 'follows', 'notification_prefs', 'notifications', 'push_subscriptions']) db.prepare(`DELETE FROM ${t} WHERE user_id=?`).run(uid);
    audit(db, req, 'user.deleted', 'user', uid);
    res.clearCookie('bp_session', { path: '/' });
    res.json({ ok: true });
  }));

  return r;
}
