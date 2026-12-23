import { json } from '../db.js';

// Brand colours are deliberately null: BIFA's official palette must be supplied by the
// administrator (Admin → Branding). Until then the UI renders a neutral theme and shows a setup banner.
export const DEFAULT_SETTINGS = {
  'brand.theme': { primary: null, secondary: null, accent: null, configured: false },
  'brand.name': { en: 'BIFA Plus', ar: 'بيفا بلس' },
  'i18n.locales': ['en', 'ar'],
  'registration.paid_enabled': false,
  'streaming.enabled': true,
  'payments.enabled': false,
  'donations.page_enabled': false,        // hidden until the collecting entity, regulator permissions and channels are verified (V3 §29)
  'payments.currency': 'AED',
  'news.ai.enabled': true,               // still needs ANTHROPIC_API_KEY; headlines work without it
  'news.ai.model': 'claude-opus-5-5',
  'assistant.enabled': true,             // BIFA+ chat assistant; still needs ANTHROPIC_API_KEY on the server
  'assistant.model': 'claude-opus-5-6',
  'assistant.daily_limit': 2000,         // visitor messages per day, site-wide (cost guard)
  'news.ai.auto_publish_official': true,
  'news.ai.rumor_policy': 'review_queue',      // 'review_queue' | 'discard'
  'news.ai.min_sources_for_confirmed': 2,       // reliable (non-official) sources needed to treat a claim as confirmed
  'news.ai.poll_minutes': 10,
  'results.verification': 'admin',              // 'admin' | 'chief_referee' – who verifies before rankings update
  'notifications.max_per_hour': 6,
  'privacy.minor_age': 18,
  'privacy.retention_days_deleted_accounts': 30,
  'security.admin_mfa_required': true,
  'org.hosting_requires_grant': true,
};

export function getSetting(db, key) {
  const r = db.prepare('SELECT value FROM settings WHERE key=?').get(key);
  return r ? json(r.value) : DEFAULT_SETTINGS[key];
}

export function setSetting(db, key, value, userId) {
  db.prepare(`INSERT INTO settings(key,value,updated_by,updated_at) VALUES (?,?,?,datetime('now'))
              ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=excluded.updated_at`)
    .run(key, JSON.stringify(value), userId ?? null);
}

export function allSettings(db) {
  const out = { ...DEFAULT_SETTINGS };
  for (const r of db.prepare("SELECT key,value FROM settings WHERE key NOT LIKE 'secret.%'").all()) out[r.key] = json(r.value);
  return out;
}
