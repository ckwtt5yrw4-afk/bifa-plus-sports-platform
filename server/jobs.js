// Background processing: news monitoring, AI processing, broadcast reminders, retention, backups.
// Single-process scheduler; in a multi-node deployment run exactly one worker (`WORKER=1`) or move to BullMQ/SQS.
import fs from 'node:fs';
import path from 'node:path';
import { pollSources, processClusters } from './services/newsroom.js';
import { getSetting } from './services/settings.js';
import { publish } from './realtime.js';
import { notify, followersOf } from './services/notifications.js';

const log = (...a) => console.log(new Date().toISOString(), '[jobs]', ...a);

export function startJobs(db, { backupDir = process.env.BACKUP_DIR || 'data/backups' } = {}) {
  const timers = [];
  const every = (ms, name, fn) => {
    let running = false;
    const run = async () => {
      if (running) return;
      running = true;
      try { await fn(); } catch (e) { log(name, 'failed:', e.message); } finally { running = false; }
    };
    timers.push(setInterval(run, ms));
    return run;
  };

  // 24/7 newsroom: poll feeds and process clusters at the configured cadence.
  let lastNews = 0;
  const news = every(60e3, 'news', async () => {
    const mins = getSetting(db, 'news.ai.poll_minutes') || 10;
    if (Date.now() - lastNews < mins * 60e3) return;
    lastNews = Date.now();
    if (!db.prepare('SELECT 1 FROM news_sources WHERE active=1').get()) return;
    const p = await pollSources(db);
    if (p.added) publish('news', 'headlines', { added: p.added });
    const r = await processClusters(db);
    log('news', JSON.stringify({ ...p, ...r }));
  });
  timers.push(setTimeout(news, 5000)); // first check shortly after start-up, then on the poll interval

  // Upcoming broadcast + match reminders (15 min ahead), de-duplicated by key.
  every(60e3, 'reminders', () => {
    for (const s of db.prepare("SELECT id, title, tournament_id FROM streams WHERE status='scheduled' AND scheduled_at BETWEEN datetime('now') AND datetime('now','+15 minutes')").all()) {
      if (s.tournament_id) notify(db, followersOf(db, [['tournament', s.tournament_id]]), { type: 'broadcast_upcoming', dedupeKey: `stream-soon:${s.id}`, title: `Starting soon: ${s.title}`, link: `/live/${s.id}` });
    }
  });

  // Retention: purge expired sessions, old read notifications, processed raw news items.
  every(3600e3, 'retention', () => {
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
    db.prepare("DELETE FROM notifications WHERE read_at IS NOT NULL AND created_at < datetime('now','-90 days')").run();
    db.prepare("DELETE FROM news_items WHERE processed=1 AND created_at < datetime('now','-30 days') AND id NOT IN (SELECT news_item_id FROM article_sources WHERE news_item_id IS NOT NULL)").run();
    db.prepare("UPDATE news_items SET processed=1 WHERE processed=0 AND created_at < datetime('now','-3 days')").run();
  });

  // Automated backups: consistent online snapshot (VACUUM INTO), keep the last 14.
  const backup = every(6 * 3600e3, 'backup', () => {
    if (process.env.DATABASE_FILE === ':memory:') return;
    fs.mkdirSync(backupDir, { recursive: true });
    const file = path.join(backupDir, `bifa-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
    db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    const files = fs.readdirSync(backupDir).filter((f) => f.endsWith('.db')).sort();
    for (const f of files.slice(0, -14)) fs.unlinkSync(path.join(backupDir, f));
    log('backup written', file);
  });
  if (process.env.BACKUP_ON_START === '1') backup();

  return () => timers.forEach(clearInterval);
}
