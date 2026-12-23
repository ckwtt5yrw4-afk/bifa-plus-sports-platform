// Authenticated spectator features: My Sports, notifications, playback, purchases.
import { Router } from 'express';
import { h, validate, HttpError, audit } from '../http.js';
import { requireAuth } from '../auth.js';
import { json } from '../db.js';
import { getPrefs, NOTIFICATION_TYPES } from '../services/notifications.js';
import { getSetting } from '../services/settings.js';
import { playbackToken } from '../integrations/streaming.js';
import { createCheckout, paymentsConfigured, verifyStoreReceipt } from '../integrations/payments.js';

export function hasEntitlement(db, userId, stream) {
  if (stream.access === 'free') return true;
  if (!userId) return false;
  return !!db.prepare(`SELECT 1 FROM entitlements e JOIN products p ON p.id=e.product_id
       WHERE e.user_id=? AND e.revoked=0 AND (e.valid_until IS NULL OR e.valid_until > datetime('now')) AND p.active=1
         AND (e.product_id=? OR (p.kind='tournament_pass' AND p.tournament_id=?) OR (p.kind='event_pass' AND p.stream_id=?))`)
    .get(userId, stream.product_id ?? -1, stream.tournament_id ?? -1, stream.id);
}

export function priceWithPromo(db, product, code) {
  if (!code) return { amount: product.price_aed_fils, promo: null };
  const p = db.prepare("SELECT * FROM promo_codes WHERE code=? AND active=1 AND (expires_at IS NULL OR expires_at > datetime('now')) AND (max_redemptions IS NULL OR redemptions < max_redemptions) AND (product_id IS NULL OR product_id=?)").get(code, product.id);
  if (!p) throw new HttpError(422, 'invalid_promo_code');
  const off = p.percent_off ? Math.round(product.price_aed_fils * p.percent_off / 100) : (p.amount_off_fils || 0);
  return { amount: Math.max(0, product.price_aed_fils - off), promo: p };
}

export default function meRoutes(db) {
  const r = Router();
  r.use(requireAuth);

  // ── My Sports ──
  r.get('/follows', (req, res) => res.json(db.prepare('SELECT entity_type,entity_key,label,created_at FROM follows WHERE user_id=? ORDER BY created_at').all(req.user.id)));
  r.post('/follows', h((req, res) => {
    const b = validate(req.body, { entity_type: ['enum!', 'sport', 'team', 'athlete', 'competition', 'organization', 'tournament', 'ext_team', 'ext_competition'], entity_key: 'string!', label: 'string' });
    if (b.entity_type === 'sport' && !db.prepare('SELECT 1 FROM sports WHERE code=?').get(b.entity_key)) throw new HttpError(422, 'unknown_sport');
    if (db.prepare('SELECT COUNT(*) n FROM follows WHERE user_id=?').get(req.user.id).n >= 300) throw new HttpError(422, 'follow_limit');
    db.prepare('INSERT OR IGNORE INTO follows(user_id,entity_type,entity_key,label) VALUES (?,?,?,?)').run(req.user.id, b.entity_type, b.entity_key.slice(0, 120), b.label?.slice(0, 120) ?? null);
    res.status(201).json({ ok: true });
  }));
  r.delete('/follows/:type/:key', h((req, res) => {
    db.prepare('DELETE FROM follows WHERE user_id=? AND entity_type=? AND entity_key=?').run(req.user.id, req.params.type, req.params.key);
    res.json({ ok: true });
  }));

  /** Personalised feed: followed sports/teams/athletes first; falls back to all news. */
  r.get('/feed', h((req, res) => {
    const f = db.prepare('SELECT entity_type, entity_key FROM follows WHERE user_id=?').all(req.user.id);
    const sports = f.filter((x) => x.entity_type === 'sport').map((x) => x.entity_key);
    const tags = f.filter((x) => ['ext_team', 'athlete', 'team', 'competition', 'ext_competition'].includes(x.entity_type)).map((x) => x.entity_key.toLowerCase());
    const tIds = f.filter((x) => x.entity_type === 'tournament').map((x) => Number(x.entity_key));
    const articles = db.prepare("SELECT id,slug,category,sport,title_en,title_ar,summary_en,summary_ar,image_path,verification,published_at,tags FROM articles WHERE status='published' ORDER BY published_at DESC LIMIT 200").all()
      .map((a) => {
        const t = json(a.tags, []);
        const score = (sports.includes(a.sport) ? 2 : 0) + (t.some((x) => tags.includes(String(x).toLowerCase())) ? 3 : 0) + (a.category === 'breaking' ? 0.5 : 0);
        return { ...a, tags: t, relevance: score };
      })
      .filter((a) => !f.length || a.relevance > 0)
      .sort((x, y) => y.relevance - x.relevance || String(y.published_at).localeCompare(String(x.published_at)))
      .slice(0, 40);
    const sportFilter = sports.length ? `AND t.sport IN (${sports.map(() => '?').join(',')})` : '';
    const tourFilter = tIds.length ? `OR t.id IN (${tIds.map(() => '?').join(',')})` : '';
    const tournaments = db.prepare(`SELECT t.id,t.name,t.name_ar,t.sport,t.starts_on,t.ends_on,t.status FROM tournaments t WHERE t.status NOT IN ('draft','cancelled','completed') AND (1=1 ${sportFilter} ${tourFilter}) ORDER BY t.starts_on LIMIT 10`).all(...sports, ...tIds);
    res.json({ follows: f, articles, tournaments });
  }));

  // ── Notifications ──
  r.get('/notifications', (req, res) => res.json({
    items: db.prepare('SELECT id,type,title,body,link,read_at,created_at FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100').all(req.user.id),
    unread: db.prepare('SELECT COUNT(*) n FROM notifications WHERE user_id=? AND read_at IS NULL').get(req.user.id).n,
  }));
  r.post('/notifications/read', h((req, res) => {
    db.prepare("UPDATE notifications SET read_at=datetime('now') WHERE user_id=? AND read_at IS NULL").run(req.user.id);
    res.json({ ok: true });
  }));
  r.get('/notification-prefs', (req, res) => res.json({ prefs: getPrefs(db, req.user.id), types: NOTIFICATION_TYPES }));
  r.put('/notification-prefs', h((req, res) => {
    const cur = getPrefs(db, req.user.id);
    for (const t of [...NOTIFICATION_TYPES, 'push']) if (typeof req.body?.[t] === 'boolean') cur[t] = req.body[t];
    if (Array.isArray(req.body?.quiet_hours) && req.body.quiet_hours.length === 2 && req.body.quiet_hours.every((n) => Number.isInteger(n) && n >= 0 && n < 24)) cur.quiet_hours = req.body.quiet_hours;
    if (req.body?.quiet_hours === null) cur.quiet_hours = null;
    db.prepare("INSERT INTO notification_prefs(user_id,prefs) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET prefs=excluded.prefs, updated_at=datetime('now')").run(req.user.id, JSON.stringify(cur));
    res.json({ prefs: cur });
  }));
  r.post('/push-subscriptions', h((req, res) => {
    const b = validate(req.body, { platform: ['enum!', 'web', 'ios', 'android', 'windows'], token: 'string!' });
    db.prepare('INSERT OR REPLACE INTO push_subscriptions(user_id,platform,token) VALUES (?,?,?)').run(req.user.id, b.platform, b.token.slice(0, 4000));
    res.status(201).json({ ok: true });
  }));

  // ── Streaming access ──
  r.get('/streams/:id/play', h((req, res) => {
    const s = db.prepare("SELECT * FROM streams WHERE id=? AND status IN ('live','vod','ended','scheduled')").get(req.params.id);
    if (!s) throw new HttpError(404, 'stream_not_found');
    if (!getSetting(db, 'streaming.enabled')) throw new HttpError(503, 'streaming_disabled');
    if (!hasEntitlement(db, req.user.id, s)) {
      const product = s.product_id ? db.prepare('SELECT id,name,name_ar,kind,price_aed_fils FROM products WHERE id=? AND active=1').get(s.product_id) : null;
      const passes = s.tournament_id ? db.prepare("SELECT id,name,name_ar,kind,price_aed_fils FROM products WHERE tournament_id=? AND kind='tournament_pass' AND active=1").all(s.tournament_id) : [];
      return res.status(402).json({ error: 'purchase_required', products: [product, ...passes].filter(Boolean) });
    }
    if (!s.playback_url) return res.json({ status: s.status, playback_url: null, message: 'stream_not_yet_available' });
    const tok = s.access === 'paid' ? playbackToken(s.id, req.user.id) : null;
    res.json({ status: s.status, playback_url: tok ? `${s.playback_url}${s.playback_url.includes('?') ? '&' : '?'}token=${tok}` : s.playback_url, match_id: s.match_id, area_id: s.area_id });
  }));

  // ── Purchases ──
  r.get('/orders', (req, res) => res.json(db.prepare(`SELECT o.id,o.amount_fils,o.currency,o.channel,o.status,o.created_at,o.paid_at,p.name product
      FROM orders o JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.id DESC`).all(req.user.id)));

  r.post('/checkout', h(async (req, res) => {
    if (!getSetting(db, 'payments.enabled')) throw new HttpError(503, 'payments_disabled');
    const b = validate(req.body, { product_id: 'int!', promo_code: 'string' });
    const product = db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(b.product_id);
    if (!product) throw new HttpError(404, 'product_not_found');
    // Fraud prevention: cap pending orders and velocity per user.
    const pending = db.prepare("SELECT COUNT(*) n FROM orders WHERE user_id=? AND status='pending' AND created_at > datetime('now','-1 hour')").get(req.user.id).n;
    if (pending >= 5) throw new HttpError(429, 'too_many_pending_orders');
    const { amount, promo } = priceWithPromo(db, product, b.promo_code);
    const ins = db.prepare('INSERT INTO orders(user_id,product_id,promo_code_id,amount_fils,channel,provider,status) VALUES (?,?,?,?,?,?,?)');
    if (amount === 0) {
      const o = ins.run(req.user.id, product.id, promo?.id ?? null, 0, 'free_promo', 'internal', 'paid');
      grant(db, Number(o.lastInsertRowid));
      return res.json({ status: 'paid', order_id: Number(o.lastInsertRowid) });
    }
    if (!paymentsConfigured()) throw new HttpError(503, 'payment_provider_not_configured');
    const o = ins.run(req.user.id, product.id, promo?.id ?? null, amount, 'web', 'stripe', 'pending');
    const order = { id: Number(o.lastInsertRowid), amount_fils: amount };
    const baseUrl = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;
    const user = db.prepare('SELECT email FROM users WHERE id=?').get(req.user.id);
    const c = await createCheckout({ order, product, user: { ...req.user, email: user.email }, baseUrl });
    db.prepare('UPDATE orders SET provider_ref=? WHERE id=?').run(c.provider_ref, order.id);
    audit(db, req, 'order.created', 'order', order.id, { amount });
    res.json({ status: 'redirect', url: c.url, order_id: order.id });
  }));

  // Mobile in-app purchase receipt (Apple / Google) – required by store rules for digital content.
  r.post('/iap/verify', h(async (req, res) => {
    const b = validate(req.body, { channel: ['enum!', 'apple_iap', 'google_play'], product_id: 'int!', receipt: 'string!' });
    await verifyStoreReceipt(b.channel, b.receipt);
    res.json({ ok: true });
  }));

  r.post('/orders/:id/refund-request', h((req, res) => {
    const o = db.prepare("SELECT * FROM orders WHERE id=? AND user_id=? AND status='paid'").get(req.params.id, req.user.id);
    if (!o) throw new HttpError(404, 'order_not_found');
    const { reason } = validate(req.body, { reason: 'string' });
    db.prepare("UPDATE orders SET status='refund_requested' WHERE id=?").run(o.id);
    db.prepare('INSERT INTO refunds(order_id,amount_fils,reason) VALUES (?,?,?)').run(o.id, o.amount_fils, reason?.slice(0, 500) ?? null);
    audit(db, req, 'order.refund_requested', 'order', o.id);
    res.json({ ok: true });
  }));

  return r;
}

export function grant(db, orderId) {
  const o = db.prepare('SELECT o.*, p.kind, p.tournament_id FROM orders o JOIN products p ON p.id=o.product_id WHERE o.id=?').get(orderId);
  if (!o || db.prepare('SELECT 1 FROM entitlements WHERE order_id=?').get(orderId)) return;
  db.prepare('INSERT INTO entitlements(user_id,order_id,product_id,valid_until) VALUES (?,?,?,?)').run(o.user_id, o.id, o.product_id, null);
  if (o.promo_code_id) db.prepare('UPDATE promo_codes SET redemptions=redemptions+1 WHERE id=?').run(o.promo_code_id);
}
