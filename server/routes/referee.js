// Referee console API + electronic scoring device ingest.
import { Router } from 'express';
import crypto from 'node:crypto';
import { h, HttpError, rateLimit } from '../http.js';
import { requireRole } from '../auth.js';
import { json } from '../db.js';
import * as T from '../services/tournament.js';
import { matchView } from './public.js';

export default function refereeRoutes(db) {
  const r = Router();
  const ref = requireRole('referee', 'admin');

  r.get('/matches', ref, h((req, res) => {
    const isAdmin = ['super_admin', 'admin'].includes(req.user.role);
    const rows = db.prepare(`SELECT m.*, d.name division, t.name tournament, t.sport, a.name area FROM matches m JOIN divisions d ON d.id=m.division_id JOIN tournaments t ON t.id=d.tournament_id
        LEFT JOIN competition_areas a ON a.id=m.area_id WHERE m.is_bye=0 AND m.status NOT IN ('verified','cancelled','walkover') AND d.draw_status IN ('approved','published')
        AND ${isAdmin ? '1=1' : 'm.referee_user_id=?'} ORDER BY m.scheduled_at IS NULL, m.scheduled_at LIMIT 200`).all(...(isAdmin ? [] : [req.user.id]));
    const cache = {};
    res.json(rows.map((m) => ({ ...matchView(db, m, (cache[m.sport] ??= T.getSport(db, m.sport))), division: m.division, tournament: m.tournament, sport: m.sport })));
  }));

  r.get('/matches/:id', ref, h((req, res) => {
    const m = db.prepare(`SELECT m.*, d.name division, t.name tournament, t.sport, a.name area FROM matches m JOIN divisions d ON d.id=m.division_id JOIN tournaments t ON t.id=d.tournament_id
        LEFT JOIN competition_areas a ON a.id=m.area_id WHERE m.id=?`).get(req.params.id);
    if (!m) throw new HttpError(404, 'match_not_found');
    if (!T.canScore(req.user, m)) throw new HttpError(403, 'not_assigned_referee');
    const sport = T.getSport(db, m.sport);
    res.json({ ...matchView(db, m, sport), division: m.division, tournament: m.tournament, sport: sport.code, engine: sport.scoring_engine, sport_config: sport.config, version: m.state_version,
      events: db.prepare('SELECT seq,type,payload,created_at,source FROM score_events WHERE match_id=? ORDER BY seq DESC LIMIT 50').all(m.id).map((e) => ({ ...e, payload: json(e.payload) })) });
  }));

  // Single event or an offline batch (replayed in order, idempotent by client_event_id).
  r.post('/matches/:id/events', ref, rateLimit({ windowMs: 10e3, max: 120, key: (req) => `score:${req.user.id}` }), h((req, res) => {
    const events = Array.isArray(req.body?.events) ? req.body.events : [req.body];
    if (events.length > 200) throw new HttpError(422, 'batch_too_large');
    const results = [];
    for (const ev of events) {
      try {
        results.push({ client_event_id: ev.client_event_id, ok: true, ...T.applyScoreEvent(db, Number(req.params.id), req.user, { ...ev, source: events.length > 1 ? 'offline_sync' : 'manual' }) });
      } catch (e) {
        results.push({ client_event_id: ev.client_event_id, ok: false, error: e.code || e.message, details: e.details });
        if (events.length > 1) break; // stop the batch at the first rejection so order is preserved
      }
    }
    if (events.length === 1 && !results[0].ok) {
      const e = results[0];
      throw new HttpError(e.error === 'version_conflict' ? 409 : e.error === 'not_assigned_referee' ? 403 : 422, e.error, e.details);
    }
    res.json(events.length === 1 ? results[0] : { results });
  }));

  r.post('/matches/:id/submit', ref, h((req, res) => res.json(T.submitResult(db, Number(req.params.id), req.user))));

  // Electronic scoring equipment (e.g. taekwondo PSS bridges). Auth: device API key, bound to a competition area.
  r.post('/device/events', rateLimit({ windowMs: 10e3, max: 300, key: (req) => `dev:${req.get('x-device-key')}` }), h((req, res) => {
    const key = req.get('x-device-key');
    if (!key) throw new HttpError(401, 'device_key_required');
    const dev = db.prepare('SELECT * FROM scoring_devices WHERE api_key_hash=? AND active=1').get(crypto.createHash('sha256').update(key).digest('hex'));
    if (!dev) throw new HttpError(401, 'invalid_device_key');
    const { match_id, ...ev } = req.body || {};
    const out = T.applyScoreEvent(db, Number(match_id), null, { ...ev, source: `device:${dev.id}` }, { deviceAreaId: dev.area_id });
    res.json(out);
  }));

  return r;
}
