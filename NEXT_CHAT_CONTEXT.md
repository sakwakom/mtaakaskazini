# Kaskazini Intel - Complete Project Context & Handoff

## 1. Core Tech Stack & Environment
- **Framework:** Next.js 15.1 (App Router)
- **CMS:** Payload CMS 3.x (Local API)
- **Database:** PostgreSQL on Supabase. **CRITICAL:** Must use the Transaction Pooler port (`6543`), and `max: 5` in `payload.config.ts` to prevent `EMAXCONNSESSION` crashes.
- **Styling:** Tailwind CSS v4, custom `--ki-*` CSS variables, Recharts.
- **Environment:** Windows PowerShell (`C:\Projects\mtaakaskazini`). Use **`npm` ONLY**. Do not use `pnpm` (it corrupted `node_modules` previously).

## 2. Working Rules & Conventions
- **Database Changes:** `push: false` in Payload config. Migrations only. Back up first, check `up` SQL for destructive commands, set `down` to `SELECT 1`.
- **PowerShell:** Always use `$u8 = [Text.UTF8Encoding]::new($false)` for reading/writing files. Never use built-in aliases (`rm`, `sc`, etc.) for custom functions. 
- **Patching:** Never use regex to patch a file you haven't seen. Read the file first, then apply changes. If a string match fails, use line-by-line insertion.
- **Validation Overrides:** When running scripts, use `context: { skipStadiumCheck: true, skipClashCheck: true, skipScoreCheck: true, skipLineupCopy: true, skipCompleteCheck: true }` to bypass strict UI validations during bulk imports.

## 3. Major Fixes Applied (Do not revert these)
1.  **DB Connection:** `payload.config.ts` has `max: 5` and `idleTimeoutMillis` to prevent Supabase pool exhaustion.
2.  **Math/Standings:** Postgres returns scores as strings, causing `"3" === 3` to fail. We wrapped all score calculations in `Number()` inside `teamResults.ts`, `standings.ts`, and `teamStats.ts`.
3.  **Double-Swap Bug:** Removed the home/away swapping in `StandingsTabs.tsx` `parseScore` because `teamResults` already normalizes the scores from the team's perspective.
4.  **Next Match Widget:** Fixed `StandingsTabs.tsx` to use fuzzy name matching (`isSameTeam`) and filter out matches older than 3 hours.
5.  **Lineup Auto-Drafts:** `Lineups.ts` auto-generates a draft for the next fixture when the current one is marked `complete`. Manual drafts are allowed.
6.  **Turbopack:** Moved to `experimental: { turbo: true }` in `next.config.ts` for Next 15.1 compliance.

## 4. Data & Business Rules
- **Shirt Number Priority:** When importing squads/lineups, match players by **Shirt Number FIRST**, then by fuzzy name. If a shirt number mismatch occurs, reject the fuzzy match and create a new player (or skip). If a duplicate shirt number exists on a poster, create the second player *without* a shirt number to avoid DB constraint crashes.
- **Gender & Sport Locks:** Matches must be linked to the correct competition. Scripts must verify teams are Men's/Women's and Football/Rugby before proceeding.
- **Kenya Cup Rugby Kickoffs:** Women's = 12:00, ESS = 14:00, Men's = 16:00. 
- **TBC Fixtures:** Imported as `postponed`. Dates are inferred from other matches in the same round, or fallback to `2099-12-31`.

## 5. Validation Strategy (Current Focus)
- **The Problem:** `beforeChange` hooks only show a generic top-right toast (e.g., "Updated 4 of 5") during bulk edits. They do not highlight the specific field.
- **The Solution:** Move validations to field-level `validate` functions. This highlights the exact dropdown in the UI and shows exact errors even in bulk updates.
- **Pending Implementation:** 
  - Add `stadiumRule` field validation to `Matches.ts` to catch clashes when only the stadium changes.
  - Add `teamRule` field validation to `Matches.ts` to catch sport/gender mismatches.
  - Improve all error messages to be highly specific (e.g., "Substitution error: Please select the player coming OFF").
  - Write a `bulk-update-stadium.mjs` script that reports exactly which matches succeeded and which failed, with reasons.

## 6. Dashboard Widgets Plan (Next Up)
- **The Goal:** Create custom Payload admin widgets for different roles.
- **Admin/Editor Widgets:** Data Health (missing stadiums, lineups, CRs), Today's Fixtures, Live Now, Pending Review, My Drafts, KPL Standings Snapshot.
- **Frontend Dashboards (Non-Admin):** Quiz Players (`/quiz/profile`), Newsletter Subscribers (preferences), Poll Participants (history).
- **Role Layout:** Use `defaultLayout({ req })` in `payload.config.ts` to show different widgets based on `req.user.roles`.

## 7. Script Structure (Project Root)
- **`/scripts/reports`**: Read-only audits (e.g., `audit-finished-matches.mjs`, `find-ulinzi-matches.mjs`).
- **`/scripts/fixtures`**: Fixture syncs (e.g., `sync-wnsl-round6.mjs`).
- **`/scripts/imports`**: Bulk data imports.
- **`/scripts/lineups`**: Lineup and event builders.
- **`/scripts/archive`**: One-off fixes.