// Shared HTTP helpers: typed errors, validation, rate limiting, audit.
export class HttpError extends Error {
  constructor(status, code, details) {
    super(code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Wrap a sync/async handler so thrown errors reach the error middleware. */
export const h = (fn) => (req, res, next) => {
  try {
    const r = fn(req, res, next);
    if (r && typeof r.catch === 'function') r.catch(next);
  } catch (e) {
    next(e);
  }
};

/**
 * Minimal schema validator. spec: { field: 'string!' | 'int' | 'number' | 'bool' | 'date' | 'email' | ['enum','a','b'] | 'json' }
 * Trailing "!" means required. Unknown fields are dropped (mass-assignment protection).
 */
export function validate(body, spec) {
  const out = {};
  const errors = {};
  for (const [k, rule0] of Object.entries(spec)) {
    const isEnum = Array.isArray(rule0);
    const rule = isEnum ? 'enum' : rule0.replace('!', '');
    const required = isEnum ? rule0[0] === 'enum!' : rule0.endsWith('!');
    let v = body?.[k];
    if (v === undefined || v === null || v === '') {
      if (required) errors[k] = 'required';
      continue;
    }
    switch (rule) {
      case 'string': if (typeof v !== 'string' || v.length > 5000) errors[k] = 'invalid'; else v = v.trim(); break;
      case 'text': if (typeof v !== 'string' || v.length > 100000) errors[k] = 'invalid'; break;
      case 'int': v = Number(v); if (!Number.isInteger(v)) errors[k] = 'invalid'; break;
      case 'number': v = Number(v); if (!Number.isFinite(v)) errors[k] = 'invalid'; break;
      case 'bool': v = v === true || v === 'true' || v === 1 || v === '1'; break;
      case 'date': if (!/^\d{4}-\d{2}-\d{2}/.test(v) || isNaN(Date.parse(v))) errors[k] = 'invalid'; break;
      case 'email': if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errors[k] = 'invalid'; else v = v.toLowerCase().trim(); break;
      case 'url': try { const u = new URL(v); if (!['http:', 'https:', 'rtmp:', 'rtmps:', 'srt:'].includes(u.protocol)) errors[k] = 'invalid'; } catch { errors[k] = 'invalid'; } break;
      case 'json': if (typeof v === 'string') { try { v = JSON.parse(v); } catch { errors[k] = 'invalid'; } } break;
      case 'enum': if (!rule0.slice(1).includes(v)) errors[k] = 'invalid'; break;
      default: break;
    }
    out[k] = v;
  }
  if (Object.keys(errors).length) throw new HttpError(422, 'validation_failed', errors);
  return out;
}

/** Fixed-window in-memory rate limiter (swap for Redis in multi-node deployments). */
export function rateLimit({ windowMs, max, key = (req) => req.ip }) {
  const hits = new Map();
  setInterval(() => hits.clear(), windowMs).unref();
  return (req, _res, next) => {
    const k = key(req);
    const n = (hits.get(k) || 0) + 1;
    hits.set(k, n);
    if (n > max) return next(new HttpError(429, 'rate_limited'));
    next();
  };
}

export function audit(db, req, action, entityType, entityId, details) {
  db.prepare('INSERT INTO audit_log(actor_id,action,entity_type,entity_id,details,ip) VALUES (?,?,?,?,?,?)')
    .run(req?.user?.id ?? null, action, entityType ?? null, entityId ?? null, details ? JSON.stringify(details) : null, req?.ip ?? null);
}

export function slugify(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 60) || 'item';
}

export function paginate(req, def = 50) {
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || def));
  const offset = Math.max(0, Number(req.query.offset) || 0);
  return { limit, offset };
}
