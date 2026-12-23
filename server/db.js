import { seedNewsSources } from './services/newsSources.js';
import { seedOfficialNews } from './services/officialNews.js';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPORTS } from './services/sportsConfig.js';
import { DEFAULT_SETTINGS } from './services/settings.js';
import { NATIONS, FACILITIES, CALENDAR } from './services/allianceData.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export function openDb(file = process.env.DATABASE_FILE || path.join(here, '..', 'data', 'bifa.db')) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  migrate(db);
  seedReference(db);
  return db;
}

function migrate(db) {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT DEFAULT (datetime(\'now\')))');
  const dir = path.join(here, 'migrations');
  const done = new Set(db.prepare('SELECT name FROM schema_migrations').all().map((r) => r.name));
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    db.exec('BEGIN');
    try {
      db.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
      db.prepare('INSERT INTO schema_migrations(name) VALUES (?)').run(f);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw new Error(`Migration ${f} failed: ${e.message}`);
    }
  }
}

// Reference/configuration data only (sport rule sets, default settings). No fake production data.
function seedReference(db) {
  seedNewsSources(db);
  const ins = db.prepare(`INSERT OR IGNORE INTO sports(code,name_en,name_ar,kind,scoring_engine,config,ranking_config)
                          VALUES (?,?,?,?,?,?,?)`);
  for (const s of SPORTS) ins.run(s.code, s.name_en, s.name_ar, s.kind, s.engine, JSON.stringify(s.config), JSON.stringify(s.ranking));
  // Alliance reference data (member nations, real venues, real calendar). Idempotent; never overwrites admin edits.
  const nat = db.prepare('INSERT OR IGNORE INTO nations(code,name_en,name_ar,flag,color,region,sort) VALUES (?,?,?,?,?,?,?)');
  NATIONS.forEach((n, i) => nat.run(n.code, n.name_en, n.name_ar, n.flag, n.color, n.region, i));
  const ven = db.prepare('INSERT OR IGNORE INTO venues(name,city,country,capacity,kind,sports,reference) VALUES (?,?,?,?,?,?,1)');
  for (const f of FACILITIES) ven.run(f.name, f.city, f.country, f.capacity || null, f.kind, JSON.stringify([f.sport]));
  const cal = db.prepare('INSERT OR IGNORE INTO calendar_events(country,title,title_ar,sport,venue,dates,status,sort) VALUES (?,?,?,?,?,?,?,?)');
  CALENDAR.forEach((c, i) => cal.run(c.country, c.title, c.title_ar, c.sport, c.venue, c.dates, c.status, i));
  const set = db.prepare('INSERT OR IGNORE INTO settings(key,value) VALUES (?,?)');
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) set.run(k, JSON.stringify(v));
  seedOfficialNews(db); // BIFA official news, with sources (inserted once; newsroom edits are kept)
}

/** Run fn inside a transaction. */
export function tx(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export const json = (s, fallback = null) => {
  if (s == null) return fallback;
  try { return JSON.parse(s); } catch { return fallback; }
};
