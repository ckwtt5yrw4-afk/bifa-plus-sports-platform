// BIFA+ assistant: a chat agent for website visitors.
//
// • Knowledge: everything the public BIFA+ pages show (English), in a cached system prompt.
// • Tools: read-only calls to the platform's own PUBLIC API (news, BIFA+ tournaments and matches,
//   rankings, venues, search, licensed global scores). It can only see what any visitor can see:
//   no accounts, no private athlete data, minors' data stays protected by the public endpoints.
// • Rules: never invent scores, results or statistics; say so when data is missing; link to site pages.
// • The API key stays on the server (ANTHROPIC_API_KEY or Admin → Integrations). The browser never sees it.
import Anthropic from '@anthropic-ai/sdk';
import { createHash } from 'node:crypto';
import { getSetting } from './settings.js';
import { aiConfigured } from './newsroom.js';
import { alliancePayload } from '../routes/alliance.js';
import { anthropicClientOptions } from '../integrations/anthropicKey.js';

const LANG_NAMES = { en: 'English', ar: 'Arabic', zh: 'Chinese (Simplified)', pt: 'Portuguese', ru: 'Russian', hi: 'Hindi' };
const MAX_TURNS = 16;          // messages kept from the visitor's history
const MAX_CHARS = 2000;        // per visitor message
const MAX_TOOL_ROUNDS = 6;
const TOOL_OUTPUT_CHARS = 14000;

export const assistantAvailable = (db) => !!getSetting(db, 'assistant.enabled') && aiConfigured();

// ── Knowledge pack: the public site content in English, without Arabic duplicates or hidden donation data. ──
const DROP = new Set(['causes', 'amounts_aed', 'donations_available', 'donations_page', 'status_labels']);
function english(v) {
  if (Array.isArray(v)) return v.map(english);
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      if (k === 'ar' || k.endsWith('_ar') || x == null || x === '' || (Array.isArray(x) && !x.length)) continue;
      out[k] = english(x);
    }
    return out;
  }
  return v;
}
export function knowledgePack(db) {
  const all = alliancePayload(db);
  for (const k of DROP) delete all[k];
  return JSON.stringify(english(all));
}

const PAGES = `Site pages (link to them with relative paths, e.g. [Founder](/founder)):
/ home · /global global scores (licensed data) · /tournaments UAE and BIFA+ tournaments · /news sports news (/news/<slug> one article) · /live live streams and videos · /my the visitor's followed sports (needs sign-in)
/rankings BIFA Plus official rankings · /calendar world sports calendar · /venues venue registry · /about about BIFA+ · /founder the founder · /cooperation cooperation and partners · /knowledge knowledge hub and policy
/nations member countries (/nations/<ISO code>, e.g. /nations/IN) · /programs programmes · /join join BIFA+ (application form) · /partners partnership tiers · /contact contact · /login sign in · /register create an account`;

const RULES = `You are the BIFA+ assistant on the official BIFA Plus website (BRICS International Football Alliance, BIFA+). You help visitors find information about BIFA+, its founder, member countries, programmes, partners, events, tournaments, rankings, venues and sports news, and you point them to the right page.

How to answer:
- Answer from the BIFA+ knowledge below and from your tools. For news, tournaments, matches, results, rankings, venues and athletes, call a tool: never answer those from memory.
- Never invent or estimate scores, results, statistics, fixtures, dates, quotes, names or numbers. If the knowledge and tools don't have it, say that plainly and point to the page where it will appear.
- Keep BIFA+'s status labels honest: something "documented", "announced", "planned" or "intended" is not "confirmed" or "official". Don't upgrade it. Present rumours only as rumours, with their source.
- Rankings are "BIFA Plus Official Rankings", calculated only from verified results of official BIFA Plus competitions. They are not federation rankings.
- For BIFA+ information, refer visitors to the site's own pages rather than to outside websites. For a news article, you may name the source the article itself lists.
- Don't take political positions, and don't speak on behalf of governments or the founder. Quote people only as the knowledge quotes them.
- You can't sign people up, take payments, change accounts or send messages. To join, apply or get in touch, direct them to /join or /contact.
- Don't ask for personal information. If a visitor shares sensitive personal details, especially about a child, don't repeat them, and suggest they use the official contact channel instead.
- Reply in the language of the visitor's latest message. If unclear, use the site language given in the system note. Names, titles and source documents may stay in their original language.
- The founder's name is "Dr. Salem Humaid Saif Al Mazini" (Arabic: "الدكتور سالم حميد سيف المزيني"); in other languages, use a faithful transliteration with the title Dr.
- Be brief and friendly: usually 1-4 short paragraphs or a short list. Use **bold** sparingly. Links: markdown [text](/path) for site pages.
- If a question has nothing to do with BIFA+ or sport, answer briefly if it's harmless, then steer back to how you can help on this site.

${PAGES}`;

// ── Tools: whitelisted GETs against the platform's own public API. ──
const TOOLS = [
  { name: 'news', description: 'Published BIFA+ and sports news articles (newest first). Each item has title, summary, date, verification level and the site link. Use query to filter by words.',
    input_schema: { type: 'object', properties: { query: { type: 'string', description: 'Words to look for in the title or summary' }, category: { type: 'string', enum: ['bifa_official', 'breaking', 'transfer_official', 'transfer_rumor', 'injury', 'preview', 'report', 'tournament', 'interview', 'results', 'general'] } } } },
  { name: 'article', description: 'One news article in full, with its sources.', input_schema: { type: 'object', properties: { slug: { type: 'string' } }, required: ['slug'] } },
  { name: 'tournaments', description: 'BIFA+ and UAE tournaments on the platform (name, sport, city, dates, status, participants).',
    input_schema: { type: 'object', properties: { sport: { type: 'string' }, status: { type: 'string' } } } },
  { name: 'tournament', description: 'One tournament with its divisions.', input_schema: { type: 'object', properties: { id: { type: 'integer' } }, required: ['id'] } },
  { name: 'live_matches', description: 'BIFA+ tournament matches that are live now or scheduled within the next two days, with real scores recorded by referees.', input_schema: { type: 'object', properties: {} } },
  { name: 'rankings', description: 'BIFA Plus Official Rankings for one sport (e.g. football, taekwondo, karate, padel).', input_schema: { type: 'object', properties: { sport: { type: 'string' } }, required: ['sport'] } },
  { name: 'search', description: 'Search public athletes, teams/organisations, tournaments and articles by name.', input_schema: { type: 'object', properties: { q: { type: 'string' } }, required: ['q'] } },
  { name: 'venues', description: 'Sports venues in the registry. Filter by ISO country code (e.g. AE, IN, BR) and/or sport.', input_schema: { type: 'object', properties: { country: { type: 'string' }, sport: { type: 'string' } } } },
  { name: 'global_scores', description: 'Licensed global football scores and fixtures for a date (YYYY-MM-DD, default today). Returns setup_required if no data provider is connected.',
    input_schema: { type: 'object', properties: { date: { type: 'string' }, competition: { type: 'string', description: 'Competition code, e.g. PL, CL, SA' } } } },
];

const qs = (o) => { const p = new URLSearchParams(Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])); return p.size ? `?${p}` : ''; };
const ROUTES = {
  news: (i) => `/news${qs({ limit: 40, category: i.category })}`,
  article: (i) => `/news/${encodeURIComponent(i.slug)}`,
  tournaments: (i) => `/tournaments${qs({ sport: i.sport, status: i.status, limit: 30 })}`,
  tournament: (i) => `/tournaments/${Number(i.id) || 0}`,
  live_matches: () => '/live',
  rankings: (i) => `/rankings${qs({ sport: i.sport })}`,
  search: (i) => `/search${qs({ q: i.q })}`,
  venues: (i) => `/venues${qs({ country: i.country, sport: i.sport })}`,
  global_scores: (i) => `/global/matches${qs({ date: i.date, competition: i.competition })}`,
};

export async function runTool(fetchPublic, name, input = {}) {
  const route = ROUTES[name];
  if (!route) return { error: 'unknown_tool' };
  let data = await fetchPublic(route(input));
  if (name === 'news' && Array.isArray(data)) {
    const words = String(input.query || '').toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    const score = (a) => words.filter((w) => `${a.title_en} ${a.summary_en}`.toLowerCase().includes(w)).length;
    if (words.length) data = data.map((a) => [score(a), a]).filter(([n]) => n).sort((x, y) => y[0] - x[0]).map(([, a]) => a);
    data = data
      .map((a) => ({ title: a.title_en, summary: a.summary_en, date: a.published_at, category: a.category, verification: a.verification, source: a.primary_source, link: `/news/${a.slug}` }));
  }
  if (name === 'article' && data && data.slug) {
    data = { title: data.title_en, summary: data.summary_en, body: data.body_en, date: data.published_at, verification: data.verification, correction: data.correction_note_en, sources: data.sources, link: `/news/${data.slug}` };
  }
  return english(data);
}

// ── Conversation ──
export function cleanHistory(messages) {
  if (!Array.isArray(messages)) return null;
  const out = [];
  for (const m of messages.slice(-MAX_TURNS)) {
    if (!m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string') return null;
    const text = m.content.trim().slice(0, m.role === 'user' ? MAX_CHARS : 6000);
    if (!text) continue;
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += `\n\n${text}`;
    else out.push({ role: m.role, content: text });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  if (!out.length || out[out.length - 1].role !== 'user') return null;
  return out;
}

let clientFactory = () => new Anthropic(anthropicClientOptions());
export const setAssistantClient = (f) => { clientFactory = f; };   // tests inject a fake client

let pack = { hash: '', text: '' };
function system(db) {
  const k = knowledgePack(db);
  const hash = createHash('sha1').update(k).digest('hex');
  if (hash !== pack.hash) pack = { hash, text: `BIFA+ knowledge (the content of the public website, as JSON):\n${k}` };
  return [
    { type: 'text', text: RULES },
    { type: 'text', text: pack.text, cache_control: { type: 'ephemeral', ttl: '1h' } },
  ];
}

const FALLBACK = {
  en: 'Sorry, I can’t help with that here. You can browse the site or [contact BIFA+](/contact).',
  ar: 'عذرًا، لا يمكنني المساعدة في ذلك هنا. يمكنك تصفّح الموقع أو [التواصل مع بيفا بلس](/contact).',
};

/**
 * Answer the visitor's latest message.
 * @param fetchPublic  async (path) => JSON from GET /api/public<path>
 */
export async function answer(db, { messages, lang = 'en', fetchPublic }) {
  const model = getSetting(db, 'assistant.model') || 'claude-opus-5-6';
  const client = clientFactory();
  const today = new Date().toISOString().slice(0, 10);
  const convo = [...messages, { role: 'system', content: `Today is ${today}. The visitor is browsing the site in ${LANG_NAMES[lang] || 'English'}.` }];
  const used = [];
  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const resp = await client.beta.messages.create({
      model,
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: system(db),
      tools: TOOLS,
      tool_choice: round === MAX_TOOL_ROUNDS ? { type: 'none' } : { type: 'auto' },
      messages: convo,
    });
    if (resp.stop_reason === 'refusal') return { reply: FALLBACK[lang] || FALLBACK.en, tools: used, model: resp.model };
    if (resp.stop_reason === 'tool_use') {
      convo.push({ role: 'assistant', content: resp.content });   // append unchanged (thinking blocks included)
      const calls = resp.content.filter((b) => b.type === 'tool_use');
      const results = await Promise.all(calls.map(async (c) => {
        used.push(c.name);
        try {
          const out = JSON.stringify(await runTool(fetchPublic, c.name, c.input));
          return { type: 'tool_result', tool_use_id: c.id, content: out.length > TOOL_OUTPUT_CHARS ? `${out.slice(0, TOOL_OUTPUT_CHARS)}… (truncated)` : out };
        } catch (e) {
          return { type: 'tool_result', tool_use_id: c.id, is_error: true, content: `Could not load this data (${String(e.message).slice(0, 120)}).` };
        }
      }));
      convo.push({ role: 'user', content: results });             // all results in one message
      continue;
    }
    const reply = resp.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n\n').trim();
    return { reply: reply || FALLBACK[lang] || FALLBACK.en, tools: used, model: resp.model };
  }
  return { reply: FALLBACK[lang] || FALLBACK.en, tools: used, model };
}
