-- BIFA Plus core schema (SQLite dialect; mirrors a PostgreSQL production schema 1:1,
-- see docs/ARCHITECTURE.md for the Postgres type mapping).

PRAGMA foreign_keys = ON;

-- ───────────────────────── Identity & access ─────────────────────────
CREATE TABLE users (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'fan'
                CHECK (role IN ('super_admin','admin','editor','org_admin','referee','fan')),
  organization_id INTEGER REFERENCES organizations(id),
  locale        TEXT NOT NULL DEFAULT 'en',
  mfa_secret    TEXT,            -- base32 TOTP secret (encrypted at rest in prod via KMS)
  mfa_enabled   INTEGER NOT NULL DEFAULT 0,
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleted')),
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,      -- sha256 of the opaque token
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mfa_passed  INTEGER NOT NULL DEFAULT 0,
  user_agent  TEXT,
  ip          TEXT,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

-- Fine-grained permission grants on top of roles (e.g. org allowed to host tournaments,
-- partner allowed to publish news). Only super_admin/admin may write these.
CREATE TABLE permission_grants (
  id          INTEGER PRIMARY KEY,
  subject_type TEXT NOT NULL CHECK (subject_type IN ('user','organization')),
  subject_id  INTEGER NOT NULL,
  permission  TEXT NOT NULL,
  scope_type  TEXT,            -- e.g. 'tournament'
  scope_id    INTEGER,
  granted_by  INTEGER REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (subject_type, subject_id, permission, scope_type, scope_id)
);

CREATE TABLE audit_log (
  id          INTEGER PRIMARY KEY,
  actor_id    INTEGER REFERENCES users(id),
  action      TEXT NOT NULL,
  entity_type TEXT,
  entity_id   INTEGER,
  details     TEXT,            -- JSON
  ip          TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_created ON audit_log(created_at);

-- ───────────────────────── Platform configuration ─────────────────────────
CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,   -- JSON
  updated_by INTEGER REFERENCES users(id),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE brand_assets (
  id          INTEGER PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('logo','logo_dark','icon','other')),
  file_path   TEXT NOT NULL,
  mime        TEXT NOT NULL,
  approved    INTEGER NOT NULL DEFAULT 0,
  uploaded_by INTEGER REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Expandable sports configuration: every sport carries its own scoring engine,
-- formats, division types and ranking rules as JSON config.
CREATE TABLE sports (
  id            INTEGER PRIMARY KEY,
  code          TEXT NOT NULL UNIQUE,
  name_en       TEXT NOT NULL,
  name_ar       TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('individual','team','both')),
  scoring_engine TEXT NOT NULL,   -- goals | sets | points_periods | combat_points | combat_rounds | judo | timed | runs
  config        TEXT NOT NULL,    -- JSON: periods, set rules, round length, penalties, divisions…
  ranking_config TEXT NOT NULL,   -- JSON: points per placement, win bonus, decay
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ───────────────────────── Organizations & people ─────────────────────────
CREATE TABLE organizations (
  id           INTEGER PRIMARY KEY,
  name         TEXT NOT NULL,
  name_ar      TEXT,
  type         TEXT NOT NULL CHECK (type IN ('club','school','university','academy','federation','other')),
  country      TEXT NOT NULL DEFAULT 'AE',
  emirate      TEXT,
  license_no   TEXT,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  sports       TEXT NOT NULL DEFAULT '[]',   -- JSON array of sport codes
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','suspended')),
  review_note  TEXT,
  reviewed_by  INTEGER REFERENCES users(id),
  reviewed_at  TEXT,
  can_host_tournaments INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE athletes (
  id            INTEGER PRIMARY KEY,
  athlete_code  TEXT NOT NULL UNIQUE,         -- public BIFA+ athlete ID e.g. BP-AE-000123
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  name_ar       TEXT,
  gender        TEXT NOT NULL CHECK (gender IN ('M','F')),
  date_of_birth TEXT NOT NULL,                -- PRIVATE
  nationality   TEXT,
  identity_hash TEXT,                         -- PRIVATE: sha256(normalized national ID / passport)
  primary_sport TEXT NOT NULL REFERENCES sports(code),
  organization_id INTEGER REFERENCES organizations(id),
  weight_kg     REAL,
  belt          TEXT,
  skill_level   TEXT,
  photo_path    TEXT,
  public_profile INTEGER NOT NULL DEFAULT 1,  -- guardians/orgs may hide minors entirely
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending_review','active','inactive','merged')),
  merged_into   INTEGER REFERENCES athletes(id),
  created_by    INTEGER REFERENCES users(id),
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_athletes_org ON athletes(organization_id);
CREATE INDEX idx_athletes_identity ON athletes(identity_hash);

-- Private registration documents (never served publicly; org + admin only)
CREATE TABLE athlete_documents (
  id          INTEGER PRIMARY KEY,
  athlete_id  INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,         -- id_card | passport | guardian_consent | medical
  file_path   TEXT NOT NULL,
  uploaded_by INTEGER REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE athlete_transfers (
  id          INTEGER PRIMARY KEY,
  athlete_id  INTEGER NOT NULL REFERENCES athletes(id),
  from_org    INTEGER REFERENCES organizations(id),
  to_org      INTEGER NOT NULL REFERENCES organizations(id),
  status      TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','rejected')),
  requested_by INTEGER REFERENCES users(id),
  decided_by  INTEGER REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at  TEXT
);

CREATE TABLE duplicate_reviews (
  id          INTEGER PRIMARY KEY,
  athlete_id  INTEGER NOT NULL REFERENCES athletes(id),
  candidate_id INTEGER NOT NULL REFERENCES athletes(id),
  reason      TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','not_duplicate','merged')),
  decided_by  INTEGER REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE coaches (
  id           INTEGER PRIMARY KEY,
  organization_id INTEGER NOT NULL REFERENCES organizations(id),
  full_name    TEXT NOT NULL,
  sport        TEXT REFERENCES sports(code),
  certification TEXT,
  email        TEXT,
  phone        TEXT,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE teams (
  id           INTEGER PRIMARY KEY,
  organization_id INTEGER NOT NULL REFERENCES organizations(id),
  name         TEXT NOT NULL,
  sport        TEXT NOT NULL REFERENCES sports(code),
  gender       TEXT CHECK (gender IN ('M','F','X')),
  age_group    TEXT,
  coach_id     INTEGER REFERENCES coaches(id),
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE team_members (
  team_id    INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  athlete_id INTEGER NOT NULL REFERENCES athletes(id),
  shirt_no   INTEGER,
  PRIMARY KEY (team_id, athlete_id)
);

CREATE TABLE referees (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL UNIQUE REFERENCES users(id),
  sports     TEXT NOT NULL DEFAULT '[]',
  license_level TEXT,
  active     INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
