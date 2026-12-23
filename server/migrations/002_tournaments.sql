-- ───────────────────────── Tournaments ─────────────────────────
CREATE TABLE venues (
  id        INTEGER PRIMARY KEY,
  name      TEXT NOT NULL,
  name_ar   TEXT,
  city      TEXT NOT NULL,
  country   TEXT NOT NULL DEFAULT 'AE',
  address   TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE tournaments (
  id            INTEGER PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  name_ar       TEXT,
  sport         TEXT NOT NULL REFERENCES sports(code),
  country       TEXT NOT NULL DEFAULT 'AE',
  city          TEXT,
  venue_id      INTEGER REFERENCES venues(id),
  starts_on     TEXT NOT NULL,
  ends_on       TEXT NOT NULL,
  registration_opens TEXT NOT NULL,
  registration_closes TEXT NOT NULL,
  eligibility   TEXT,            -- free text rules + JSON constraints in divisions
  rules         TEXT,
  status        TEXT NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft','published','registration_open','registration_closed','draws_published','in_progress','completed','cancelled')),
  is_official   INTEGER NOT NULL DEFAULT 1,     -- official BIFA Plus tournament (counts for rankings)
  host_org_id   INTEGER REFERENCES organizations(id),  -- only when org granted hosting permission
  registration_fee_aed INTEGER NOT NULL DEFAULT 0,      -- paid registration infra; disabled by setting
  daily_start   TEXT NOT NULL DEFAULT '09:00',
  daily_end     TEXT NOT NULL DEFAULT '21:00',
  created_by    INTEGER REFERENCES users(id),
  published_at  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Competition areas: courts, mats, rings, pools, pitches. Streams attach here.
CREATE TABLE competition_areas (
  id            INTEGER PRIMARY KEY,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,      -- "Mat 1", "Court A", "Ring 2"
  kind          TEXT NOT NULL DEFAULT 'court'
);

-- Divisions / categories: age × gender × weight × belt × individual/team, each with its own format.
CREATE TABLE divisions (
  id            INTEGER PRIMARY KEY,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  name_ar       TEXT,
  participant_type TEXT NOT NULL CHECK (participant_type IN ('individual','team')),
  gender        TEXT CHECK (gender IN ('M','F','X')),
  age_min       INTEGER,
  age_max       INTEGER,
  weight_min    REAL,
  weight_max    REAL,
  belt_levels   TEXT,                -- JSON array, null = any
  max_participants INTEGER,
  format        TEXT NOT NULL CHECK (format IN ('single_elimination','double_elimination','round_robin','groups_knockout','swiss','timed_heats')),
  format_config TEXT NOT NULL DEFAULT '{}',  -- group size, advance count, third-place match, match minutes…
  seeding       TEXT NOT NULL DEFAULT 'auto' CHECK (seeding IN ('auto','random','ranking')),
  separate_same_org INTEGER NOT NULL DEFAULT 1,
  match_minutes INTEGER NOT NULL DEFAULT 10,
  rest_minutes  INTEGER NOT NULL DEFAULT 20,
  draw_status   TEXT NOT NULL DEFAULT 'none' CHECK (draw_status IN ('none','generated','approved','published')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE registrations (
  id            INTEGER PRIMARY KEY,
  division_id   INTEGER NOT NULL REFERENCES divisions(id) ON DELETE CASCADE,
  organization_id INTEGER NOT NULL REFERENCES organizations(id),
  athlete_id    INTEGER REFERENCES athletes(id),
  team_id       INTEGER REFERENCES teams(id),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','withdrawn')),
  payment_status TEXT NOT NULL DEFAULT 'not_required' CHECK (payment_status IN ('not_required','pending','paid','refunded')),
  seed          INTEGER,
  note          TEXT,
  submitted_by  INTEGER REFERENCES users(id),
  decided_by    INTEGER REFERENCES users(id),
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK ((athlete_id IS NOT NULL) <> (team_id IS NOT NULL))
);
CREATE UNIQUE INDEX ux_reg_athlete ON registrations(division_id, athlete_id) WHERE athlete_id IS NOT NULL AND status <> 'withdrawn';
CREATE UNIQUE INDEX ux_reg_team ON registrations(division_id, team_id) WHERE team_id IS NOT NULL AND status <> 'withdrawn';

-- Matches cover bracket nodes, group fixtures and heats.
CREATE TABLE matches (
  id            INTEGER PRIMARY KEY,
  division_id   INTEGER NOT NULL REFERENCES divisions(id) ON DELETE CASCADE,
  stage         TEXT NOT NULL DEFAULT 'main',   -- main | group | knockout | third_place | heat
  group_label   TEXT,
  round         INTEGER NOT NULL,
  position      INTEGER NOT NULL,
  reg_a         INTEGER REFERENCES registrations(id),
  reg_b         INTEGER REFERENCES registrations(id),
  is_bye        INTEGER NOT NULL DEFAULT 0,
  next_match_id INTEGER REFERENCES matches(id),
  next_slot     TEXT CHECK (next_slot IN ('a','b')),
  loser_next_match_id INTEGER REFERENCES matches(id),
  loser_next_slot TEXT CHECK (loser_next_slot IN ('a','b')),
  area_id       INTEGER REFERENCES competition_areas(id),
  scheduled_at  TEXT,
  referee_user_id INTEGER REFERENCES users(id),
  status        TEXT NOT NULL DEFAULT 'scheduled'
                CHECK (status IN ('scheduled','ready','live','paused','finished','submitted','verified','cancelled','walkover')),
  state         TEXT NOT NULL DEFAULT '{}',     -- engine state JSON (score, period, timer, penalties)
  state_version INTEGER NOT NULL DEFAULT 0,     -- optimistic concurrency for scoring
  winner_reg    INTEGER REFERENCES registrations(id),
  result_summary TEXT,
  submitted_by  INTEGER REFERENCES users(id),
  verified_by   INTEGER REFERENCES users(id),
  verified_at   TEXT,
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_matches_division ON matches(division_id);
CREATE INDEX idx_matches_sched ON matches(scheduled_at);

-- Append-only scoring audit trail. client_event_id makes offline replays idempotent.
CREATE TABLE score_events (
  id            INTEGER PRIMARY KEY,
  match_id      INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  client_event_id TEXT NOT NULL,
  seq           INTEGER NOT NULL,
  actor_id      INTEGER REFERENCES users(id),
  source        TEXT NOT NULL DEFAULT 'manual',  -- manual | device:<id> | offline_sync
  type          TEXT NOT NULL,
  payload       TEXT NOT NULL DEFAULT '{}',
  state_after   TEXT NOT NULL,
  client_ts     TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (match_id, client_event_id),
  UNIQUE (match_id, seq)
);

-- Registered electronic scoring devices (e.g. PSS for taekwondo) – integration-ready.
CREATE TABLE scoring_devices (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  vendor      TEXT NOT NULL,
  api_key_hash TEXT NOT NULL,
  area_id     INTEGER REFERENCES competition_areas(id),
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE placements (
  id            INTEGER PRIMARY KEY,
  division_id   INTEGER NOT NULL REFERENCES divisions(id) ON DELETE CASCADE,
  registration_id INTEGER NOT NULL REFERENCES registrations(id),
  place         INTEGER NOT NULL,     -- 1 gold, 2 silver, 3 bronze (can be two 3rds), 5…
  medal         TEXT CHECK (medal IN ('gold','silver','bronze')),
  official      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (division_id, registration_id)
);

CREATE TABLE ranking_points (
  id            INTEGER PRIMARY KEY,
  sport         TEXT NOT NULL REFERENCES sports(code),
  athlete_id    INTEGER REFERENCES athletes(id),
  team_id       INTEGER REFERENCES teams(id),
  organization_id INTEGER REFERENCES organizations(id),
  division_id   INTEGER NOT NULL REFERENCES divisions(id),
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id),
  gender        TEXT,
  age_band      TEXT,
  weight_band   TEXT,
  skill_band    TEXT,
  points        REAL NOT NULL,
  reason        TEXT NOT NULL,
  source        TEXT NOT NULL DEFAULT 'bifa_plus' CHECK (source IN ('bifa_plus','federation')),
  awarded_at    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (division_id, athlete_id, team_id, reason)
);

CREATE TABLE achievements (
  id          INTEGER PRIMARY KEY,
  athlete_id  INTEGER REFERENCES athletes(id),
  team_id     INTEGER REFERENCES teams(id),
  title_en    TEXT NOT NULL,
  title_ar    TEXT NOT NULL,
  tournament_id INTEGER REFERENCES tournaments(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE announcements (
  id            INTEGER PRIMARY KEY,
  tournament_id INTEGER REFERENCES tournaments(id),
  title_en      TEXT NOT NULL,
  title_ar      TEXT NOT NULL,
  body_en       TEXT NOT NULL,
  body_ar       TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  created_by    INTEGER REFERENCES users(id),
  published_by  INTEGER REFERENCES users(id),
  published_at  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
