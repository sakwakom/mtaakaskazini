# Lessons Learned

## [2026-12-24] Observability, Multi-Admin Email Alerts, AuditLogs & ErrorLogs Setup

### Architecture & What Was Built vs. Reused
- **Reused (not duplicated):**
  - `src/app/api/health/route.ts` — deep DB health check (`SELECT 1` with 3s timeout, `Cache-Control: no-store`, `force-dynamic`, returns `200` when connected or `503` when degraded).
  - `src/app/readyz/route.ts` and `src/app/api/data-engine/readyz/route.ts` — readiness endpoints (`no-store`, no raw DB error leakage).
  - `src/components/ClientErrorBoundary.tsx` and `src/app/(frontend)/error.tsx` — zero-dependency offline-safe React crash boundaries reporting to `POST /api/logs/client-error` (wrapping `PitchCollector`, `FilmRoom`, and `MatrixTable`).
  - `src/lib/observability.ts` (`redactSensitive`, `hashIp`, `sanitizeRoutePath`, `sanitizeClientErrorPayload`, `buildHealthPayload`, `isSlowRequest`), `src/lib/logger.ts` (`createRequestId`, `logRouteEvent`, `logApiTiming`), `src/lib/rateLimit.ts`.
  - Domain audit collections `ImportAudits` and `MatchEventLedger`.
  - `resendAdapter` in `src/payload.config.ts` (uses `RESEND_API_KEY` for `payload.sendEmail`).
- **Added / Extended:**
  - `src/globals/ObservabilitySettings.ts` (`slug: 'observability-settings'`, group `System & Logs`, `isAdmin` read/update): `emailAlertsEnabled` master mute toggle, `cooldownMinutes` (`1–1440`, default `15`), and `alertRecipients` array (`email`, `name`, `minSeverity`: `critical|error|warning`, `active`).
  - `src/collections/AuditLogs.ts` (`slug: 'audit-logs'`, group `System & Logs`, append-only: `read: isEditorOrAdmin`, `create/update: () => false`, `delete: isAdmin`).
  - `src/collections/ErrorLogs.ts` (moved to group `System & Logs`; extended with `source` `client-crash|server-api|sync-worker`, `entityId`, `offlineQueueSize`, `resolved`, and `warning` severity alongside existing fields; `stackTrace` restricted to `isAdmin`).
  - `src/lib/observability/alerts.ts` — pure unit-testable alert recipient resolver, `ADMIN_ALERT_EMAILS` parser, severity ranker, cooldown deduplicator, and HTML escaper.
  - `src/lib/observability/logger.ts` — `logAuditEvent(payload, entry)` and `logAppError(payload, entry)` with redaction, Payload DB persistence, and throttled multi-recipient `payload.sendEmail` via `Promise.allSettled`.
  - `.env.example` — documented `ADMIN_ALERT_EMAILS=` fallback list.
  - Wired into:
    - `src/app/api/logs/client-error/route.ts` (routes through `logAppError` so client crashes persist and trigger throttled multi-recipient alerts; returns `400` on empty body, `413` on >16 KB).
    - `src/app/api/data-engine/events/sync/route.ts` (audits full & partial validation rejections; logs critical `sync-worker` failures on `500`).
    - `src/app/api/data-engine/matches/[id]/approve/route.ts` (audits `match.approved` / `match.rejected` governance decisions with before/after snapshots; logs `500` errors).
    - `src/app/api/data-engine/admin/upgrade-user/route.ts` (audits `admin.user_upgraded` role/tier/credit changes with before/after snapshots; logs `500` errors on `GET` and `POST`).
  - Migration: `src/migrations/20261224_150000_observability_settings_audit_alerts.ts` (registered in `src/migrations/index.ts`).
  - Unit tests: `src/lib/observability/alerts.test.ts` and extended `src/lib/observability.test.ts` (`12/12` pass via `npx --yes tsx --test`).

### Alert Routing Rules
- Configure recipients in Payload Admin at **`/Kaskazini` → System & Logs → Observability Settings** (NOT `/admin`).
- If `alertRecipients` is empty, `resolveAlertRecipients()` falls back to comma-separated `ADMIN_ALERT_EMAILS` (default `minSeverity: 'error'`).
- Setting `emailAlertsEnabled: false` mutes all outbound alert emails (including the env fallback) during maintenance.
- Pausing an individual recipient via `active: false` skips only that recipient.
- Alerts are deduplicated in memory by `source | route(no-query) | message(120 chars)` for `cooldownMinutes`.
- Outbound emails require `RESEND_API_KEY` to be configured; one failing address never blocks other admins (`Promise.allSettled`).

### Gotchas & Operational Rules
- **Admin path & roles:** Payload Admin lives at `/Kaskazini`. There is no `superadmin` role in `src/access/roles.ts`; use `isAdmin` for admin-only gates and `isEditorOrAdmin` for QA/editorial read access on `audit-logs`.
- **Database migrations:** `push: false` is enforced in `src/payload.config.ts`. All `select` fields in SQL migrations use `varchar` (matching `beforeSchemaInit`). Apply pending migrations in VS Code once `DATABASE_URL` and `PAYLOAD_SECRET` are set in `.env`: `npx payload migrate:status` then `npm run migrate`.
- **No `.env` in preview container:** `src/lib/articles.ts` falls back to an in-memory Payload mock when `DATABASE_URL` is absent (no `payload.db.pool`), so `/api/health` honestly returns `503` (`status: "degraded"`, `db: "disconnected"`) until connected to PostgreSQL.
- **Safety guarantees:** `logAuditEvent` and `logAppError` never throw or block primary requests. URL query strings/fragments are stripped (`sanitizeRoutePath`), raw IPs are salted-SHA256 hashed (`hashIp`), and tokens/secrets/PII are masked (`redactSensitive`).
- **Module coexistence:** `@/lib/observability` resolves to `src/lib/observability.ts`, while `@/lib/observability/logger` and `@/lib/observability/alerts` resolve inside `src/lib/observability/`. Do not create `src/lib/observability/index.ts`.

## [2026-12-25] Quiz Phase 4: County/Country Geo, 1v1 Country Lead, Quests, Live Trivia Night & Elo

### Key Decisions & Privacy Rules
- **Reused canonical geo lists:** `src/lib/counties.ts` (47 Kenya counties + `matchCounty`/`isKenya`) and `src/lib/countries.ts` (`COUNTRIES`, `COUNTRY_OPTIONS`, `matchCountry`). Do not duplicate them.
- **IP geo-hint requires confirmation:** `GET /api/quiz/geo-hint` reads only edge CDN geo headers (`cf-ipcountry`, `x-vercel-ip-country`, `x-vercel-ip-country-region`, `x-vercel-ip-city`, `accept-language`) and never reads, logs, stores, or returns raw IP addresses. Always returns `confirmed: false` (`Cache-Control: no-store`). Players must explicitly confirm country/county via `LocationConfirmCard` on `/quiz/profile`.
- **Aggregate County Leaderboard privacy:** `countyRankings()` and `/quiz/counties` include only players with `locationConfirmed: true` and `country = Kenya`, and emit zero individual player identifiers (no IDs, usernames, phones, or emails). Groups only appear under **Opted-in Groups** when `showOnCountyBoard: true` and `county` is set.
- **Country-vs-Country 1v1 & Elo:** `/quiz/challenge/[id]` renders `computeCountry1v1Lead()` when 2+ countries are represented. `closeIndividualChallenge()` updates `eloRating`/`eloMatches` idempotently via `eloApplied` on completed 2-player matches. Elo display unlocks once `dailyActivePlayers >= 20` (or `QUIZ_ELO_FORCE_ENABLED=true`).
- **Quests & Live Trivia Night:** Added `quiz-quests` (with idempotent `quest-reward` ledger payouts) and `quiz-trivia-nights` (linked to `events`, polled every 5s via `TriviaNightAutoRefresh` without a separate WebSocket server). Answer keys are graded strictly server-side and never sent to team clients before reveal.
- **Migration:** `src/migrations/20261225_010000_quiz_phase4_geo_quests_trivia_elo.ts` (registered in `src/migrations/index.ts`; apply with `npm run migrate` once `.env` is connected).

## [2026-12-25] 4-Layer Quiz Ratings, Safe Play, Scouting Tiers & Production Hardening

### Key Decisions & Invariants
- **4-Layer Leaderboard (`/quiz/leaderboard`):** Separated difficulty-adjusted **Solo Skill Rating** (active Day 1, starts at `1200`, updates `quiz-players.soloRating` and `quizzes.difficultyAvgPct`), **Specific Quiz High Scores** (score + fastest time), **Groups & Counties**, and **1v1 Arena Elo** (rolling 7-day active player window `>= 20` or `QUIZ_ELO_FORCE_ENABLED=true`, auto-settles when both players finish in `actions-play.ts`). Added `'yearly'` (`Year wrap`) period in `quizCore.ts` and `quizRank.ts`.
- **Neutral Age-Band Gate & Safe Play (`quizSafety.ts`, `AgeBandGate.tsx`):** Birth year stored only in `sessionStorage` before signup. Under-13 players are blocked server-side from creating `quiz-players` rows and play directly in Zero-PII Guest Safe Play. Players aged 13–17 default to `isMinor: true` and `publicLeaderboardOptIn: false` and are excluded from public leaderboards/Elo until `guardianVerified: true`.
- **Scouting Roles & Tier Permissions (`ScoutingTierPermissions` global):** Existing DB role strings (`individual-agent`, `team-agent`, `super-agent`, `agentTier`) remain untouched—only admin UI labels changed (`Data Tagging Operator`, `Club Data Operator`, `Lead Data Supervisor`). Commercial roles (`player-scout`, `player-agent`) get read-only Lab visuals access via `canAccessLabVisuals()` and are denied video tagging in `rbacFbac.ts`. Paid tiers **never** bypass `minorSafeguarding.ts` (`canCommercialUserViewMinorStats` requires both `verifiedPro === true` and team authorization).
- **CORS-Safe Co-Branding:** `src/lib/dataEngine/brandLogoDataUri.ts` reads validated local PNG/JPG/WebP logos (`<= 1 MB`, path-containment checked) as inline base64 data URIs for `VisualsBuilder` PNG exports. White-label mode hides only the diagonal watermark while preserving `"Powered by Kaskazini Intel"`.
- **Caching, Headers & Crawlers:** Removed blanket `force-dynamic` from `livescores/layout.tsx` and `startups/layout.tsx`, added guarded `revalidatePath`/`revalidateTag` in `cron/livescore/route.ts` and `StartupRaises.ts`, made `apiFootball.ts` quota updates atomic via conditional SQL + 10s fetch timeout, scoped `next.config.ts` headers so `/quiz/embed/:path*` allows `frame-ancestors *`, blocked AI scrapers & internal surfaces in `robots.ts`, updated `/privacy`, and added `/terms`, `/dmca`, `/accessibility`, `src/lib/services/safeAudit.ts`, and `docs/*.md`.
- **Migration:** `src/migrations/20261225_070000_ratings_safety_scouting_tiers.ts` (registered in `src/migrations/index.ts`; apply in VS Code with `npm run migrate`).

## [2026-12-25] Retired `scripts/archive/` (43 One-Off Scripts) & Repository Cleanup

### What Was Distilled Before Deleting `scripts/archive/`
All 43 one-off scripts remain recoverable in Git history, while their operational lessons live here:
- **Never bypass Payload migrations (`fix-all-locked-docs.mjs`, `fix-locked-docs.mjs`, `fix-stadiums-rels.mjs`, `fix-all-stadiums-columns.mjs`, `fix-stadiums-nulls.mjs`, `add-indexes.mjs`):** Ad-hoc schema edits caused `payload_locked_documents_rels`, `stadiums_rels`, missing columns, and `NULL` `stadiums.location` values to drift out of sync. Keep `push: false` and put every table, column, default, and index change through reviewed files in `src/migrations/` (checked by `scripts/migration-guard.mjs`). The index changes in `add-indexes.mjs` are already paired with `src/migrations/20261111_143802_add_performance_indexes.ts`.
- **Normalize team & player names explicitly (`reconcile-kenya-cup-men.mjs`, `apply-image-lineups*.mjs`, `fix-rugby-orphans.mjs`, `link-all-rugby-stadiums.mjs`, `link-masaku.mjs`):** Kenyan club names vary across posters and feeds (e.g., `Kenya Harlequin FC` / `Kenya Harlequin` / `Kenya Harlequins`, `KU Blak Blad` / `KU Blakblad`). Always apply deterministic normalization (`normName`) and alias maps before matching teams, players, or stadiums, and prefer `--apply` opt-in dry-runs.
- **Explicit Nairobi timezone (`fix-kenya-cup-kickoffs.mjs`, `fix-harambee-fixtures.mjs`, `reconcile-kenya-cup-men.mjs`):** Always write kickoff timestamps with explicit `+03:00` (`Africa/Nairobi`) offsets so fixtures don't shift by 3 hours in UTC.
- **Prefer single-statement SQL for bulk derived repairs (`fix-labels-sql.mjs`, `fix-police-sql.mjs`):** Derived fields like `squad_players.display_label` (`name (#shirt_number)`) and batch corrections are much faster and safer as a single transactional SQL statement than looping per-row Payload updates—and always run targeted read-only audits (`scripts/reports/`) before mutating records.
- **Avoid repeating lineup script versions (`apply-image-lineups.mjs` through `-v11.mjs`, `add-rugby-stadiums*.mjs`):** Keep repeatable templates in `scripts/fixtures/` and `scripts/imports/` instead of saving numbered one-off copies in the repo.

### Repository & Documentation Hygiene
- Removed `scripts/archive/` (43 superseded one-off scripts), `patches/`, root AI/context dump `.txt` files, `.agent-verify.png`, unused `bun.lock`, duplicate root copies (`schemaLock.ts`, `favicon.ico`, `migration-guard.mjs`, `migrate-safe.ps1`), ad-hoc root scripts (`get-files.ps1`, `update-charts.ps1`, `export_supabase.py`), and stale scratch notes/briefs (`SESSION_SUMMARY_2026-12-21.md`, `HANDOFF_WIDGETS.md`, `DATA_ENGINE_HANDOFF.txt`, `public/Kaskazini_Intel_Feature_Brief.docx`).
- Updated `.gitignore` to ignore `*-context*.txt`, `*_dump.txt`, `context-dump.txt`, `startup-bundle.txt`, `kpl-*.txt`, and `.agent-verify.png`, and deduplicated `NEXT_CHAT_CONTEXT.md`.
- Trimmed `README.md` from ~12,875 lines (14+ repeated directory-tree dumps) down to the concise setup guide and fixed the admin path note from `/admin` to `/Kaskazini`.

## [2026-12-25] Playbook Invariants, Public-File Relocation & Hardening Audit

### Applied Changes
- **Relocated uploaded files out of `public/`:** Moved `public/assets/aistudio/` (8 `.md` files + 10 screenshots) to `docs/archive/aistudio-uploads/` so internal specs/handoffs are no longer downloadable on the live web.
- **Folded `playbook-pointer_349cc448.md` invariants into `docs/SECURITY.md`:** Documented all 10 core invariants (R-01, R-03, R-04, R-14, R-27, R-28, R-46, L-3, R-50, R-47/R-48), the edge/infrastructure checklist (Cloudflare WAF, Nginx/Caddy dot-file deny), and the rule to never silently ignore uploaded `.md` files.
- **Next.js & Payload hardening:** Explicitly set `productionBrowserSourceMaps: false` in `next.config.ts` (`poweredByHeader: false` was already set); disabled unused GraphQL (`graphQL: { disable: true, disablePlaygroundInProduction: true }`) in `src/payload.config.ts`.
- **Crawler & scanner protection:** Removed `/Kaskazini` from `src/app/robots.ts` so scanners do not discover the custom admin route; added `src/lib/requestSecurity.ts` + `middleware.ts` to emit `X-Robots-Tag: noindex, nofollow` on `/Kaskazini` and return `404` for hidden dot-file probes (`/.env`, `/.git`, `/.htaccess`, encoded `%2e` variants) while keeping `/.well-known/` open.
- **API field privacy & client-error hardening:** Added field-level `access.read` restrictions to `QuizPlayers.phoneCodeExpires` (`() => false`) and `QuizPlayers.birthYear` (`isAdmin`) because `admin.hidden: true` alone does not strip REST responses. Switched `src/app/api/logs/client-error/route.ts` to hardened `getClientIp(req.headers)` from `@/lib/requestIp` and removed the hardcoded `'kaskazini-obs'` salt fallback.
- **Tests:** Added `src/lib/requestSecurity.test.ts` and a hardening invariant check in `tests/int/architectureInvariants.int.spec.ts`.

### Deliberate Non-Changes
- Did **not** rename `/api` (would break 30+ client fetches, `/api/media/file/**` images, embeds, cron hooks, and tests). Protected instead by collection permissions, CSRF checks, and auth.
- Kept interactive client fetches (live tagging, Film Room, quiz actions, error reporting, analytics) while keeping public SEO/content pages server-rendered.
- Noted `alertCooldownMap` (`src/lib/observability/logger.ts`) and `rateLimit.ts` as non-authoritative single-instance in-memory throttles; move to Redis/DB when scaling horizontally.

## [2026-12-25] Preview Crash Fix: `sw-collect.js` Poisoned Webpack Dev Chunks
- **Root cause:** Visiting `/agent` registered `/sw-collect.js` (`scope: '/'`) with `ki-collect-shell-v3`, which only treated `localhost`/`127.0.0.1` as dev and cached ALL `/_next/static/` chunks **cache-first forever** on `ais-dev-*.run.app`. After dev restarts, `webpack.js?v=<ts>` loaded fresh while un-hashed dev chunks (`app-pages-internals.js`, `app/(frontend)/layout.js`) came back stale from SW cache, throwing `TypeError: Cannot read properties of undefined (reading 'call')` at `options.factory`.
- **Fix:**
  - Bumped `public/sw-collect.js` to `ki-collect-shell-v4` (purges `v3` on activate), skipped `/Kaskazini`, bypassed SW caching completely for `/_next/static/` on dev/preview hosts (`localhost`, `127.0.0.1`, `ais-dev-*`, `*.run.app`), and only cached production `/_next/static/` responses with `Cache-Control: immutable`.
  - Updated `CollectorHub.tsx` to unregister SW + clear `ki-collect-*` caches on dev/preview hosts and use `updateViaCache: 'none'` in production.
  - Added `allowedDevOrigins` for `*.run.app` and `Cache-Control: no-store, must-revalidate` for `/sw-collect.js` in `next.config.ts`.
  - Moved `middleware.ts` -> `src/middleware.ts` (required for Next.js `src/app/`) and returned `404` on unused `/api/graphql` and `/api/graphql-playground` routes.



