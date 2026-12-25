# Kaskazini Intel — Security & Safeguarding

## Role & Access Boundaries
- Admin panel lives at **`/Kaskazini`** (never `/admin`).
- Internal DB role slugs (`individual-agent`, `team-agent`, `super-agent`, `agentTier`) remain immutable; admin UI labels only are clarified.
- Commercial roles (`player-scout`, `player-agent`) are strictly denied full match video-tagging workspaces in `rbacFbac.ts` and limited to read-only Lab visuals.
- **Minor Safeguarding**: Paid commercial tiers (`pro` / `enterprise`) **never** bypass `minorSafeguarding.ts`. Viewing under-18 data requires both `verifiedPro === true` AND `canViewMinorData(user, opts)`.
- **Quiz Safe Play**: Players under 13 cannot create `quiz-players` DB records; unverified 13–17 minors default to `publicLeaderboardOptIn: false` and are excluded from public leaderboards and Elo.

## Headers, Embeds & Crawlers
- Non-embed routes keep `X-Frame-Options: DENY` and `frame-ancestors 'none'` in production.
- `/quiz/embed/:path*` omits `X-Frame-Options` and permits `frame-ancestors *` for partner iframes.
- `robots.ts` blocks aggressive AI/scraper user-agents and disallows internal paths (`/agent/`, `/admin-dashboard/`, `/demo/`, `/data-trove/`). The custom admin path (`/Kaskazini`) is intentionally **omitted** from `robots.txt` and protected with `X-Robots-Tag: noindex, nofollow` in `src/middleware.ts`. Compiled JS/CSS (`/_next/`) remains crawlable for SEO.
- `next.config.ts` sets `poweredByHeader: false` and `productionBrowserSourceMaps: false`.
- `src/payload.config.ts` disables unused GraphQL (`graphQL: { disable: true, disablePlaygroundInProduction: true }`).
- `src/middleware.ts` blocks hidden dot-file/folder probes (`/.env`, `/.git`, `/.htaccess`, etc.) with `404` and `X-Robots-Tag: noindex, nofollow`, while allowing `/.well-known/` for TLS/ACME/`security.txt`.
- Field-level `access: { read }` (not just `admin: { hidden: true }`) strips sensitive fields from REST API responses (e.g., `QuizPlayers.phoneCodeHash`, `phoneCodeExpires`, `birthYear`, `ErrorLogs.stackTrace`).

## Media, URLs & SSRF Hygiene
- Co-brand URLs enforce strict public `https://` validation (blocking `localhost`, `127.0.0.1`, `.local`).
- Co-brand logos accept PNG/JPG/WebP ≤ 1 MB and are loaded strictly from the resolved local `media/` directory (path-containment verified) before base64 encoding.
- Internal docs, specs, and reference screenshots live outside `public/` (archived uploads are stored in `docs/archive/aistudio-uploads/`). Never store internal notes or specs under `public/`.

## Incremental `overrideAccess` Hygiene
Prefer passing `user` + `overrideAccess: false` for new user-initiated flows. When server-side automation requires `overrideAccess: true`, wrap mutations with `runAuditedMutation()` in `src/lib/services/safeAudit.ts`.

## Always-In-Effect Engineering Invariants (from Playbook Pointer)
Follow these invariants on every change and pair new rules with a failing-then-passing test:
1. **State in DB, not process memory (R-01):** Authoritative state, idempotency keys, and counters live in PostgreSQL. Best-effort single-instance throttles (`rateLimit.ts`, `alertCooldownMap` in `observability/logger.ts`) are non-authoritative only and must move to Redis/DB before multi-replica scaling.
2. **Honest persistence (R-03):** Write helpers return `{ ok, error }`. Never return success for work not completed and avoid silent empty `catch {}` blocks on mutations/I/O.
3. **Atomic mutations (R-04):** State transitions use conditional updates (e.g., `UPDATE ... WHERE status = ...` checking affected row count) and SQL counters increment atomically (`x = x + 1`), not read-then-write (e.g., `apiFootball.ts` daily quota).
4. **No fabricated data (R-14):** Seed, sync, and import routines never invent missing outcomes or stats; missing data stays missing and is flagged.
5. **Secrets from env only (R-27):** Never hardcode secret/key literals or prefix private keys with `NEXT_PUBLIC_`. Production fails fast when `PAYLOAD_SECRET` is missing or `< 32` chars (`payload.config.ts`). `dualJoin.ts` has no fallback. Dev-only helpers use ephemeral `crypto.randomBytes(32)`.
6. **Password hashing (R-28):** Handled by Payload auth (`scrypt`/salted per user) with `maxLoginAttempts: 5` and 15-minute lockout + route rate limiting.
7. **Mutating route ordering (R-46):** Every mutating route enforces CSRF (`src/middleware.ts`), authentication, status check, capability check, and row-level scope — in that order, inside `try/catch`.
8. **Money in integer minor units (L-3):** Ledger amounts (`ClubObligations`, `CreditSeatLedger`) use exact integers; never use float arithmetic mid-flow.
9. **DB-backed idempotency keys (R-50):** Retriable mutations (e.g., `eloApplied`, `quest-reward`, obligation/credit ledgers) guard against replay in PostgreSQL.
10. **Bounded outbound calls (R-47, R-48):** External HTTP calls set explicit timeouts (e.g., 10s `AbortSignal.timeout` in `apiFootball.ts`), cap retries (`≤ 3`) with exponential backoff + jitter, and do not retry `4xx` responses.

## Edge & Infrastructure Checklist (Outside Next.js Repo)
- Route production traffic through Cloudflare (WAF + Bot Fight Mode / rate limits for `/.env`, `/.git`, `/Kaskazini/login` probes).
- On Nginx/Caddy/reverse proxies, deny dot-file requests (except `/.well-known/`) and ensure directory indexing (`autoindex off`) is disabled.
- Keep `/api` path as-is (renaming breaks frontend interactive routes, media `/api/media/file/**`, embeds, and cron integrations); protect via strict collection permissions, auth, and CSRF instead.

## Uploaded Spec & Markdown Policy
- Never silently ignore an uploaded `.md` file: inspect it, implement relevant invariants or note what is already covered, fold lasting rules into `docs/` or `lessons.md`, and explain why anything was deferred or retired.

