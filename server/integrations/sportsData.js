// Licensed global sports-data integration layer. Providers are modular and replaceable:
// each implements { id, label, sports, configured(), competitions(), matches(opts), standings(code) }.
// Nothing here ever fabricates data: when no provider is configured the API returns a
// `setup_required` state and the UI shows an integration notice.
//
// Included adapter: football-data.org v4 (licensed API, key via FOOTBALL_DATA_API_KEY).
// Adding API-Sports, Sportradar, Stats Perform, etc. = add an adapter with the same interface.

const cache = new Map(); // in-process TTL cache (provider_cache table holds the warm copy across restarts)

async function cachedFetch(db, key, ttlSec, fn) {
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now()) return hit.value;
  try {
    const value = await fn();
    cache.set(key, { value, exp: Date.now() + ttlSec * 1000 });
    db?.prepare("INSERT INTO provider_cache(key,value,fetched_at) VALUES (?,?,datetime('now')) ON CONFLICT(key) DO UPDATE SET value=excluded.value, fetched_at=excluded.fetched_at").run(key, JSON.stringify(value));
    return value;
  } catch (e) {
    // Serve last known good copy, clearly marked as stale.
    const row = db?.prepare('SELECT value, fetched_at FROM provider_cache WHERE key=?').get(key);
    if (row) return { ...JSON.parse(row.value), stale: true, stale_since: row.fetched_at, error: e.message };
    throw e;
  }
}

// The API key can come from the environment or be pasted by an administrator (Admin → Integrations).
// Admin-entered keys are stored server-side only and never sent to any client.
let footballKey = process.env.FOOTBALL_DATA_API_KEY || null;
export function setFootballDataKey(key) {
  footballKey = key || process.env.FOOTBALL_DATA_API_KEY || null;
  for (const k of cache.keys()) if (k.startsWith('fd:')) cache.delete(k);
}
export const footballKeySource = () => (process.env.FOOTBALL_DATA_API_KEY ? 'environment' : footballKey ? 'admin' : null);

export class ProviderError extends Error {
  constructor(status, msg) { super(msg); this.providerStatus = status; }
}
const dubaiDate = (iso) => new Date(Date.parse(iso) + 4 * 3600e3).toISOString().slice(0, 10);
const shiftDay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

const footballData = {
  id: 'football-data',
  label: 'football-data.org',
  sports: ['football'],
  base: 'https://api.football-data.org/v4',
  configured: () => !!footballKey,
  async get(path, key = footballKey) {
    const r = await fetch(this.base + path, { headers: { 'X-Auth-Token': key }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) {
      let msg = '';
      try { msg = (await r.json()).message || ''; } catch {}
      const why = r.status === 400 || r.status === 401 ? 'invalid_api_key' : r.status === 403 ? 'competition_not_in_your_plan' : r.status === 429 ? 'rate_limited_try_again_in_a_minute' : `http_${r.status}`;
      throw new ProviderError(r.status, `${why}${msg ? `: ${msg}` : ''}`);
    }
    return r.json();
  },
  /** Validate a key before saving it. */
  async test(key) {
    const j = await this.get('/competitions', key);
    return { ok: true, competitions: j.competitions.length, sample: j.competitions.slice(0, 12).map((c) => c.name) };
  },
  normMatch(m) {
    return {
      id: `${this.id}:${m.id}`,
      sport: 'football',
      competition: { code: m.competition?.code, name: m.competition?.name, emblem: m.competition?.emblem },
      utc: m.utcDate,
      status: { SCHEDULED: 'scheduled', TIMED: 'scheduled', IN_PLAY: 'live', PAUSED: 'live', FINISHED: 'finished', POSTPONED: 'postponed', SUSPENDED: 'suspended', CANCELLED: 'cancelled' }[m.status] || m.status?.toLowerCase(),
      minute: m.minute ?? null,
      home: { id: m.homeTeam?.id, name: m.homeTeam?.shortName || m.homeTeam?.name, crest: m.homeTeam?.crest },
      away: { id: m.awayTeam?.id, name: m.awayTeam?.shortName || m.awayTeam?.name, crest: m.awayTeam?.crest },
      score: { home: m.score?.fullTime?.home, away: m.score?.fullTime?.away },
      source: this.label,
    };
  },
  async competitions(db) {
    return cachedFetch(db, 'fd:competitions', 86400, async () => {
      const j = await this.get('/competitions');
      return { items: j.competitions.map((c) => ({ code: c.code, name: c.name, area: c.area?.name, emblem: c.emblem, provider: this.id })) };
    });
  },
  // `date` is a calendar day in UAE time (UTC+4); we fetch a 3-day UTC window and keep that day's matches.
  async matches(db, { date, competition, status } = {}) {
    const today = dubaiDate(new Date().toISOString());
    const d = date || today;
    const q = new URLSearchParams({ dateFrom: shiftDay(d, -1), dateTo: shiftDay(d, 1) });
    if (competition) q.set('competitions', competition);
    if (status) q.set('status', status);
    return cachedFetch(db, `fd:matches:${q}`, d === today ? 30 : 600, async () => {
      const j = await this.get(`/matches?${q}`);
      return { items: j.matches.filter((m) => dubaiDate(m.utcDate) === d).map((m) => this.normMatch(m)).sort((a, b) => a.utc.localeCompare(b.utc)) };
    });
  },
  async standings(db, code) {
    return cachedFetch(db, `fd:standings:${code}`, 600, async () => {
      const j = await this.get(`/competitions/${encodeURIComponent(code)}/standings`);
      const total = j.standings.find((s) => s.type === 'TOTAL') || j.standings[0];
      return {
        competition: { code, name: j.competition?.name, season: j.season?.startDate?.slice(0, 4) },
        table: (total?.table || []).map((r) => ({ position: r.position, team: r.team.shortName || r.team.name, crest: r.team.crest, played: r.playedGames, won: r.won, draw: r.draw, lost: r.lost, gd: r.goalDifference, points: r.points, form: r.form })),
      };
    });
  },
};

export const PROVIDERS = [footballData];
export { footballData };

/** Coverage status for each sport → which provider (if any) serves it. */
export function coverage() {
  const wanted = ['football', 'tennis', 'cricket', 'basketball', 'volleyball', 'mma', 'boxing'];
  return wanted.map((sport) => {
    const p = PROVIDERS.find((x) => x.sports.includes(sport));
    return { sport, provider: p?.label ?? null, status: !p ? 'no_provider_adapter' : p.configured() ? 'connected' : 'setup_required', env: p && !p.configured() ? 'Admin → Integrations (football-data.org key)' : undefined };
  });
}

export function providerFor(sport) {
  return PROVIDERS.find((p) => p.sports.includes(sport) && p.configured()) || null;
}
