# BIFA Plus – Architecture

## 1. System overview

```
 iOS app ─┐  Android app ─┐  Windows app ─┐  Web / PWA ─┐
          └────── HTTPS (REST /api/*) + WSS (/ws) ───────┘
                              │
                   ┌──────────▼───────────┐
                   │  API server (Node)   │  auth · RBAC · validation · rate limits · audit
                   │  routes/ services/   │  tournament engine · scoring engines · newsroom
                   └──┬────────┬───────┬──┘
           relational │        │ realtime fan-out (WebSocket channels; Redis pub/sub when scaled)
           database   │        │
     (SQLite → Postgres)       └── background worker: news monitor · AI processing · reminders · retention · backups
                      │
   modular integrations: sports data · streaming · payments · push · AI (each replaceable behind one interface)
```

* **One backend, one database** for all clients. Native clients authenticate with a Bearer token (`X-Client: native` on login returns it); browsers use an HttpOnly, SameSite cookie.
* **Real-time sync** uses WebSocket channels:
  * `match:<id>`: score events, status, reschedules
  * `division:<id>`: bracket changes
  * `tournament:<id>`: draw publication, announcements, status
  * `stream:<id>`: stream status
  * `news`: new and changed articles
  * `live`: cross-tournament ticker
  * `user:<id>`: private notifications, bound to the authenticated socket only
* **International expansion**:
  * Tournaments, venues and organizations carry an ISO `country`.
  * Locales are data-driven (`i18n.locales` setting plus dictionaries).
  * Currency is a setting.
  * Rankings are scoped by sport and band, not by country.

## 2. Data model (relational)

The schema lives in `server/migrations/*.sql` and runs on SQLite for development and single-node deployments. In production it maps 1:1 to PostgreSQL: `INTEGER PRIMARY KEY` → `bigserial`, `TEXT` JSON → `jsonb`, `datetime('now')` → `now()`, partial unique indexes kept as-is.

| Area | Tables |
|---|---|
| Identity & access | `users` (role, MFA), `sessions` (hashed tokens), `permission_grants`, `audit_log` |
| Configuration | `settings`, `brand_assets`, `sports` (engine + rules JSON + ranking JSON), `partners` |
| People | `organizations` (approval workflow, hosting permission), `athletes` (persistent BP-AE-###### ID, hashed identity document), `athlete_documents` (private), `athlete_transfers`, `duplicate_reviews`, `coaches`, `teams`, `team_members`, `referees`, `scoring_devices` |
| Competition | `venues`, `tournaments`, `competition_areas` (courts/mats/rings), `divisions` (age/gender/weight/belt/format), `registrations`, `matches` (bracket graph via `next_match_id` / `loser_next_match_id`), `score_events` (append-only audit; idempotent `client_event_id`), `placements`, `ranking_points` (`source` = `bifa_plus` \| `federation`), `achievements`, `announcements` |
| News | `news_sources` (trust level + licence basis), `news_items` (headline/excerpt only, clustered), `articles` (verification, corrections, origin), `article_sources`, `editorial_log` |
| Engagement | `follows`, `notification_prefs`, `notifications` (unique `dedupe_key`), `push_subscriptions` |
| Media & commerce | `streams`, `products` (AED fils; store product mapping), `promo_codes`, `orders`, `entitlements`, `refunds` |
| Ops | `jobs`, `provider_cache` |

## 3. Roles & permissions

| Role | Scope |
|---|---|
| `super_admin` (platform owner) | Everything. Cannot be modified, demoted or suspended through the API. It is the only role that can create or demote `admin`, change security settings or reset MFA. `requireRole()` always admits it. |
| `admin` | All operational modules: tournaments, draws, results, rankings config, streaming, prices, finance, news, partners, settings (except security). MFA is required. |
| `editor` | News drafting and editing. Can publish only verified, non-official stories. Official/tournament announcements and unverified items need an admin. |
| `org_admin` | Their own organization only (enforced by `assertOrgAccess` on every query): athletes, documents, teams, coaches, registrations, transfer requests, schedules and results. No pricing or financial access. Cannot create official tournaments unless an admin grants `can_host_tournaments` and creates the tournament with them as host. |
| `referee` | Only matches assigned to them: score events, penalties, submit result. Results stay *unofficial* until verified. |
| `fan` / anonymous | Public read access. Fans can follow entities, set notification preferences and buy passes. |
| Scoring device | API key (hashed), bound to one competition area. Can post events only for a started match on that area. |
| Partner | Scoped allow-listed permissions; can never receive owner powers. |

## 4. Key flows

**Draw generation** (`services/draw.js`, pure and unit-tested):
* Seeding: ranking seeding when at least two entrants hold BIFA+ points, otherwise random. Admins can force either.
* Byes go to the top seeds via standard seed order.
* A local search minimises same-organization meetings. Cost is `2^(rounds − meetRound)`, and protected seeds never move.
* Formats: round robin (circle method); groups with snake seeding, pot-preserving org swaps and A1-v-B2 knockout sources; timed heats (serpentine, centre lanes).
* Lifecycle: `generated → (swap adjustments) → approved → published`. Publication notifies the participating organizations and followers.

**Scheduling**:
* Greedy assignment across competition areas.
* Respects daily windows, feeder-match completion plus rest, per-participant rest, and the group stage finishing before the knockout stage.
* `detectConflicts` reports area overlaps, double bookings, insufficient rest and out-of-window slots.

**Live scoring**: every event is
* authorised (assigned referee, admin, or bound device)
* idempotent (`client_event_id`)
* concurrency-checked (`expected_version`, so a stale version returns 409 with the current state)
* applied by the sport's engine
* appended to `score_events` with server and device timestamps
* broadcast over WebSocket

Undo voids an earlier event by replay, so the audit trail stays append-only. The browser runs the same engine module (`/js/shared/scoring.js`) for optimistic offline scoring with a persisted queue.

**Verification → rankings**:
1. The referee submits the result and it becomes `submitted`. Nothing progresses yet.
2. The admin verifies it. The winner advances, the loser goes to the third-place match, and group tables fill knockout slots.
3. When every match in a division is verified, placements and medals are written.
4. `ranking_points` are then awarded from the sport's `ranking_config`: placement points, participation, win bonus, rolling window.
5. Rankings read only `source='bifa_plus'`. Federation results need `source='federation'` and a separate verification process. They are stored separately and labelled differently.

**AI newsroom**: the pipeline runs poll → ingest (headline + ≤280-character excerpt only) → cluster (Jaccard ≥ 0.5 over 48 h) → summarise → decide → publish or queue → notify.
* Summaries are original EN + AR text produced by Claude with a JSON schema. The model **cannot** raise a story's verification level:
  * an official source in the cluster → `official`
  * at least N independent reliable sources → `confirmed`
  * a rumour-trust source, or the model flags the claim as speculative → `rumor`
  * otherwise → `unverified`
* Transfers are labelled `transfer_official` only when the story is `official` or `confirmed`.
* Rumours go to the review queue or are discarded, depending on the setting.
* When a story develops, the existing article is updated with a labelled correction note.
* Every step is written to `editorial_log`.

## 5. Security & compliance

* **Passwords and sign-in:**
  * Passwords use scrypt with per-user salt and a strength policy.
  * Accounts lock after repeated failures.
  * Sessions are opaque tokens stored as SHA-256 hashes.
  * TOTP MFA is enforced for admin roles.
* **Server-side authorisation and data handling:**
  * Every route is authorised server-side.
  * Validation allow-lists each field, which prevents mass assignment.
  * All SQL is parameterised.
* **Abuse and transport protection:**
  * CSRF: same-origin check and an `X-Requested-With` header on cookie-authenticated writes.
  * Rate limits: global, login, scoring and device. The limiter is in-memory, so use Redis when running more than one node.
  * Headers: CSP, HSTS in production, `X-Frame-Options`, `nosniff`.
* **Personal data and minors:**
  * Public athlete views never include DOB, the identity hash, documents or contacts.
  * Minors show only first name and last initial, with no photo or weight, and need a guardian-consent document before they can be registered.
  * Viewing a document is audited.
* **Payments:**
  * Card data never touches BIFA Plus servers (Stripe Checkout).
  * Orders become paid only through a signature-verified webhook that checks amount and currency.
  * Mobile digital goods must go through Apple and Google IAP, and no entitlement is granted without a verified receipt.
  * Pending-order velocity is capped.
* **Privacy rights:** data export and account deletion. Accounts are de-identified; order records are retained for financial obligations.
* **Retention:** expired sessions, old read notifications and processed raw news items are purged on a schedule.
* **Backups:** `VACUUM INTO` snapshots every 6 h, keeping the last 14. In production, use managed Postgres PITR as well.
* **UAE PDPL (Federal Decree-Law 45/2021) considerations:**
  * a lawful basis for processing
  * guardian consent for minors
  * a data-processing register (the audit log)
  * data-subject rights (export and delete)
  * cross-border transfer review for cloud providers
  * breach notification procedure

  Hosting in-region (UAE) is recommended. Have legal counsel validate this before launch.
