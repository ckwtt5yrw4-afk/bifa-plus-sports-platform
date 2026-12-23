# BIFA Plus – Delivery phases

Legend:
* ✅ **Built and tested.** Working now.
* 🔌 **Built, integration-ready.** Works once credentials or licences are supplied, and shows a setup state until then.
* ⏳ **Not started.** Planned.

Automated tests are in `tests/`; run them with `npm test` (17 passing). The *Acceptance* lines map to those tests or to manual checks.

---

## Phase 1 – Core platform ✅

**Deliverables:**
* Authentication: register, login, lockout, sessions, Bearer tokens for native clients
* TOTP MFA, mandatory for admins
* RBAC with six roles, plus device and partner scopes
* Branding module (upload and approve official logos, set colour tokens, setup banner until configured)
* Five-section navigation (desktop top nav and mobile tab bar)
* EN/AR with full RTL
* Admin dashboard shell, organization approval workflow
* Athlete registry: persistent IDs, duplicate detection and review/merge, private documents, transfers that preserve history, minor protections
* Coaches, teams
* Audit log, privacy export and delete

**Database:** `001_core.sql`.

**API:**
* `/api/auth/*`
* `/api/org/apply|mine|overview|athletes|coaches|teams|transfers`
* `/api/admin/organizations|users|athletes|duplicate-reviews|transfers|documents|brand-assets|settings|audit`

**Screens:**
* Sign-in, sign-up, MFA enrolment and challenge
* Org application, org portal tabs
* Admin modules: Overview, Organizations, Users & roles, Athletes, Branding, Settings, Audit
* Account and privacy

**Acceptance:**
* A fan cannot self-assign a role.
* Admin APIs return 401 for anonymous users, 403 for fans, and `mfa_enrollment_required` until MFA is set up.
* A pending organization cannot register athletes.
* One organization cannot edit another organization's athlete.
* A duplicate identity document returns 409 `athlete_exists_request_transfer`.
* The public athlete profile omits DOB and the identity hash.
* An approved transfer keeps ranking points.

## Phase 2 – Tournament system ✅

**Deliverables:**
* Tournament CRUD and status workflow; venues; competition areas
* Categories by age, gender, weight, belt and type, with a format per category
* Registration window and eligibility checks (gender, age at start, weight, belt, guardian consent, sport, capacity)
* Free registration, with paid-registration infrastructure disabled by setting
* Draw engine:
  * single elimination with byes, ranking seeding and same-org separation
  * round robin
  * groups → knockout
  * timed heats
  * admin swap → approve → publish
* Scheduler with conflict detection, manual reschedule (notifies affected users), auto-assignment of referees
* Eight sport-specific scoring engines with timers, penalties, rounds and decisions
* Referee console with an offline queue and conflict handling
* Electronic scoring-device ingest
* Append-only scoring audit
* Verification gate → bracket progression → placements, medals, achievements → configurable rankings (sport, gender, age, weight, skill, athlete, team, organization)
* Announcements that require admin approval

**Database:** `002_tournaments.sql`.

**API:**
* `/api/admin/tournaments*`, `/divisions*`, `/registrations/decision`, `/matches/:id`, `/results/pending`, `/matches/:id/verify|events`, `/referees`, `/devices`, `/sports`, `/announcements`
* `/api/org/registrations`
* `/api/referee/matches*`, `/device/events`
* `/api/public/tournaments|divisions|matches|live|rankings|athletes|search`

**Screens:**
* Tournament hub, tournament page (bracket, groups, heats, schedule, results, medals), live match scoreboard, rankings, athlete profile
* Referee list and scoring console
* Admin: Tournament (setup, registrations, draws, schedule), Results verification, Referees & devices, Sports & rankings, Announcements

**Acceptance:**
* A 7-entrant draw produces an 8-slot bracket with 2 byes to the top seeds.
* The draw is hidden before publication and locked after approval.
* The schedule has 0 conflicts.
* A stale `expected_version` returns 409, and a duplicate `client_event_id` is idempotent.
* Unverified results leave rankings empty.
* After verifying every match there is exactly 1 gold and 2 bronze, the winner has 60 points, and the tournament is `completed`.
* The ranking label states it is not federation-sanctioned.

## Phase 3 – Global sports 🔌

**Built:**
* Provider adapter interface plus a football-data.org v4 adapter (fixtures/results by date, live status, competitions, standings)
* Response caching with stale fallback, clearly labelled
* Coverage and status reporting
* My Sports: follow sports, competitions, clubs and athletes
* Personalised feed ranking and notification targeting

**Needed:**
* A commercial licence and API key for each provider (`FOOTBALL_DATA_API_KEY`)
* Adapters for tennis, cricket, basketball and combat sports (for example Sportradar, API-Sports or Stats Perform), each implementing the same 5-method interface in `server/integrations/sportsData.js`
* Separately licensed international federation rankings

**Acceptance (manual):**
* With no key, `/global` shows the setup notice and coverage table with zero rows of scores.
* With a key, matches for today refresh every 30 s, standings render, and following a competition sorts it first.

## Phase 4 – AI news 🔌

**Built:**
* Licensed feed registry with trust levels and licence basis
* 24/7 poller
* Duplicate clustering
* Deterministic verification rules
* Claude structured-output summaries in EN and AR (original wording, attribution)
* Auto-publish only for official or confirmed stories
* Rumour review queue or discard
* Corrections when stories develop
* Editorial controls: approve, edit, correct, suspend, remove, reject
* Complete editorial log
* Notifications for major and official transfer news

**Needed:**
* `ANTHROPIC_API_KEY`
* Feed URLs you are licensed or permitted to use
* Images only from licensed sources, with a credit (enforced)

**Acceptance:** an automated test with an injected summariser checks that:
1. a rumour source produces a `review` article labelled `transfer_rumor` even when the model said "official";
2. a later official source upgrades the same article to `official`/`published` with a correction note and two sources.

## Phase 5 – Streaming & payments 🔌

**Built:**
* Stream registry per tournament, area and match; free or paid access
* Manual ingest/HLS mode, or Mux-provisioned RTMPS ingest with adaptive HLS
* HLS player (native or hls.js) with a live score overlay and a court/mat/ring switcher
* Signed playback tokens for paid streams
* Upcoming-broadcast reminders
* Products in AED (event and tournament passes; registration-fee type reserved)
* Promo codes
* Stripe Checkout with a signature-verified webhook and amount/currency checks
* Entitlements, refund workflow, payment history, revenue reports
* Store-product mapping for Apple/Google IAP

**Needed:**
* Mux, or another provider adapter
* Stripe account plus webhook endpoint `/api/webhooks/stripe`
* Apple App Store Server API and Google Play Developer API credentials, and the receipt-verification SDK calls in `integrations/payments.js#verifyStoreReceipt`, which currently refuses all receipts on purpose
* UAE payment and VAT review

**Acceptance:**
* With payments disabled, checkout returns 503 `payments_disabled`.
* Without a processor, it returns `payment_provider_not_configured`.
* A 100 % promo grants an entitlement.
* An org admin creating a product gets 403.

## Phase 6 – Production launch ⏳

**Planned work:**
1. **Infrastructure:**
   * Migrate to managed PostgreSQL (schema is portable; see ARCHITECTURE §2).
   * Move rate limits and real-time fan-out to Redis.
   * Run the worker as one dedicated process (`WORKER=1`, API nodes `WORKER=0`).
   * Use object storage (S3-compatible, UAE region) for brand assets and private documents, with encryption at rest and a KMS-encrypted `mfa_secret`.
2. **Monitoring and quality:**
   * Monitoring: OpenTelemetry and Sentry at the central error handler, uptime checks on `/api/health`.
   * Security: dependency audit, OWASP ASVS L2 review, penetration test, secrets in a vault.
   * Performance: k6 load test of `/api/public/live` and WebSocket fan-out at the target concurrency.
   * Accessibility: WCAG 2.2 AA audit in both languages.
3. **Packaging:**
   * iOS and Android: Capacitor wrapper around the PWA, with native push (APNs/FCM) and StoreKit / Play Billing for passes.
   * Windows: Tauri or MSIX-packaged PWA.
   * Native clients use Bearer auth (`X-Client: native`).
4. **Release:** store listings, privacy labels, UAE PDPL legal review, runbooks.
