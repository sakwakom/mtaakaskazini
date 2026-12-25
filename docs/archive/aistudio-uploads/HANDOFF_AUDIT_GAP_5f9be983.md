# Kaskazini Intel: audit follow-up handoff (gap fixes)
Updated 16 Dec 2026. Paste this with PROJECT_NOTES.md and HANDOFF_AUDIT.md into a new chat. Keep replies short, no secrets in chat, never patch a file you have not seen.

## 1. Where the repo stands
- GitHub `origin/main` = **eec2225** ("fix: sync package-lock.json with package.json (sanitize-html)"), pushed. Below it: d3e66be ("configure production deployment and container migration runner").
- The audit commits from the earlier chat (local **e9bc59f** "audit batch 2", 7fbde6b "before audit fixes") are NOT in main: `git reset --hard origin/main` replaced them with the AI Studio version. Decision: GitHub's AI Studio version is the baseline; nothing is recovered. (`git branch audit-safety e9bc59f` would keep them if ever wanted.)
- `audit3.zip` (old batch 3) is OBSOLETE: do not run it (it expects the old `middleware.ts`).
- Applied locally, NOT pushed at the time of writing: **audit4** (committed), **audit5** (applied, tsc clean), then **audit6** (section 5b) to turn the last two red tests green.
- Production `Dockerfile` uses `node:22.17.0-alpine`; the dev machine runs Node 20.20.0 (EBADENGINE warning for `sanitize-html`, harmless locally; upgrade local Node to 22).
- `npm audit`: 31 vulnerabilities (6 critical, 6 high), not triaged. Do NOT run `npm audit fix --force`. Next: `npm audit --omit=dev`.
- ESLint: 129 errors / 655 warnings, all pre-existing (`react/no-unescaped-entities` 67, `react-hooks/set-state-in-effect` 19 in data-engine files, `react-hooks/purity` 19 `Date.now()` in server components, `error-boundaries` 14, `static-components` 4, `prefer-const` 2 at `clubData.ts:147`, `immutability` 2, `no-html-link-for-pages` 1). Not urgent.

## 2. Mistakes made in the session (so they are not repeated)
- I told the owner to `git restore package-lock.json`, discarding the lockfile `npm install` had fixed (GitHub's lock was missing `sanitize-html`). Fixed in eec2225.
- `git reset --hard origin/main` discards local commits not on GitHub. Before any pull/reset: `git status`, `git log origin/main..HEAD`, safety branch.
- I claimed the root `middleware.ts` had been "removed". `git log --diff-filter=D -- middleware.ts` is empty: it **never existed on GitHub**; it lived only in the lost local commits, so the CSRF check was never deployed.

## 3. AI Studio audit pass: what is on GitHub (verified against eec2225)
| Item | State |
|---|---|
| `cronAuth` in all 4 cron routes | DONE |
| Media create/update/delete staff-only | DONE |
| `team-stats` staff-only; matrix route without `Math.random` | DONE |
| `lookups` route | DONE: `resolveLookupCollection` in `src/lib/adminDashboardSecurity.ts` requires a user, requires staff, uses an explicit allow-list (staff and editor-only lists, `hasOwnProperty`), plus `overrideAccess:false`. Matrix filters/sort are allow-listed too |
| `/live/[id]` rate limited; `track-view` and `my-route` removed | DONE |
| Login limiter | DONE differently: Users `beforeOperation` hook and `/api/auth/login` (5/min per IP, Turnstile, zod, `maxLoginAttempts` 5, `lockTime` 15 min, generic error message) |
| Login redirect | DONE: `sanitizeRedirectPath` rejects `//`, `/\`, backslash, `%5c`, `://`, control chars, off-origin |
| Polls | DONE differently: partial ballot kept, voter told "Only part of your ballot could be saved"; ballots reconciled from distinct voters |
| sms/hit logging, site URL via `getSiteUrl()` | DONE |
| Security headers | in `next.config.ts` `headers()` |
| Root `middleware.ts` / CSRF | NEVER on GitHub (see audit5) |
| Users collection create/update/delete/unlock access | MISSED (see audit4) |

## 4. audit4 (`apply-audit-gap.mjs`), applied by the owner; tsc clean
Result of the owner's run: both new tests pass (`usersAccess`, `cspHosts`); AI Studio's own Users test still passes.
1. **Users access (critical).** Any signed-in user could `PATCH /api/users/<id>` (email/password are not field-protected = account takeover) or delete any user. Now `create`/`delete`/`unlock` admin-only, `update` admin any record, others only their own. Pure rules in `src/access/userAccess.ts`; test `tests/int/usersAccess.int.spec.ts` (verified against the real `roles.ts`, whose `isAdmin` accepts `role` or `roles`). Sign-up uses the Local API and is unaffected.
2. **CSP** in `next.config.ts` was enforced but `frame-src` allowed only YouTube + Turnstile (every other embed host and GA4/Clarity/Bing/Facebook `connect-src` would be blocked). Now report-only by default, `frame-src` generated from `src/lib/embeds.ts` (18 hosts), analytics hosts completed, `worker-src`/`media-src`/`manifest-src`/`form-action` added, `frame-ancestors 'none'` kept in production. Enforce with `CSP_ENFORCE=true` set BEFORE the build (Next evaluates `headers()` at build). Guard: `tests/int/cspHosts.int.spec.ts`.
3. `poweredByHeader: false`; HSTS `max-age=31536000; includeSubDomains` (preload dropped); `.env.example` gets `CSP_ENFORCE=false`.

## 5. audit5 (`apply-audit-final.mjs`), run AFTER committing audit4 locally
Why: after audit4 the owner's `vitest run` had 3 failures, all in AI Studio's `restOfSiteAuditFixes.int.spec.ts`: RS-02 (my CSP header rename), RS-15 (`.env.production.example` missing), RS-01 (5 s timeout under load; passes alone in 3 s).
1. **CSRF (`middleware.ts` + `src/lib/csrf.ts`).** Matcher is `/api/:path*` only. A write (non GET/HEAD/OPTIONS) is rejected with 403 only when it carries cookies AND is cross-site (`Sec-Fetch-Site: cross-site`, or Origin host != Host when that header is absent). Cookie-less calls (cron drain with Bearer, the CV webhook) are never blocked. Payload's login cookie is SameSite=Lax, so this is a second layer. Test `tests/int/csrf.int.spec.ts` (6 cases).
2. **Unsubscribe.** A GET with `?token=` unsubscribed at once, so mail scanners/link previews could unsubscribe people. Now the page only shows "Confirm unsubscribe"; the existing `unsubscribe` server action (reads `token` from the form, redirects to `?done=1&status=`) does the work. Unused `unsubscribeByToken` import removed from the page.
3. **RS-02 test** accepts either CSP header name (report-only until `CSP_ENFORCE=true`), same assertions otherwise.
4. **`.env.production.example`** created from `.env.example` at apply time (placeholders only, site URL and DB host changed to placeholders) because the RS-15 test expects it and it was never committed.
Sandbox testing (real committed files, CRLF and LF): dry run, apply, rerun (nothing to do), dirty tree refused, existing different `middleware.ts` never overwritten, changed anchor refused (0 files written), missing `.env.example` refused. The real `middleware.ts` was run against a Next stub (cross-site cookie POST = 403; same-origin login, Bearer cron POST, cross-site GET all pass). NOT verified: real Next runtime, `tsc` against Payload types, a real mail client for unsubscribe.

## 5b. Result of the audit5 run and audit6 (`apply-audit-tests.mjs`)
Owner's vitest after audit5: 105 passed, 2 failed. RS-02, RS-15 (so the CI workflow exists), `csrf`, `usersAccess`, `cspHosts` all pass. Two left:
- **RS-04 / RS-17** (`restOfSiteAuditFixes.int.spec.ts:192`): the test read the unsubscribe page source and asserted it contains `unsubscribeByToken`, i.e. it pinned the old unsubscribe-on-GET behaviour that audit5 removed. My miss: I changed a page without grepping the tests for it first. audit6 replaces that line with `not.toContain('unsubscribeByToken')` + `toContain('action={unsubscribe}')` (checked against the patched page).
- **RS-01**: timeout (7.6 s vs the 5 s default; passes alone in 3 s). audit6 adds `testTimeout: 20_000` to the `test` block of `vitest.config.mts`.
Both edits tested in the sandbox on the owner's exact lines (CRLF and LF, rerun, dirty tree and changed anchor refused). The audit5 banner printed "Audit gap fixes" instead of "Audit final": cosmetic only. Lesson for the next batch: grep `tests\` for every file a script touches before shipping.
After audit6: `npx vitest run` should be fully green; then commit, `backups/` check, push (steps in the audit6 README).

## 6. Manual checks (about 5 minutes)
- After audit6: `npx tsc --noEmit` clean, then `npx vitest run` fully green (RS-15 already passes, so the CI workflow exists).
- As a **reader** (not admin) in the browser console: `fetch('/api/users/1',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'x'})}).then(r=>r.status)` must be **403**; the same on your own id must be **200**.
- Sign up a test user (must still work), log in, log out.
- Open `/unsubscribe?token=<a real subscriber token>`: shows the button, does NOT unsubscribe on load; pressing it shows "Unsubscribed".
- `npm run dev`, DevTools > Network: a page carries `content-security-policy-report-only`, no `x-powered-by`. Console: open an embed article, a stadium map page, sign-up (Turnstile); send every `[Report Only] Refused to ...` line before ever setting `CSP_ENFORCE=true`.
- Then commit, run `git log --stat origin/main..HEAD | Select-String "backups/"` (must print nothing), push.

## 7. Still open
1. `npm audit --omit=dev` triage; Node 22 locally.
2. Enforce the CSP after the report-only console is clean.
3. Optional: guard test that every collection defines access (the old `accessLock`), mojibake in comments (`hit/route.ts`, `AuthForms.tsx`; cosmetic), ESLint backlog, regenerate the schema lock ("26 new fields not in the lock").
4. `Users.ts` on GitHub has no `billingExempt` (the old local tree had it, with a pending migration that no longer applies).

## 8. Rules that still apply (PROJECT_NOTES.md)
Commit before every batch; `*.bak` and `backups/` never committed; DB changes only by migration with a 2-place backup; never `migrate:down`/`refresh`/`fresh`; `npx tsc --noEmit` on its own line; one `& { }` block per paste; never paste command output into the shell.
