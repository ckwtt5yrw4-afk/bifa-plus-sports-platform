# BIFA Plus

A multilingual (English / Arabic, full RTL) sports platform. It combines:

- licensed global scores
- official UAE tournament administration (registration → draws → scheduling → live scoring → verification → rankings)
- an AI newsroom that publishes only verified news
- a BIFA+ assistant: an AI chat agent for visitors, in all six site languages
- live and on-demand video with admin-controlled monetisation
- personalised "My Sports" feeds and alerts

One backend and one database serve every client (web/PWA now; iOS, Android and Windows wrappers in Phase 6).

> **Status:** Phases 1–2 are fully working end to end. Phases 3–5 are built and integration-ready: each one runs against a real provider once credentials are configured, and shows a clear *setup required* state until then. Nothing in the product displays fabricated scores, rankings or news. See [`docs/PHASES.md`](docs/PHASES.md).

## Quick start

```bash
npm install
cp .env.example .env              # fill in what you have; everything is optional for local dev
ADMIN_PASSWORD='choose-a-strong-one1' npm run create-admin -- owner@your-domain "Platform Owner"
npm start                          # http://localhost:3000
npm test                           # engine unit tests + end-to-end API acceptance tests
```

1. Sign in as the owner. You will be asked to enrol an authenticator app, because MFA is mandatory for administrators.
2. Go to **Admin → Branding** and upload the official BIFA logo files and colour codes. The app deliberately ships *no* substitute logo and *no* assumed colours.
3. Configure integrations as credentials become available. **Admin → Overview → Integrations** lists what is connected.

| Capability | Env vars | Without it |
|---|---|---|
| Global football scores | `FOOTBALL_DATA_API_KEY` | Global Scores shows a setup notice and the coverage table |
| AI newsroom | `ANTHROPIC_API_KEY` | Feeds are still monitored and stored; editors publish manually |
| BIFA+ assistant (AI chat) | `ANTHROPIC_API_KEY` (same key), or paste it in Admin → Integrations | The chat button is not shown |
| Managed live streaming | `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET` | Admins register any RTMP ingest plus an HLS playback URL manually |
| Web payments (AED) | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Free streams and 100 % promo codes only |
| Mobile store purchases | `APPLE_IAP_KEY_ID`, `GOOGLE_PLAY_SERVICE_ACCOUNT` | Receipts are rejected (no entitlement is granted unverified) |
| Push notifications | `VAPID_PRIVATE_KEY` / `FCM_SERVER_KEY` | In-app and real-time (WebSocket) notifications only |

## BIFA+ assistant

A chat button ("Ask BIFA+") appears on every page once a Claude API key is connected: either paste it in **Admin → Integrations → AI (Claude)** (checked, then stored on the server only), or set `ANTHROPIC_API_KEY` on the server, which takes priority. The key never reaches the browser. The same page has the on/off switch.

- **What it knows:** everything the public BIFA+ pages show (about, founder, member countries, programmes, partners, events, knowledge hub). This is sent as a cached prompt, so repeat questions are cheap.
- **What it looks up:** published news, BIFA+ tournaments, live and upcoming matches, official rankings, venues, public search and licensed global scores. It uses the site's own public API, so it sees only what any visitor can see.
- **Rules (in `server/services/assistant.js`):** it never invents scores or statistics, it keeps status labels such as "documented", "planned" and "confirmed" as they are, it doesn't ask for personal data, and it replies in the visitor's language.
- **Settings:** `assistant.enabled` (on/off), `assistant.model` (default `claude-opus-5-6`), `assistant.daily_limit` (visitor messages per day, site-wide; default 2000). Each visitor is also limited to 20 messages per 10 minutes.
- **Static preview:** there's no server, so the assistant is not shown there.

## Repository layout

```
server/
  index.js            HTTP app, security headers, CSRF guard, rate limit, error handling
  db.js               SQLite connection + migrations (schema in migrations/*.sql)
  auth.js             scrypt passwords, sessions, TOTP MFA, RBAC guards
  realtime.js         WebSocket channels (match, division, tournament, stream, news, user)
  jobs.js             24/7 news monitor, reminders, retention, automated backups
  routes/             auth, public, me, org, referee (+ device ingest), admin
  services/
    sportsConfig.js   expandable per-sport rule sets (scoring engine, formats, ranking rules)
    scoring.js        8 pure scoring engines (shared with the browser for offline scoring)
    draw.js           seeding, byes, same-org separation, round robin, groups, heats
    tournament.js     draw → schedule → scoring → verification → progression → placements → rankings
    newsroom.js       feed monitor, duplicate clustering, verification rules, bilingual AI summaries
    notifications.js  preferences, de-duplication, hourly cap, fan-out
  integrations/       sportsData (football-data.org), streaming (manual, Mux), payments (Stripe, IAP), push
public/               SPA (vanilla ES modules, no build step), PWA manifest + service worker
tests/                node:test suites
docs/                 ARCHITECTURE.md, PHASES.md
```

## Static preview (GitHub Pages)

`npm run build:static` writes a server-free copy of the public site to `dist/`. It starts the server on a fresh, empty database, opens every public page in a headless browser (Playwright must be installed), and saves the answers those pages read. The copy:

- shows the same pages in all six languages, with data as of the build;
- has no sign-in, live scores or live updates;
- answers forms with a note asking visitors to email info@bifa.ai.

The `--base` option is the folder the site is served from (`/bifa-plus-sports-platform` for GitHub Pages). The published copy lives on the `gh-pages` branch.
