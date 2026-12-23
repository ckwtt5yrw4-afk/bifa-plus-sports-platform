-- ───────────────────────── News & AI newsroom ─────────────────────────
CREATE TABLE news_sources (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  url         TEXT NOT NULL UNIQUE,      -- licensed / permitted RSS or Atom feed
  kind        TEXT NOT NULL DEFAULT 'rss',
  trust_level TEXT NOT NULL CHECK (trust_level IN ('official','reliable','aggregator','rumor')),
  sports      TEXT NOT NULL DEFAULT '[]',
  license_note TEXT,                      -- terms under which content may be summarised
  active      INTEGER NOT NULL DEFAULT 1,
  last_polled_at TEXT,
  last_error  TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Raw items detected by the monitor (only headline, link, short excerpt are stored – no full copyrighted text).
CREATE TABLE news_items (
  id          INTEGER PRIMARY KEY,
  source_id   INTEGER NOT NULL REFERENCES news_sources(id) ON DELETE CASCADE,
  guid        TEXT NOT NULL,
  url         TEXT NOT NULL,
  title       TEXT NOT NULL,
  excerpt     TEXT,
  published_at TEXT,
  fingerprint TEXT NOT NULL,             -- normalized token signature for duplicate detection
  cluster_id  INTEGER,                   -- story cluster (duplicates across sources)
  processed   INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (source_id, guid)
);

CREATE TABLE articles (
  id           INTEGER PRIMARY KEY,
  slug         TEXT NOT NULL UNIQUE,
  category     TEXT NOT NULL CHECK (category IN ('breaking','transfer_official','transfer_rumor','injury','preview','report','tournament','interview','results','bifa_official','general')),
  sport        TEXT REFERENCES sports(code),
  title_en     TEXT NOT NULL,
  title_ar     TEXT NOT NULL,
  summary_en   TEXT NOT NULL,
  summary_ar   TEXT NOT NULL,
  body_en      TEXT,
  body_ar      TEXT,
  image_path   TEXT,
  image_credit TEXT,
  video_url    TEXT,
  verification TEXT NOT NULL DEFAULT 'unverified' CHECK (verification IN ('official','confirmed','unverified','rumor')),
  status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','suspended','removed')),
  origin       TEXT NOT NULL DEFAULT 'editorial' CHECK (origin IN ('editorial','ai')),
  cluster_id   INTEGER,
  tags         TEXT NOT NULL DEFAULT '[]',   -- JSON: team/athlete/competition entity keys for personalisation
  correction_note_en TEXT,
  correction_note_ar TEXT,
  corrected_at TEXT,
  ai_model     TEXT,
  created_by   INTEGER REFERENCES users(id),
  published_by INTEGER REFERENCES users(id),
  published_at TEXT,
  updated_at   TEXT NOT NULL DEFAULT (datetime('now')),
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_articles_pub ON articles(status, published_at);

CREATE TABLE article_sources (
  article_id  INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  news_item_id INTEGER REFERENCES news_items(id),
  source_name TEXT NOT NULL,
  url         TEXT NOT NULL,
  is_primary  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE editorial_log (
  id          INTEGER PRIMARY KEY,
  article_id  INTEGER REFERENCES articles(id) ON DELETE SET NULL,
  actor_id    INTEGER REFERENCES users(id),   -- NULL = AI pipeline
  action      TEXT NOT NULL,                  -- detected | drafted | auto_published | queued | approved | edited | corrected | suspended | removed | rejected
  details     TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ───────────────────────── Personalisation & notifications ─────────────────────────
CREATE TABLE follows (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('sport','team','athlete','competition','organization','tournament','ext_team','ext_competition')),
  entity_key  TEXT NOT NULL,         -- sport code, numeric id, or provider key e.g. "football-data:PL"
  label       TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, entity_type, entity_key)
);

CREATE TABLE notification_prefs (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  prefs       TEXT NOT NULL,          -- JSON {match_start:true, ... , max_per_hour: 6, quiet_hours:[23,7]}
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE notifications (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,
  dedupe_key  TEXT NOT NULL,
  title       TEXT NOT NULL,
  body        TEXT,
  link        TEXT,
  read_at     TEXT,
  pushed      INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, dedupe_key)
);

CREATE TABLE push_subscriptions (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform    TEXT NOT NULL CHECK (platform IN ('web','ios','android','windows')),
  token       TEXT NOT NULL UNIQUE,    -- web push JSON / APNs / FCM / WNS token
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ───────────────────────── Streaming ─────────────────────────
CREATE TABLE streams (
  id            INTEGER PRIMARY KEY,
  tournament_id INTEGER REFERENCES tournaments(id) ON DELETE SET NULL,
  area_id       INTEGER REFERENCES competition_areas(id) ON DELETE SET NULL,
  match_id      INTEGER REFERENCES matches(id) ON DELETE SET NULL,
  title         TEXT NOT NULL,
  title_ar      TEXT,
  kind          TEXT NOT NULL DEFAULT 'live' CHECK (kind IN ('live','replay','highlight','interview','ceremony')),
  provider      TEXT NOT NULL DEFAULT 'manual',  -- manual | mux | cloudflare | …
  provider_ref  TEXT,                -- provider live-stream / asset id
  ingest_url    TEXT,                -- RTMP(S)/SRT ingest – admin only
  stream_key    TEXT,                -- secret – admin only
  playback_url  TEXT,                -- HLS manifest
  scheduled_at  TEXT,
  status        TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','live','ended','vod','cancelled')),
  access        TEXT NOT NULL DEFAULT 'free' CHECK (access IN ('free','paid')),
  product_id    INTEGER REFERENCES products(id),
  sport         TEXT REFERENCES sports(code),
  created_by    INTEGER REFERENCES users(id),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ───────────────────────── Commerce (admin-only control) ─────────────────────────
CREATE TABLE products (
  id            INTEGER PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN ('event_pass','tournament_pass','registration_fee')),
  name          TEXT NOT NULL,
  name_ar       TEXT,
  tournament_id INTEGER REFERENCES tournaments(id),
  stream_id     INTEGER,             -- event pass for a single stream
  price_aed_fils INTEGER NOT NULL,   -- minor units (1 AED = 100 fils)
  active        INTEGER NOT NULL DEFAULT 1,
  store_product_ids TEXT NOT NULL DEFAULT '{}',  -- {"apple":"…","google":"…"} for in-app purchase mapping
  created_by    INTEGER REFERENCES users(id),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE promo_codes (
  id            INTEGER PRIMARY KEY,
  code          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  percent_off   INTEGER CHECK (percent_off BETWEEN 1 AND 100),
  amount_off_fils INTEGER,
  product_id    INTEGER REFERENCES products(id),
  max_redemptions INTEGER,
  redemptions   INTEGER NOT NULL DEFAULT 0,
  expires_at    TEXT,
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE orders (
  id            INTEGER PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id),
  product_id    INTEGER NOT NULL REFERENCES products(id),
  promo_code_id INTEGER REFERENCES promo_codes(id),
  amount_fils   INTEGER NOT NULL,
  currency      TEXT NOT NULL DEFAULT 'AED',
  channel       TEXT NOT NULL DEFAULT 'web' CHECK (channel IN ('web','apple_iap','google_play','free_promo')),
  provider      TEXT,
  provider_ref  TEXT UNIQUE,
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','refund_requested','refunded','cancelled')),
  risk_flags    TEXT NOT NULL DEFAULT '[]',
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at       TEXT
);

CREATE TABLE entitlements (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  order_id    INTEGER REFERENCES orders(id),
  product_id  INTEGER NOT NULL REFERENCES products(id),
  valid_until TEXT,
  revoked     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE refunds (
  id          INTEGER PRIMARY KEY,
  order_id    INTEGER NOT NULL REFERENCES orders(id),
  amount_fils INTEGER NOT NULL,
  reason      TEXT,
  status      TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','rejected','processed')),
  decided_by  INTEGER REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Partners (media, data, federations) with scoped permissions
CREATE TABLE partners (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('federation','media','data','sponsor','technology')),
  permissions TEXT NOT NULL DEFAULT '[]',
  contact_email TEXT,
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Background job queue (single-node; swap for BullMQ/SQS in multi-node deployment)
CREATE TABLE jobs (
  id          INTEGER PRIMARY KEY,
  type        TEXT NOT NULL,
  payload     TEXT NOT NULL DEFAULT '{}',
  run_at      TEXT NOT NULL DEFAULT (datetime('now')),
  attempts    INTEGER NOT NULL DEFAULT 0,
  status      TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','done','failed')),
  last_error  TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_jobs_due ON jobs(status, run_at);

-- Cache for licensed sports-data provider responses
CREATE TABLE provider_cache (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  fetched_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
