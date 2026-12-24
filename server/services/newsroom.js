// AI newsroom: monitor licensed/permitted feeds → detect → cluster duplicates → verify by source trust
// → generate ORIGINAL bilingual summaries (never reproduce source text) → publish or queue → notify.
//
// Publishing rules (enforced in code, not left to the model):
//   • 'official' source in the cluster                         → verification=official   → auto-publish (if enabled)
//   • ≥ N independent reliable sources (setting)               → verification=confirmed  → auto-publish (if enabled)
//   • rumor-trust source, or model flags claim as speculative  → verification=rumor      → review queue or discard (setting)
//   • anything else                                            → verification=unverified → review queue
//   • A transfer is only ever labelled `transfer_official` when verification is official/confirmed.
//   • BIFA Plus official/tournament announcements are never auto-published.
import Anthropic from '@anthropic-ai/sdk';
import { anthropicKeySource, anthropicClientOptions } from '../integrations/anthropicKey.js';
import { XMLParser } from 'fast-xml-parser';
import { json, tx } from '../db.js';
import { getSetting } from './settings.js';
import { notify, followersOf } from './notifications.js';
import { publish } from '../realtime.js';
import { slugify } from '../http.js';

const STOP = new Set('the a an of to in on for and or with at by from is are was were be as after over vs v his her their its new says said report reports'.split(' '));
export function fingerprint(title) {
  return [...new Set(String(title).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)))].sort().join(' ');
}
export function similarity(f1, f2) {
  const a = new Set(f1.split(' ')), b = new Set(f2.split(' '));
  const inter = [...a].filter((x) => b.has(x)).length;
  return inter / (a.size + b.size - inter || 1);
}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', processEntities: true, htmlEntities: true, parseTagValue: false, trimValues: true });
// Inline HTML inside a title/description (e.g. "Big <b>win</b>") parses into nested objects: flatten them back to text.
const text = (v) => (v == null ? '' : Array.isArray(v) ? v.map(text).join(' ')
  : typeof v === 'object' ? [v['#text'], ...Object.entries(v).filter(([k]) => k !== '#text' && !k.startsWith('@')).map(([, x]) => text(x))].filter(Boolean).join(' ') : String(v));
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
  return ENT[e.toLowerCase()] ?? m;
});
// Stop-node values arrive raw: unwrap CDATA, decode entities, then drop any HTML tags.
const strip = (s) => decode(text(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export function parseFeed(xml) {
  const doc = parser.parse(xml);
  const items = doc.rss?.channel?.item ?? doc.feed?.entry ?? [];
  return (Array.isArray(items) ? items : [items]).map((it) => {
    const link = typeof it.link === 'object' ? (Array.isArray(it.link) ? it.link[0]['@href'] : it.link['@href']) : it.link;
    return {
      guid: text(it.guid || it.id || link).slice(0, 500),
      url: String(link || '').slice(0, 1000),
      title: strip(it.title).slice(0, 300),
      excerpt: strip(it.description || it.summary).slice(0, 280), // short excerpt only, for classification
      published_at: it.pubDate || it.published || it.updated || null,
    };
  }).filter((i) => i.title && i.url);
}

export async function pollSources(db, { fetchImpl = fetch } = {}) {
  const sources = db.prepare('SELECT * FROM news_sources WHERE active=1').all();
  let added = 0;
  for (const src of sources) {
    try {
      const r = await fetchImpl(src.url, { headers: { 'User-Agent': 'BIFAPlusNewsMonitor/1.0' }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const items = parseFeed(await r.text());
      added += ingestItems(db, src, items);
      db.prepare("UPDATE news_sources SET last_polled_at=datetime('now'), last_error=NULL WHERE id=?").run(src.id);
    } catch (e) {
      db.prepare("UPDATE news_sources SET last_polled_at=datetime('now'), last_error=? WHERE id=?").run(String(e.message).slice(0, 300), src.id);
    }
  }
  return { sources: sources.length, added };
}

export function ingestItems(db, src, items) {
  let added = 0;
  const recent = db.prepare("SELECT id, fingerprint, cluster_id FROM news_items WHERE created_at > datetime('now','-2 days')").all();
  const ins = db.prepare('INSERT OR IGNORE INTO news_items(source_id,guid,url,title,excerpt,published_at,fingerprint,cluster_id) VALUES (?,?,?,?,?,?,?,?)');
  for (const it of items) {
    const fp = fingerprint(it.title);
    let cluster = null;
    for (const r of recent) if (similarity(fp, r.fingerprint) >= 0.5) { cluster = r.cluster_id ?? r.id; break; }
    const when = it.published_at ? new Date(it.published_at) : null;
    const iso = when && !Number.isNaN(when.getTime()) ? when.toISOString() : null;
    const res = ins.run(src.id, it.guid, it.url, it.title, it.excerpt ?? null, iso, fp, cluster);
    if (res.changes) {
      const id = Number(res.lastInsertRowid);
      if (!cluster) db.prepare('UPDATE news_items SET cluster_id=? WHERE id=?').run(id, id);
      recent.push({ id, fingerprint: fp, cluster_id: cluster ?? id });
      added++;
      db.prepare('INSERT INTO editorial_log(action,details) VALUES (?,?)').run('detected', JSON.stringify({ item: id, source: src.name, title: it.title }));
    }
  }
  return added;
}

/** Deterministic verification from source trust levels (the model cannot upgrade this). */
export function verificationFor(sources, minReliable, modelSaysSpeculative) {
  if (sources.some((s) => s.trust_level === 'official')) return 'official';
  const reliable = new Set(sources.filter((s) => s.trust_level === 'reliable').map((s) => s.id));
  if (modelSaysSpeculative || sources.every((s) => s.trust_level === 'rumor')) return 'rumor';
  if (reliable.size >= minReliable) return 'confirmed';
  return 'unverified';
}

const CATEGORIES = ['breaking', 'transfer_official', 'transfer_rumor', 'injury', 'preview', 'report', 'interview', 'results', 'general'];
const SUMMARY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['category', 'sport', 'speculative', 'title_en', 'title_ar', 'summary_en', 'summary_ar', 'tags'],
  properties: {
    category: { type: 'string', enum: CATEGORIES },
    sport: { type: 'string' },
    speculative: { type: 'boolean', description: 'true if the reports describe rumours, interest, talks, or unconfirmed claims' },
    title_en: { type: 'string' },
    title_ar: { type: 'string' },
    summary_en: { type: 'string' },
    summary_ar: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
  },
};

const SYSTEM = `You are the BIFA Plus sports newsroom assistant. You receive headlines and short excerpts from licensed news feeds that report the same story.
Write an ORIGINAL, neutral, factual summary in English and in Modern Standard Arabic (2–4 sentences each) using only facts present in the inputs. Do not copy sentences from the inputs, do not invent quotes, scores, fees or dates.
Classify the category and the sport (use one of: football, tennis, cricket, basketball, volleyball, taekwondo, karate, kickboxing, boxing, mma, judo, wrestling, swimming, athletics, padel, table_tennis, handball, jiu_jitsu, other).
Set speculative=true whenever the reports describe rumours, interest, negotiations, "close to", "set to", or anything not yet formally announced. Never present speculation as fact; phrase speculative summaries with attribution ("According to …, reports suggest …").
Tags: lowercase entity names (clubs, athletes, competitions) useful for personalisation.`;

export async function summarise(db, items) {
  const model = getSetting(db, 'news.ai.model') || 'claude-opus-5-5';
  const client = new Anthropic(anthropicClientOptions());
  const input = items.map((i, n) => `[${n + 1}] Source: ${i.source_name} (${i.trust_level})\nHeadline: ${i.title}\nExcerpt: ${i.excerpt || '—'}\nURL: ${i.url}`).join('\n\n');
  const resp = await client.beta.messages.create({
    model,
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SUMMARY_SCHEMA } },
    system: SYSTEM,
    messages: [{ role: 'user', content: input }],
  });
  if (resp.stop_reason === 'refusal') throw new Error('model_refused');
  const block = resp.content.find((b) => b.type === 'text');
  if (!block) throw new Error('no_text_output');
  return { ...JSON.parse(block.text), model: resp.model };
}

export const aiConfigured = () => !!anthropicKeySource();

/** Process detected clusters. `summariser` is injectable for tests. */
export async function processClusters(db, { summariser = summarise } = {}) {
  if (!getSetting(db, 'news.ai.enabled')) return { skipped: 'ai_disabled' };
  if (summariser === summarise && !aiConfigured()) return { skipped: 'ai_not_configured' };
  const minReliable = getSetting(db, 'news.ai.min_sources_for_confirmed') ?? 2;
  const autoPublish = !!getSetting(db, 'news.ai.auto_publish_official');
  const rumorPolicy = getSetting(db, 'news.ai.rumor_policy') || 'review_queue';
  const clusters = db.prepare('SELECT DISTINCT cluster_id FROM news_items WHERE processed=0 LIMIT 20').all().map((r) => r.cluster_id);
  const out = { published: 0, queued: 0, discarded: 0, updated: 0, errors: 0 };
  for (const cid of clusters) {
    const items = db.prepare(`SELECT i.*, s.name source_name, s.trust_level, s.id source_id FROM news_items i JOIN news_sources s ON s.id=i.source_id WHERE i.cluster_id=?`).all(cid);
    let ai;
    try {
      ai = await summariser(db, items);
    } catch (e) {
      out.errors++;
      db.prepare('INSERT INTO editorial_log(action,details) VALUES (?,?)').run('ai_error', JSON.stringify({ cluster: cid, error: String(e.message).slice(0, 300) }));
      continue;
    }
    const sources = items.map((i) => ({ id: i.source_id, trust_level: i.trust_level }));
    const verification = verificationFor(sources, minReliable, ai.speculative);
    let category = ai.category;
    if (category === 'transfer_official' && !['official', 'confirmed'].includes(verification)) category = 'transfer_rumor';
    if (category === 'transfer_rumor' && ['official', 'confirmed'].includes(verification) && !ai.speculative) category = 'transfer_official';
    const sport = db.prepare('SELECT code FROM sports WHERE code=?').get(ai.sport)?.code ?? null;
    const canAuto = autoPublish && ['official', 'confirmed'].includes(verification);
    const existing = db.prepare('SELECT * FROM articles WHERE cluster_id=?').get(cid);

    tx(db, () => {
      if (existing) {
        // Story developed: update in place, label the change clearly.
        const upgraded = existing.verification !== verification;
        db.prepare(`UPDATE articles SET summary_en=?, summary_ar=?, verification=?, category=?, updated_at=datetime('now'),
                      correction_note_en=COALESCE(?, correction_note_en), correction_note_ar=COALESCE(?, correction_note_ar), corrected_at=CASE WHEN ? THEN datetime('now') ELSE corrected_at END,
                      status=CASE WHEN status='review' AND ? THEN 'published' ELSE status END,
                      published_at=CASE WHEN status='review' AND ? THEN datetime('now') ELSE published_at END WHERE id=?`)
          .run(ai.summary_en, ai.summary_ar, verification, category,
            upgraded ? `Updated: status changed from ${existing.verification} to ${verification} as new sources reported.` : null,
            upgraded ? `تحديث: تغيّرت حالة الخبر من ${existing.verification} إلى ${verification} بعد ورود مصادر جديدة.` : null,
            upgraded ? 1 : 0, canAuto ? 1 : 0, canAuto ? 1 : 0, existing.id);
        addSources(db, existing.id, items);
        db.prepare('INSERT INTO editorial_log(article_id,action,details) VALUES (?,?,?)').run(existing.id, upgraded ? 'corrected' : 'updated', JSON.stringify({ verification }));
        out.updated++;
      } else if (verification === 'rumor' && rumorPolicy === 'discard') {
        db.prepare('INSERT INTO editorial_log(action,details) VALUES (?,?)').run('discarded_rumor', JSON.stringify({ cluster: cid, title: ai.title_en }));
        out.discarded++;
      } else {
        const status = canAuto ? 'published' : 'review';
        const r = db.prepare(`INSERT INTO articles(slug,category,sport,title_en,title_ar,summary_en,summary_ar,verification,status,origin,cluster_id,tags,ai_model,published_at)
                              VALUES (?,?,?,?,?,?,?,?,?,'ai',?,?,?,?)`)
          .run(`${slugify(ai.title_en)}-${cid}`, category, sport, ai.title_en, ai.title_ar, ai.summary_en, ai.summary_ar, verification, status, cid, JSON.stringify(ai.tags.slice(0, 15)), ai.model, status === 'published' ? new Date().toISOString() : null);
        const aid = Number(r.lastInsertRowid);
        addSources(db, aid, items);
        db.prepare('INSERT INTO editorial_log(article_id,action,details) VALUES (?,?,?)').run(aid, status === 'published' ? 'auto_published' : 'queued', JSON.stringify({ verification, category, sources: items.length }));
        if (status === 'published') { out.published++; announceArticle(db, aid); } else out.queued++;
      }
      db.prepare('UPDATE news_items SET processed=1 WHERE cluster_id=?').run(cid);
    });
  }
  return out;
}

function addSources(db, articleId, items) {
  const have = new Set(db.prepare('SELECT url FROM article_sources WHERE article_id=?').all(articleId).map((r) => r.url));
  const ins = db.prepare('INSERT INTO article_sources(article_id,news_item_id,source_name,url,is_primary) VALUES (?,?,?,?,?)');
  const trustRank = { official: 0, reliable: 1, aggregator: 2, rumor: 3 };
  const sorted = [...items].sort((a, b) => trustRank[a.trust_level] - trustRank[b.trust_level] || String(a.published_at).localeCompare(String(b.published_at)));
  sorted.forEach((i, n) => { if (!have.has(i.url)) ins.run(articleId, i.id, i.source_name, i.url, n === 0 && have.size === 0 ? 1 : 0); });
}

export function announceArticle(db, articleId) {
  const a = db.prepare('SELECT * FROM articles WHERE id=?').get(articleId);
  if (!a || a.status !== 'published') return;
  publish('news', 'article', { id: a.id, slug: a.slug, title_en: a.title_en, title_ar: a.title_ar, category: a.category });
  const major = ['breaking', 'transfer_official', 'bifa_official', 'tournament'].includes(a.category);
  const pairs = [];
  if (a.sport) pairs.push(['sport', a.sport]);
  for (const t of json(a.tags, [])) pairs.push(['ext_team', t], ['athlete', t]);
  if (!pairs.length || !major) return major; // only major stories trigger push; the rest shape the feed
  notify(db, followersOf(db, pairs), {
    type: a.category === 'transfer_official' ? 'official_transfer' : 'major_news',
    dedupeKey: `article:${a.cluster_id ?? a.id}`,
    title: a.title_en,
    body: a.summary_en.slice(0, 140),
    link: `/news/${a.slug}`,
  });
  return major;
}
