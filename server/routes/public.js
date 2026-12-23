// Public, read-only API (no account needed): scores, fixtures, brackets, rankings, news, streams.
import { Router } from 'express';
import { h, HttpError, paginate, rateLimit } from '../http.js';
import { json } from '../db.js';
import { allSettings, getSetting } from '../services/settings.js';
import { answer, assistantAvailable, cleanHistory } from '../services/assistant.js';
import * as T from '../services/tournament.js';
import { engineFor } from '../services/scoring.js';
import { coverage, providerFor, PROVIDERS } from '../integrations/sportsData.js';

export const ageOn = (dob, on = new Date()) => {
  const d = new Date(dob);
  let a = on.getFullYear() - d.getFullYear();
  if (on < new Date(on.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a;
};
const ageCategory = (age) => (age < 12 ? 'U12' : age < 15 ? 'Cadet (12–14)' : age < 18 ? 'Junior (15–17)' : age < 21 ? 'U21' : age >= 35 ? 'Masters' : 'Senior');

/** Public athlete view: never exposes DOB, identity hash, documents or contact details. Minors get reduced exposure. */
export function publicAthlete(a, minorAge = 18) {
  const age = ageOn(a.date_of_birth);
  const minor = age < minorAge;
  const showFull = !!a.public_profile && !minor; // minors: initial only, no photo/weight
  return {
    id: a.id, athlete_code: a.athlete_code,
    name: showFull ? `${a.first_name} ${a.last_name}` : `${a.first_name} ${a.last_name[0]}.`,
    name_ar: showFull ? a.name_ar : null,
    gender: a.gender, sport: a.primary_sport, organization: a.org_name ?? null, organization_id: a.organization_id,
    age_category: ageCategory(age), weight_kg: minor ? null : a.weight_kg, belt: a.belt, skill_level: a.skill_level,
    photo: showFull && !minor ? a.photo_path : null, minor,
  };
}

export default function publicRoutes(db) {
  const r = Router();

  r.get('/config', (req, res) => {
    const s = allSettings(db);
    const logo = db.prepare("SELECT id, kind FROM brand_assets WHERE approved=1 ORDER BY id DESC").all();
    res.json({
      // Official BIFA logo files ship in /img/brand; an admin-uploaded, approved asset overrides them.
      assets: {
        on_dark: logo.find((l) => l.kind === 'logo_dark') ? `/api/public/brand/${logo.find((l) => l.kind === 'logo_dark').id}` : '/img/brand/bifa-logo-white.png',
        on_light: logo.find((l) => l.kind === 'logo') ? `/api/public/brand/${logo.find((l) => l.kind === 'logo').id}` : '/img/brand/bifa-logo-black.png',
        word_on_dark: '/img/brand/bifa-word-white.png', word_on_light: '/img/brand/bifa-word-black.png',
        mark_on_dark: '/img/brand/bifa-star-white.png', mark_on_light: '/img/brand/bifa-star-black.png',
      },
      brand: { name: s['brand.name'], theme: s['brand.theme'], logo: logo.find((l) => l.kind === 'logo') ? `/api/public/brand/${logo.find((l) => l.kind === 'logo').id}` : null, logo_dark: logo.find((l) => l.kind === 'logo_dark') ? `/api/public/brand/${logo.find((l) => l.kind === 'logo_dark').id}` : null },
      locales: s['i18n.locales'],
      features: { assistant: assistantAvailable(db), donations_page: !!s['donations.page_enabled'], streaming: s['streaming.enabled'], payments: s['payments.enabled'], paid_registration: s['registration.paid_enabled'] },
      currency: s['payments.currency'],
    });
  });
  r.get('/brand/:id', h((req, res) => {
    const a = db.prepare('SELECT * FROM brand_assets WHERE id=? AND approved=1').get(req.params.id);
    if (!a) throw new HttpError(404, 'not_found');
    res.type(a.mime).sendFile(a.file_path, { maxAge: '7d' });
  }));

  // Real platform counters + next official tournament (for the home page).
  r.get('/stats', (req, res) => {
    const n = (sql) => db.prepare(sql).get().n;
    res.json({
      tournaments: n("SELECT COUNT(*) n FROM tournaments WHERE status NOT IN ('draft','cancelled')"),
      athletes: n("SELECT COUNT(*) n FROM athletes WHERE status='active'"),
      organizations: n("SELECT COUNT(*) n FROM organizations WHERE status='approved'"),
      sports: n('SELECT COUNT(*) n FROM sports WHERE active=1'),
      live: n("SELECT COUNT(*) n FROM matches m JOIN divisions d ON d.id=m.division_id WHERE d.draw_status='published' AND m.status IN ('live','paused')"),
      next: db.prepare(`SELECT t.id,t.name,t.name_ar,t.sport,t.starts_on,t.ends_on,t.city,t.status,v.name venue,
            (SELECT COUNT(*) FROM registrations r JOIN divisions d ON d.id=r.division_id WHERE d.tournament_id=t.id AND r.status='approved') participants,
            (SELECT COUNT(*) FROM divisions WHERE tournament_id=t.id) divisions
          FROM tournaments t LEFT JOIN venues v ON v.id=t.venue_id WHERE t.status NOT IN ('draft','cancelled','completed') AND t.ends_on >= date('now')
          ORDER BY t.starts_on LIMIT 1`).get() || null,
    });
  });

  r.get('/sports', (req, res) => {
    res.json(db.prepare('SELECT code,name_en,name_ar,kind,scoring_engine,config,ranking_config FROM sports WHERE active=1 ORDER BY name_en').all()
      .map((s) => ({ ...s, config: json(s.config), ranking_config: json(s.ranking_config) })));
  });

  // ── UAE / BIFA+ tournaments ──
  const PUBLIC_T = "status NOT IN ('draft','cancelled')";
  r.get('/tournaments', h((req, res) => {
    const { limit, offset } = paginate(req);
    const where = [PUBLIC_T];
    const args = [];
    if (req.query.sport) { where.push('t.sport=?'); args.push(req.query.sport); }
    if (req.query.status) { where.push('t.status=?'); args.push(req.query.status); }
    if (req.query.country) { where.push('t.country=?'); args.push(req.query.country); }
    res.json(db.prepare(`SELECT t.id,t.slug,t.name,t.name_ar,t.sport,t.city,t.country,t.starts_on,t.ends_on,t.registration_opens,t.registration_closes,t.status,t.is_official,
        v.name venue, (SELECT COUNT(*) FROM divisions WHERE tournament_id=t.id) divisions,
        (SELECT COUNT(*) FROM registrations r JOIN divisions d ON d.id=r.division_id WHERE d.tournament_id=t.id AND r.status='approved') participants
      FROM tournaments t LEFT JOIN venues v ON v.id=t.venue_id WHERE ${where.join(' AND ')} ORDER BY t.starts_on DESC LIMIT ? OFFSET ?`).all(...args, limit, offset));
  }));

  r.get('/tournaments/:id', h((req, res) => {
    const t = db.prepare(`SELECT t.*, v.name venue, v.address venue_address FROM tournaments t LEFT JOIN venues v ON v.id=t.venue_id WHERE (t.id=? OR t.slug=?) AND ${PUBLIC_T}`).get(req.params.id, req.params.id);
    if (!t) throw new HttpError(404, 'tournament_not_found');
    delete t.created_by;
    const divisions = db.prepare(`SELECT id,name,name_ar,participant_type,gender,age_min,age_max,weight_min,weight_max,belt_levels,max_participants,format,draw_status,
        (SELECT COUNT(*) FROM registrations WHERE division_id=d.id AND status='approved') participants FROM divisions d WHERE tournament_id=? ORDER BY name`).all(t.id)
      .map((d) => ({ ...d, belt_levels: json(d.belt_levels) }));
    const areas = db.prepare('SELECT id,name,kind FROM competition_areas WHERE tournament_id=?').all(t.id);
    const announcements = db.prepare("SELECT id,title_en,title_ar,body_en,body_ar,published_at FROM announcements WHERE tournament_id=? AND status='published' ORDER BY published_at DESC").all(t.id);
    const streams = db.prepare("SELECT id,title,title_ar,kind,status,access,area_id,match_id,scheduled_at FROM streams WHERE tournament_id=? AND status<>'cancelled'").all(t.id);
    res.json({ ...t, divisions, areas, announcements, streams });
  }));

  // Bracket / groups / heats – only once the draw is published.
  r.get('/divisions/:id', h((req, res) => {
    const d = T.getDivision(db, req.params.id);
    if (d.draw_status !== 'published' && !['super_admin', 'admin'].includes(req.user?.role)) {
      return res.json({ division: { id: d.id, name: d.name, draw_status: d.draw_status }, matches: [], published: false });
    }
    const sport = T.getSport(db, d.sport);
    const matches = db.prepare(`SELECT m.id,m.stage,m.group_label,m.round,m.position,m.reg_a,m.reg_b,m.is_bye,m.next_match_id,m.status,m.winner_reg,m.result_summary,m.scheduled_at,m.state,
          a.name area FROM matches m LEFT JOIN competition_areas a ON a.id=m.area_id WHERE m.division_id=? ORDER BY m.stage, m.round, m.position`).all(d.id)
      .map((m) => matchView(db, m, sport));
    const placements = db.prepare('SELECT registration_id, place, medal FROM placements WHERE division_id=? ORDER BY place').all(d.id)
      .map((p) => ({ ...p, name: T.participantName(db, p.registration_id) }));
    res.json({ division: { ...d, format_config: d.format_config }, sport: { code: sport.code, engine: sport.scoring_engine }, matches, placements, standings: d.format === 'groups_knockout' || d.format === 'round_robin' ? T.standings(db, d.id) : null, published: true });
  }));

  r.get('/matches/:id', h((req, res) => {
    const m = db.prepare(`SELECT m.*, d.name division, d.draw_status, d.tournament_id, t.name tournament, t.sport, a.name area FROM matches m JOIN divisions d ON d.id=m.division_id
        JOIN tournaments t ON t.id=d.tournament_id LEFT JOIN competition_areas a ON a.id=m.area_id WHERE m.id=?`).get(req.params.id);
    if (!m || (m.draw_status !== 'published' && !['super_admin', 'admin', 'referee'].includes(req.user?.role))) throw new HttpError(404, 'match_not_found');
    const sport = T.getSport(db, m.sport);
    const stream = db.prepare("SELECT id,title,status,access FROM streams WHERE (match_id=? OR (area_id=? AND status='live')) AND status<>'cancelled' ORDER BY match_id DESC LIMIT 1").get(m.id, m.area_id ?? -1);
    res.json({ ...matchView(db, m, sport), division: m.division, division_id: m.division_id, tournament: m.tournament, tournament_id: m.tournament_id, sport: sport.code, engine: sport.scoring_engine, sport_config: sport.config, version: m.state_version, stream });
  }));

  r.get('/live', h((req, res) => {
    const rows = db.prepare(`SELECT m.id,m.status,m.state,m.reg_a,m.reg_b,m.result_summary,m.stage,m.group_label,m.round,m.position,m.winner_reg,m.scheduled_at,m.is_bye,m.next_match_id,
        d.name division, t.id tournament_id, t.name tournament, t.sport, a.name area
      FROM matches m JOIN divisions d ON d.id=m.division_id JOIN tournaments t ON t.id=d.tournament_id LEFT JOIN competition_areas a ON a.id=m.area_id
      WHERE d.draw_status='published' AND (m.status IN ('live','paused') OR (m.scheduled_at BETWEEN datetime('now','-1 day') AND datetime('now','+2 days')))
      ORDER BY CASE WHEN m.status IN ('live','paused') THEN 0 ELSE 1 END, m.scheduled_at LIMIT 100`).all();
    const cache = {};
    res.json(rows.map((m) => ({ ...matchView(db, m, (cache[m.sport] ??= T.getSport(db, m.sport))), division: m.division, tournament: m.tournament, tournament_id: m.tournament_id, sport: m.sport })));
  }));

  r.get('/rankings', h((req, res) => {
    if (!req.query.sport) throw new HttpError(422, 'sport_required');
    res.json({
      label: 'BIFA Plus Official Ranking – calculated exclusively from verified results of official BIFA Plus competitions. Not a federation-sanctioned ranking.',
      items: T.rankings(db, { sport: req.query.sport, entity: req.query.entity || 'athlete', gender: req.query.gender, age_band: req.query.age_band, weight_band: req.query.weight_band, skill_band: req.query.skill_band }),
      bands: db.prepare('SELECT DISTINCT gender, age_band, weight_band, skill_band FROM ranking_points WHERE sport=?').all(req.query.sport),
    });
  }));

  r.get('/athletes/:id', h((req, res) => {
    const a = db.prepare(`SELECT a.*, o.name org_name FROM athletes a LEFT JOIN organizations o ON o.id=a.organization_id WHERE (a.id=? OR a.athlete_code=?) AND a.status='active'`).get(req.params.id, req.params.id);
    if (!a) throw new HttpError(404, 'athlete_not_found');
    const minorAge = allSettings(db)['privacy.minor_age'];
    const history = db.prepare(`SELECT t.id tournament_id, t.name tournament, t.starts_on, d.name division, p.place, p.medal
        FROM registrations r JOIN divisions d ON d.id=r.division_id JOIN tournaments t ON t.id=d.tournament_id LEFT JOIN placements p ON p.registration_id=r.id
        WHERE r.athlete_id=? AND r.status='approved' AND t.status NOT IN ('draft','cancelled') ORDER BY t.starts_on DESC`).all(a.id);
    const record = db.prepare(`SELECT SUM(CASE WHEN m.winner_reg=r.id THEN 1 ELSE 0 END) wins, SUM(CASE WHEN m.winner_reg IS NOT NULL AND m.winner_reg<>r.id THEN 1 ELSE 0 END) losses
        FROM matches m JOIN registrations r ON (r.id=m.reg_a OR r.id=m.reg_b) WHERE r.athlete_id=? AND m.status='verified' AND m.is_bye=0`).get(a.id);
    const points = db.prepare("SELECT sport, ROUND(SUM(points),1) points FROM ranking_points WHERE athlete_id=? AND source='bifa_plus' GROUP BY sport").all(a.id);
    const trend = db.prepare("SELECT substr(awarded_at,1,7) month, ROUND(SUM(points),1) points FROM ranking_points WHERE athlete_id=? GROUP BY month ORDER BY month").all(a.id);
    const achievements = db.prepare('SELECT title_en,title_ar,created_at FROM achievements WHERE athlete_id=? ORDER BY id DESC').all(a.id);
    const medals = { gold: 0, silver: 0, bronze: 0 };
    history.forEach((x) => x.medal && medals[x.medal]++);
    res.json({ ...publicAthlete(a, minorAge), record: { wins: record.wins || 0, losses: record.losses || 0 }, medals, ranking_points: points, trend, history, achievements });
  }));

  r.get('/organizations', h((req, res) => {
    res.json(db.prepare("SELECT id,name,name_ar,type,emirate,country,sports FROM organizations WHERE status='approved' ORDER BY name").all().map((o) => ({ ...o, sports: json(o.sports, []) })));
  }));

  r.get('/search', h((req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.json({ athletes: [], tournaments: [], organizations: [], articles: [] });
    const like = `%${q.replace(/[%_]/g, '')}%`;
    const minorAge = allSettings(db)['privacy.minor_age'];
    res.json({
      athletes: db.prepare("SELECT a.*, o.name org_name FROM athletes a LEFT JOIN organizations o ON o.id=a.organization_id WHERE a.status='active' AND a.public_profile=1 AND (a.first_name||' '||a.last_name LIKE ? OR a.name_ar LIKE ? OR a.athlete_code=?) LIMIT 10").all(like, like, q).map((a) => publicAthlete(a, minorAge)),
      tournaments: db.prepare(`SELECT id,name,name_ar,sport,starts_on FROM tournaments WHERE ${PUBLIC_T} AND (name LIKE ? OR name_ar LIKE ?) LIMIT 10`).all(like, like),
      organizations: db.prepare("SELECT id,name,name_ar,type FROM organizations WHERE status='approved' AND (name LIKE ? OR name_ar LIKE ?) LIMIT 10").all(like, like),
      articles: db.prepare("SELECT id,slug,title_en,title_ar,category,published_at FROM articles WHERE status='published' AND (title_en LIKE ? OR title_ar LIKE ?) ORDER BY published_at DESC LIMIT 10").all(like, like),
    });
  }));

  // ── News ──
  r.get('/news', h((req, res) => {
    const { limit, offset } = paginate(req, 20);
    const where = ["status='published'"];
    const args = [];
    if (req.query.category) { where.push('category=?'); args.push(req.query.category); }
    if (req.query.sport) { where.push('sport=?'); args.push(req.query.sport); }
    res.json(db.prepare(`SELECT id,slug,category,sport,title_en,title_ar,summary_en,summary_ar,image_path,image_credit,video_url,verification,origin,published_at,updated_at,corrected_at,
        (SELECT source_name FROM article_sources WHERE article_id=articles.id AND is_primary=1) primary_source
      FROM articles WHERE ${where.join(' AND ')} ORDER BY published_at DESC LIMIT ? OFFSET ?`).all(...args, limit, offset));
  }));
  // Latest headlines straight from the monitored feeds (headline + link out; no article text reproduced).
  // One row per story cluster; rumour-level sources are never shown here.
  r.get('/headlines', h((req, res) => {
    const limit = Math.min(Number(req.query.limit) || 20, 60);
    const rows = db.prepare(`SELECT i.id, i.title, i.url, i.published_at, i.created_at, i.cluster_id, s.name source, s.trust_level,
        (SELECT COUNT(DISTINCT x.source_id) FROM news_items x WHERE x.cluster_id=i.cluster_id) sources
      FROM news_items i JOIN news_sources s ON s.id=i.source_id
      WHERE s.active=1 AND s.trust_level<>'rumor' AND julianday(COALESCE(i.published_at, i.created_at)) > julianday('now','-7 days')
        AND i.id = (SELECT MIN(y.id) FROM news_items y WHERE y.cluster_id=i.cluster_id)
      ORDER BY COALESCE(i.published_at, i.created_at) DESC LIMIT ?`).all(limit);
    const last = db.prepare("SELECT MAX(last_polled_at) t FROM news_sources WHERE active=1").get().t;
    res.json({ items: rows, last_checked: last });
  }));

  r.get('/news/:slug', h((req, res) => {
    const a = db.prepare("SELECT * FROM articles WHERE (slug=? OR id=?) AND status='published'").get(req.params.slug, req.params.slug);
    if (!a) throw new HttpError(404, 'article_not_found');
    for (const k of ['created_by', 'published_by', 'cluster_id']) delete a[k];
    res.json({ ...a, tags: json(a.tags, []), sources: db.prepare('SELECT source_name,url,is_primary FROM article_sources WHERE article_id=? ORDER BY is_primary DESC').all(a.id) });
  }));

  // ── Streams (public metadata only; playback requires /api/me/streams/:id/play) ──
  r.get('/streams', h((req, res) => {
    const where = ["s.status<>'cancelled'"];
    const args = [];
    if (req.query.kind) { where.push('s.kind=?'); args.push(req.query.kind); }
    if (req.query.tournament) { where.push('s.tournament_id=?'); args.push(req.query.tournament); }
    res.json(db.prepare(`SELECT s.id,s.title,s.title_ar,s.kind,s.status,s.access,s.scheduled_at,s.sport,s.tournament_id,s.area_id,s.match_id,t.name tournament,a.name area,
        p.price_aed_fils FROM streams s LEFT JOIN tournaments t ON t.id=s.tournament_id LEFT JOIN competition_areas a ON a.id=s.area_id LEFT JOIN products p ON p.id=s.product_id
      WHERE ${where.join(' AND ')} ORDER BY CASE s.status WHEN 'live' THEN 0 WHEN 'scheduled' THEN 1 ELSE 2 END, s.scheduled_at DESC LIMIT 100`).all(...args));
  }));

  // ── BIFA+ assistant (AI chat). Key stays on the server; tools read only this public API. ──
  const chatLimiter = rateLimit({ windowMs: 10 * 60e3, max: 20 });
  let day = '', dayCount = 0;
  r.post('/assistant', chatLimiter, h(async (req, res) => {
    if (!assistantAvailable(db)) throw new HttpError(503, 'assistant_unavailable');
    const messages = cleanHistory(req.body?.messages);
    if (!messages) throw new HttpError(422, 'invalid_messages');
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) { day = today; dayCount = 0; }
    if (++dayCount > (getSetting(db, 'assistant.daily_limit') ?? 2000)) throw new HttpError(429, 'assistant_daily_limit');
    const lang = ['en', 'ar', 'zh', 'pt', 'ru', 'hi'].includes(req.body?.lang) ? req.body.lang : 'en';
    const base = `http://127.0.0.1:${req.socket.localPort}/api/public`;
    const fetchPublic = async (p) => {
      const r2 = await fetch(base + p, { headers: { 'X-Requested-With': 'bifa', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(15000) });
      if (!r2.ok) throw new Error(`HTTP ${r2.status}`);
      return r2.json();
    };
    try {
      const out = await answer(db, { messages, lang, fetchPublic });
      res.json({ reply: out.reply });
    } catch (e) {
      console.error('assistant', e.status || '', e.message);
      throw new HttpError(502, 'assistant_error');
    }
  }));

  // ── Global scores (licensed providers) ──
  r.get('/global/status', (req, res) => res.json({ coverage: coverage() }));
  r.get('/global/competitions', h(async (req, res) => {
    const p = PROVIDERS.filter((x) => x.configured());
    if (!p.length) return res.json({ setup_required: true, coverage: coverage(), items: [] });
    const lists = await Promise.all(p.map((x) => x.competitions(db).catch((e) => ({ items: [], error: e.message }))));
    res.json({ items: lists.flatMap((l) => l.items) });
  }));
  r.get('/global/matches', h(async (req, res) => {
    const sport = req.query.sport || 'football';
    const p = providerFor(sport);
    if (!p) return res.json({ setup_required: true, sport, coverage: coverage(), items: [] });
    try {
      res.json(await p.matches(db, { date: req.query.date, competition: req.query.competition }));
    } catch (e) {
      res.json({ provider_error: e.message, items: [] });
    }
  }));
  r.get('/global/standings/:code', h(async (req, res) => {
    const p = providerFor(req.query.sport || 'football');
    if (!p) return res.json({ setup_required: true, coverage: coverage() });
    try { res.json(await p.standings(db, req.params.code)); } catch (e) { res.json({ provider_error: e.message, table: [] }); }
  }));

  return r;
}

export function matchView(db, m, sport) {
  const state = json(m.state, {});
  const eng = engineFor(sport.scoring_engine);
  const hasState = !!state.status;
  const res = hasState ? eng.result(state, sport.config, { allowDraw: m.stage === 'group' }) : null;
  const lanes = state.lanes?.map((l) => ({ ...l, name: T.participantName(db, l.regId), result: state.times?.[l.regId] ?? null }));
  return {
    id: m.id, stage: m.stage, group_label: m.group_label, round: m.round, position: m.position, status: m.status, is_bye: !!m.is_bye,
    next_match_id: m.next_match_id, scheduled_at: m.scheduled_at, area: m.area ?? null,
    a: m.reg_a ? { reg: m.reg_a, name: T.participantName(db, m.reg_a) } : state.source_a ? { placeholder: state.source_a } : null,
    b: m.reg_b ? { reg: m.reg_b, name: T.participantName(db, m.reg_b) } : state.source_b ? { placeholder: state.source_b } : null,
    winner: m.winner_reg ?? null, summary: m.result_summary ?? res?.summary ?? null,
    score: res ? { a: res.score_a, b: res.score_b } : null,
    official: m.status === 'verified',
    state: hasState ? state : null, lanes,
  };
}
