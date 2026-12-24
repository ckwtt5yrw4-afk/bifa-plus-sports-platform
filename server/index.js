import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { sessionMiddleware } from './auth.js';
import { HttpError, rateLimit } from './http.js';
import { attachRealtime } from './realtime.js';
import { getSetting } from './services/settings.js';
import { startJobs } from './jobs.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import meRoutes, { grant } from './routes/me.js';
import orgRoutes from './routes/org.js';
import adminRoutes from './routes/admin.js';
import refereeRoutes from './routes/referee.js';
import allianceRoutes from './routes/alliance.js';
import { parseWebhook } from './integrations/payments.js';
import { setFootballDataKey } from './integrations/sportsData.js';
import { setAnthropicKey } from './integrations/anthropicKey.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);
  app.locals.adminMfaRequired = () => getSetting(db, 'security.admin_mfa_required') !== false;

  // Security headers (CSP allows the HLS player from cdnjs only).
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; media-src 'self' blob: https:; connect-src 'self' ws: wss: https:; frame-ancestors 'none'");
    if (process.env.NODE_ENV === 'production') res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  });

  // Stripe webhook needs the raw body for signature verification – mount before JSON parsing.
  app.post('/api/webhooks/stripe', express.raw({ type: 'application/json', limit: '1mb' }), (req, res) => {
    let event;
    try { event = parseWebhook(req.body, req.get('stripe-signature')); } catch (e) { return res.status(e.status || 400).json({ error: e.message }); }
    if (event.type === 'checkout.session.completed' && event.data.object.metadata?.donation_id) {
      const s = event.data.object;
      const d = db.prepare("SELECT * FROM donations WHERE provider_ref=? AND status='pending'").get(s.id);
      if (d && s.amount_total === d.amount_fils && s.currency === 'aed') db.prepare("UPDATE donations SET status='paid', paid_at=datetime('now') WHERE id=?").run(d.id);
    } else if (event.type === 'checkout.session.completed') {
      const s = event.data.object;
      const o = db.prepare("SELECT * FROM orders WHERE provider_ref=? AND status='pending'").get(s.id);
      if (o && s.payment_status === 'paid' && s.amount_total === o.amount_fils && s.currency === 'aed') {
        db.prepare("UPDATE orders SET status='paid', paid_at=datetime('now') WHERE id=?").run(o.id);
        grant(db, o.id);
      } else if (o) {
        db.prepare("UPDATE orders SET risk_flags=? WHERE id=?").run(JSON.stringify(['amount_or_currency_mismatch']), o.id);
      }
    }
    res.json({ received: true });
  });

  app.use(express.json({ limit: '256kb' }));
  app.use(sessionMiddleware(db));

  // CSRF defence for cookie-authenticated state changes: require same-origin requests.
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.viaBearer || !req.headers.cookie) return next();
    const origin = req.get('origin') || req.get('referer');
    if (origin && new URL(origin).host !== req.get('host')) return next(new HttpError(403, 'cross_origin_request_blocked'));
    if (!origin && req.get('x-requested-with') !== 'bifa') return next(new HttpError(403, 'csrf_header_missing'));
    next();
  });
  app.use('/api', rateLimit({ windowMs: 60e3, max: Number(process.env.API_RATE_PER_MIN || 600) }));

  app.get('/api/health', (req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ ok: true, uptime: process.uptime() });
  });
  app.use('/api/auth', authRoutes(db));
  app.use('/api/public', publicRoutes(db));
  app.use('/api/me', meRoutes(db));
  app.use('/api/org', orgRoutes(db));
  app.use('/api/admin', adminRoutes(db));
  app.use('/api/referee', refereeRoutes(db));
  app.use('/api', allianceRoutes(db));
  app.use('/api', (req, res, next) => next(new HttpError(404, 'not_found')));

  // The browser referee console runs the exact same scoring engine as the server (offline-optimistic scoring).
  app.get('/js/shared/scoring.js', (req, res) => res.type('application/javascript').sendFile(path.join(here, 'services', 'scoring.js')));
  app.use(express.static(path.join(here, '..', 'public'), { maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0, index: false }));
  app.get('*', (req, res) => res.sendFile(path.join(here, '..', 'public', 'index.html')));

  // Central error handler (+ error reporting hook)
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, _next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status >= 500 && !(err instanceof HttpError)) console.error(new Date().toISOString(), req.method, req.originalUrl, err); // forward to Sentry/OTel here
    res.status(status).json({ error: status >= 500 && process.env.NODE_ENV === 'production' ? 'internal_error' : err.code || err.message, details: err.details });
  });
  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { process.loadEnvFile(path.join(here, '..', '.env')); } catch { /* optional .env */ }
  const db = openDb();
  const storedKey = getSetting(db, 'secret.football_data_key');
  if (storedKey && !process.env.FOOTBALL_DATA_API_KEY) setFootballDataKey(storedKey);
  setAnthropicKey(getSetting(db, 'secret.anthropic_key'));
  const app = createApp(db);
  const server = http.createServer(app);
  attachRealtime(server, db);
  if (process.env.WORKER !== '0') startJobs(db);
  const port = Number(process.env.PORT || 3000);
  server.listen(port, () => console.log(`BIFA Plus listening on http://localhost:${port}`));
  const shutdown = () => server.close(() => { db.close(); process.exit(0); });
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
