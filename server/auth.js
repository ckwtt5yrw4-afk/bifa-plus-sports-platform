import crypto from 'node:crypto';
import { HttpError } from './http.js';

// ── Password hashing (scrypt, per-user salt, constant-time verify) ──
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export function verifyPassword(pw, stored) {
  const [alg, N, saltB64, hashB64] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(hashB64, 'base64');
  const got = crypto.scryptSync(pw, Buffer.from(saltB64, 'base64'), expected.length, { N: Number(N), r: 8, p: 1 });
  return crypto.timingSafeEqual(expected, got);
}
export function passwordProblems(pw) {
  const p = [];
  if (typeof pw !== 'string' || pw.length < 10) p.push('min_length_10');
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) p.push('letters_and_digits');
  return p;
}

// ── TOTP (RFC 6238) for administrator MFA ──
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function newTotpSecret() {
  const bytes = crypto.randomBytes(20);
  let bits = '', out = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}
function b32decode(s) {
  let bits = '';
  for (const c of s.replace(/=+$/, '').toUpperCase()) bits += B32.indexOf(c).toString(2).padStart(5, '0');
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}
export function totp(secret, t = Date.now(), step = 30) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(t / 1000 / step)));
  const h = crypto.createHmac('sha1', b32decode(secret)).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  const code = ((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
  return code;
}
export function verifyTotp(secret, code) {
  if (!/^\d{6}$/.test(String(code))) return false;
  const now = Date.now();
  return [-1, 0, 1].some((w) => crypto.timingSafeEqual(Buffer.from(totp(secret, now + w * 30000)), Buffer.from(String(code))));
}

// ── Sessions: opaque random token in an HttpOnly cookie; only its SHA-256 is stored ──
const SESSION_DAYS = 14;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function createSession(db, userId, req, mfaPassed = false) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  db.prepare('INSERT INTO sessions(id,user_id,mfa_passed,user_agent,ip,expires_at) VALUES (?,?,?,?,?,?)')
    .run(sha(token), userId, mfaPassed ? 1 : 0, req.get('user-agent')?.slice(0, 200) ?? null, req.ip, expires);
  return token;
}
export function destroySession(db, token) {
  if (token) db.prepare('DELETE FROM sessions WHERE id=?').run(sha(token));
}
export function markMfa(db, token) {
  db.prepare('UPDATE sessions SET mfa_passed=1 WHERE id=?').run(sha(token));
}

export const ADMIN_ROLES = ['super_admin', 'admin'];
const ROLE_RANK = { fan: 0, referee: 1, org_admin: 1, editor: 2, admin: 3, super_admin: 4 };

export function cookieOpts() {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_DAYS * 864e5 };
}

export function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map((c) => c.trim().split('=')).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
}

/** Resolves req.user from the session cookie or Bearer token (mobile/desktop clients). */
export function sessionMiddleware(db) {
  const q = db.prepare(`SELECT u.id,u.email,u.display_name,u.role,u.organization_id,u.locale,u.mfa_enabled,u.status,s.mfa_passed,s.id sid
                        FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires_at > ?`);
  return (req, _res, next) => {
    const bearer = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    const token = bearer || parseCookies(req.headers.cookie).bp_session;
    req.sessionToken = token;
    req.viaBearer = !!bearer;
    if (token) {
      const u = q.get(sha(token), new Date().toISOString());
      if (u && u.status === 'active') req.user = u;
    }
    next();
  };
}

export function userFromToken(db, token) {
  if (!token) return null;
  return db.prepare(`SELECT u.id,u.role,u.organization_id FROM sessions s JOIN users u ON u.id=s.user_id
                     WHERE s.id=? AND s.expires_at > ? AND u.status='active'`).get(sha(token), new Date().toISOString()) || null;
}

/** Server-side authorisation guard. Admin roles additionally require a completed MFA step. */
export function requireRole(...roles) {
  return (req, _res, next) => {
    const u = req.user;
    if (!u) return next(new HttpError(401, 'auth_required'));
    const ok = roles.includes(u.role) || (u.role === 'super_admin'); // super_admin can never be overridden
    if (!ok) return next(new HttpError(403, 'forbidden'));
    if (ADMIN_ROLES.includes(u.role) && req.app.locals.adminMfaRequired() && !u.mfa_passed) {
      return next(new HttpError(403, u.mfa_enabled ? 'mfa_required' : 'mfa_enrollment_required'));
    }
    next();
  };
}
export const requireAuth = (req, _res, next) => (req.user ? next() : next(new HttpError(401, 'auth_required')));
export const isAdmin = (u) => !!u && ADMIN_ROLES.includes(u.role);
export const roleAtLeast = (u, role) => !!u && ROLE_RANK[u.role] >= ROLE_RANK[role];

/** Org-scoped guard: org admins may only touch their own organization; admins may touch any. */
export function assertOrgAccess(user, orgId) {
  if (isAdmin(user)) return;
  if (user?.role === 'org_admin' && Number(user.organization_id) === Number(orgId)) return;
  throw new HttpError(403, 'not_your_organization');
}

export const hashIdentity = (doc) => (doc ? sha(String(doc).toUpperCase().replace(/[^A-Z0-9]/g, '') + (process.env.IDENTITY_PEPPER || '')) : null);
