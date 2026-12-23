-- BIFA+ alliance: member nations, real venue registry, world calendar, programmes, applications, donations.
CREATE TABLE nations (
  code     TEXT PRIMARY KEY,           -- ISO 3166-1 alpha-2
  name_en  TEXT NOT NULL,
  name_ar  TEXT NOT NULL,
  flag     TEXT NOT NULL,
  color    TEXT NOT NULL,
  region   TEXT NOT NULL,
  member   INTEGER NOT NULL DEFAULT 1,
  sort     INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE venues ADD COLUMN capacity INTEGER;
ALTER TABLE venues ADD COLUMN kind TEXT;            -- Stadium | Indoor arena | …
ALTER TABLE venues ADD COLUMN sports TEXT NOT NULL DEFAULT '[]';
ALTER TABLE venues ADD COLUMN reference INTEGER NOT NULL DEFAULT 0;  -- 1 = from the alliance venue registry
CREATE UNIQUE INDEX ux_venue_name_city ON venues(name, city);

CREATE TABLE calendar_events (
  id       INTEGER PRIMARY KEY,
  country  TEXT NOT NULL,
  title    TEXT NOT NULL,
  title_ar TEXT,
  sport    TEXT NOT NULL,
  venue    TEXT,
  dates    TEXT NOT NULL,       -- free text, e.g. "24 Jun – 25 Jul 2027", "Dates to confirm"
  status   TEXT NOT NULL,       -- Confirmed | Recurring | Dates to confirm
  sort     INTEGER NOT NULL DEFAULT 0,
  UNIQUE (country, title)
);

-- Applications: programme sign-ups, volunteer/representative/ambassador roles, partnership enquiries.
CREATE TABLE applications (
  id         INTEGER PRIMARY KEY,
  kind       TEXT NOT NULL CHECK (kind IN ('program','role','partner')),
  ref        TEXT NOT NULL,       -- programme code, role code or partner tier
  full_name  TEXT NOT NULL,
  email      TEXT NOT NULL,
  phone      TEXT,
  organisation TEXT,
  country    TEXT,
  city       TEXT,
  applicant_type TEXT,            -- student | coach | fan | staff | other
  message    TEXT,
  user_id    INTEGER REFERENCES users(id),
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewing','accepted','declined')),
  admin_note TEXT,
  decided_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_app_kind ON applications(kind, status);

CREATE TABLE donations (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id),
  name        TEXT,
  email       TEXT,
  cause       TEXT NOT NULL,
  amount_fils INTEGER NOT NULL,
  frequency   TEXT NOT NULL DEFAULT 'one_off' CHECK (frequency IN ('one_off','monthly')),
  provider    TEXT,
  provider_ref TEXT UNIQUE,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','refunded')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at     TEXT
);
