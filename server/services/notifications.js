// Personalised notifications with per-user preferences, de-duplication (unique dedupe_key per user)
// and an hourly cap to avoid alert fatigue. Delivery: in-app (DB + WebSocket) and push providers.
import { json } from '../db.js';
import { publish } from '../realtime.js';
import { getSetting } from './settings.js';
import { pushProvider } from '../integrations/push.js';

export const NOTIFICATION_TYPES = ['match_start', 'final_result', 'schedule_change', 'athlete_achievement', 'draw_published', 'official_transfer', 'major_news', 'broadcast_upcoming', 'org_status', 'registration_status', 'system'];
// Types that bypass the hourly cap (critical, explicitly requested, low volume).
const CAP_EXEMPT = new Set(['org_status', 'registration_status', 'system']);

export const defaultPrefs = () => ({ ...Object.fromEntries(NOTIFICATION_TYPES.map((t) => [t, true])), push: true, quiet_hours: null });

export function getPrefs(db, userId) {
  const r = db.prepare('SELECT prefs FROM notification_prefs WHERE user_id=?').get(userId);
  return { ...defaultPrefs(), ...(r ? json(r.prefs, {}) : {}) };
}

/** Users following any of the given (entity_type, key) pairs. */
export function followersOf(db, pairs) {
  if (!pairs.length) return [];
  const where = pairs.map(() => '(entity_type=? AND entity_key=?)').join(' OR ');
  return db.prepare(`SELECT DISTINCT user_id FROM follows WHERE ${where}`).all(...pairs.flat().map(String)).map((r) => r.user_id);
}

export function notify(db, userIds, { type, dedupeKey, title, body = null, link = null }) {
  const maxPerHour = getSetting(db, 'notifications.max_per_hour') ?? 6;
  const countQ = db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id=? AND created_at > datetime('now','-1 hour')");
  const ins = db.prepare('INSERT OR IGNORE INTO notifications(user_id,type,dedupe_key,title,body,link) VALUES (?,?,?,?,?,?)');
  let delivered = 0;
  for (const uid of new Set(userIds)) {
    const prefs = getPrefs(db, uid);
    if (prefs[type] === false) continue;
    if (!CAP_EXEMPT.has(type) && countQ.get(uid).n >= maxPerHour) continue;
    const r = ins.run(uid, type, dedupeKey, title, body, link);
    if (!r.changes) continue; // duplicate suppressed
    delivered++;
    const n = { id: Number(r.lastInsertRowid), type, title, body, link };
    publish(`user:${uid}`, 'notification', n);
    if (prefs.push && !inQuietHours(prefs.quiet_hours)) pushProvider.send(db, uid, n).catch(() => {});
  }
  return delivered;
}

function inQuietHours(q) {
  if (!Array.isArray(q) || q.length !== 2) return false;
  const h = new Date().getUTCHours() + 4; // UAE (UTC+4); per-user tz in a later phase
  const hr = h % 24;
  const [from, to] = q;
  return from < to ? hr >= from && hr < to : hr >= from || hr < to;
}
