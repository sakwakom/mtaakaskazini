# Kaskazini Data Engine — Handoff Summary

## Completed (Steps 1–6)
1. **Schema, Roles & Migration (`20261121_142012_add_data_engine_shadow_ledger`)**
   - `Users`: kept `role` intact; added `roles` (`hasMany`: `team-agent`, `super-agent`, etc.), `agentTier` (`free | pro | enterprise`), `verifiedAgent` (`checkbox`).
   - `src/access/roles.ts`: `hasRole`, `isAdmin`, `isEditorOrAdmin`, `isStaff`, `isAgent`, `isSuperAgent`, `isVerifiedAgent`.
   - `AgentCompetitions`: private/client leagues (`approvalStatus`, `promotedCompetition` defaults to `listing: 'other'`).
   - `AgentInvites`: token invite links (`team-agent` / `super-agent`) with 14-day expiry.
   - `AgentMatches`: Shadow & Live collector sessions (`single-agent | dual-agent`, `liveSyncApproved`, `approvalStatus`, `globalMatch`, `homeRoster`/`awayRoster`, `compiledStats`).
   - `MatchEventLedger`: append-only table (`eventUuid` UUIDv7 unique index, `ledgerStatus`: `resolved | pending_outcome | revoked`, `linkedEventUuid`, `revokesEventUuid`, `pitchX`/`pitchY`, `minute`, `second`).
2. **Dictionary & Compiler (`src/lib/dataEngine/`)**
   - `dictionary.ts`: Football (Tisini + Wyscout/InStat) & Rugby (Opta + RWC 2019 + Nicholls 2023) + `possession-state` + cross-platform `newEventUuid()`.
   - `compiler.ts`: pure `compileMatchLedger()` deriving scores, `Matches.events[]`, `Matches.teamStats[]`, 1H/2H splits, 15-min momentum, 3x4 spatial zones, Shot Map, Goal Kicking Map, Rugby breakdowns (try sources/origins/units, penalty facets/options, lineouts, scrums), Possession/Territory %, Minutes Played (`MP`), `Points/80`, and Player Rating.
   - `tiers.ts`: tier quotas (`free`, `pro`, `enterprise`) + CSV/PDF export gates.
   - `promote.ts`: `recompileAndSyncAgentMatch()` syncing live to Global `Matches` when `liveSyncApproved` or on Admin approval.
3. **JSON REST APIs (`src/app/api/data-engine/`) — Web Cookie & Mobile JWT ready**
   - `POST /api/data-engine/onboard` (instant `team-agent` activation)
   - `GET/POST /api/data-engine/matches`, `GET/PATCH /api/data-engine/matches/[id]/state`
   - `POST /api/data-engine/events/sync` (idempotent UUIDv7 batch sync + dual-entry resolution + revokes)
   - `POST /api/data-engine/matches/[id]/approve` (Admin/Editor promote to Global `Matches` & `Competitions` `listing: 'other'`)
   - `GET /api/data-engine/matches/[id]/export` (Pro/Enterprise CSV ledger export)
   - `GET/POST /api/data-engine/competitions`, `GET/POST /api/data-engine/invites`, `POST /api/data-engine/invites/accept`
4. **Offline-First PWA & Analytics (`src/app/(frontend)/collect/` & `src/components/dataEngine/`)**
   - `src/app/manifest.ts`, `public/sw-collect.js`, `public/collect-icon.svg`, `src/lib/dataEngine/offlineQueue.ts` (iOS/Android-safe IndexedDB queue).
   - `/collect` Hub, `/collect/invite/[token]`, `/collect/[id]` Pitch Collector (dual-agent HMAC join link `?join=`, category tabs, 1-tap zones, Possession/Territory bar, append-only Undo), `/collect/[id]/report` (Football & Rugby 3-page Print/PDF report), `/collect/players` (cross-match Player Profiles), `/collect/analytics` (Team Season, Set-Piece, Discipline & Leaderboards).
   - `Header.tsx`: signed-in `Data Collector` link in top bar after Data Trove.
   - `/match/[id]?tab=stats`: renders `PublicMatchInsights` for approved/live promoted matches.

## Tests
- `npm run test:int -- tests/int/dataEngineCompiler.int.spec.ts tests/int/dataEngineTiers.int.spec.ts` (all passing).

## Parked for Future Phases
- **Video Analysis Tool:** 11x11 pass matrix, pass sequences, endX/endY vectors, xG/xA, PPDA, avg formation line, exact metres carried, ruck/scrum seconds, breakdown arrivals (can write directly to `MatchEventLedger` using `pitchX`/`pitchY`/`second`).
- **Infra / Monetization:** BullMQ/Redis worker behind `/api/data-engine/events/sync`, Puppeteer PDF service rendering `/collect/[id]/report`, M-Pesa/Stripe upgrade flow updating `Users.agentTier`.