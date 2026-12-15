# Kaskazini Intel: Project Notes & Data Engine Handoff

## 1. Stack & Environment
- Next.js 15.1.0, Payload 3.23.0 (Local API, /admin), Postgres on Supabase, Tailwind v4, Windows PowerShell (C:\Projects\mtaakaskazini).
- Test runner: npm run test:int (NOT pnpm). Typecheck: npx tsc --noEmit.
- Theme (src\app\(frontend)\styles.css): PACER DARK ONLY. --color-bg #101a14, --color-accent #83c68e (mint), --color-text-main #ffffff.
- CRITICAL CSS GOTCHA: .kicker in styles.css is unlayered with color: var(--color-accent) (#83c68e), which overrides Tailwind text-* utilities. NEVER put .kicker on buttons or solid badges. Use font-mono uppercase tracking-widest instead, with bg-[#83c68e] text-[#101a14] for mint CTAs and bg-[#0a0f0c] for inputs/panels.

## 2. Working Rules
- DB push is false: schema changes ONLY via migration (pg_dump using DATABASE_URL from .env; never paste URI/secrets in chat; npx payload migrate:create; scan up SQL for DROP|DELETE|TRUNCATE; replace down with SELECT 1;; ADD COLUMN -> ADD COLUMN IF NOT EXISTS; npx payload migrate; npm run generate:types; npx tsc --noEmit; npx payload migrate:status). Never run migrate:down/refresh/fresh. Never accept DROP COLUMN show_tabs_*.
- Select options are varchar in Postgres (beforeSchemaInit converts enum -> varchar): adding options needs NO migration; new fields/tables DO.
- PowerShell: wrap patches in & { $ErrorActionPreference = 'Stop'; ... }; use $u8 = [Text.UTF8Encoding]::new($false); anchor paths to (Get-Location).Path and [IO.Directory]::CreateDirectory for [id]/[token] folders; never patch an unseen file; require 1 exact anchor match; never name helpers Rd/Sc/Gc/Ls/Rm; use Where-Object instead of piping two Select-Strings.
- Git: NEVER commit backups/, supabase_csv_exports/, *.bak. Leave uncommitted patch-13 & importer files untouched by staging ONLY Data Engine paths with git add -- ...
- Sport slugs: football is football-livescores (match with /^football/i). Next.js: page.tsx and route.ts cannot share a folder.

## 3. Data Engine Built (Steps 1-9)
- Step 1 (migration 20261121_142012_add_data_engine_shadow_ledger applied): Users kept role intact and added roles (hasMany: reader, author, editor, admin, team-agent, super-agent), agentTier (free|pro|enterprise), verifiedAgent (checkbox). Added src\access\roles.ts helpers (hasRole, isAdmin, isEditorOrAdmin, isStaff, isAgent, isSuperAgent, isVerifiedAgent) and collections AgentCompetitions, AgentInvites, AgentMatches, MatchEventLedger (append-only eventUuid UUIDv7 unique, ledgerStatus resolved|pending_outcome|revoked, linkedEventUuid, revokesEventUuid, pitchX/pitchY).
- Step 2: src\lib\dataEngine\dictionary.ts & compiler.ts + tests\int\dataEngineCompiler.int.spec.ts (Football /Wyscout + Rugby Opta/RWC/Nicholls compilation).
- Step 3 (commit a758489): tiers.ts, auth.ts (Payload cookie session auth), promote.ts (Global Matches & Competitions listing: other), REST endpoints under src\app\api\data-engine\* + tests\int\dataEngineTiers.int.spec.ts.
- Step 4 (commit 1d7f073): PWA (src\app\manifest.ts, public\sw-collect.js, public\collect-icon.svg, offlineQueue.ts IndexedDB), /collect Hub, /collect/invite/[token], /collect/[id] Pitch Collector, AuthForms.tsx safe ?next=.
- Step 5 (commit ff90694): /collect/[id]/report (MatchReportView.tsx Print/PDF + CSV), /collect/players (cross-match profiles), Header.tsx top bar link.
- Step 6b (commit 83ed8db): PublicMatchInsights.tsx wired onto /match/[id] when compiledStats exist.
- Step 7 (commit eccbef2): Header.tsx renamed Data Collector -> Agent (top bar + signed-in dropdown); Pacer Dark contrast fixes across /collect & insights (zero .kicker on buttons/badges); strict gender & competition entryTeams/entries validation in POST /api/data-engine/matches; 12 Rugby metrics (held-up, penalty-gain, charge-down, step-out, kick-reception, lineout-throw, lineout-jumper, restart-reception, restart-retrieval, advantage-gained, score-against, rugby-assist) + default-open Possession/Territory toggle; role-scoped access via src\lib\dataEngine\scope.ts.
- Step 8 (commit bb42834): /collect/analytics season & set-piece dashboard (src\app\(frontend)\collect\analytics\page.tsx) and Dual-Agent HMAC ?join= flow (src\lib\dataEngine\dualJoin.ts, POST /api/data-engine/matches/[id]/join, DualJoinClient.tsx, Copy Away Join Link button in PitchCollector.tsx).
- Step 9 (commit cfee297): POST /api/data-engine/competitions/[id]/approve, Submit for Review + Admin Review Queue tab in CollectorHub.tsx, and tests\int\dataEngineScopeAndJoin.int.spec.ts (all 5 Vitest files / 13 tests passing; 0 TS errors in Data Engine files).

## 4. Readiness & Next Up (Phase 2 / Step 10)
- Phase 1 (Live/Offline Stadium Collection, Dual-Agent, Reporting, Analytics & Admin Promotion) is feature-complete for staging/pilot use.
- Remaining before full production:
  1. Interactive live smoke test in npm run dev (/collect -> create fixture -> log events offline/online -> Dual-Agent ?join= -> Submit for Review -> Approve & Push Live -> verify /match/[id] PublicMatchInsights).
  2. Step 10 (Phase 2 Video Film Queue): add filmUrl, filmFormation, filmNotes fields to AgentMatches via safe Payload migration and wire persistence in CollectorHub Upload Film tab.
  3. Note unrelated working-tree TS error in untracked src\lib\importer\resolver.ts:137 (Promise>) before running global next build.

## 5. First Read-Only Check for New Chat
git log -n 5 --oneline ; git status --short ; npm run test:int
