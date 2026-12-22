# Session Summary — 2026-12-21

Summary of all engineering work completed across the Pitch Tagger, Film Room, Contextual Onboarding Engine, Event Dictionary, Auto-Chaining Engine, and Data-Quality Validation layer, including the full decision log for the five attached audit/specification documents.

---

## 1. Overview of Everything Done Today

### A. Full-Width 3-Column PC Film Room Cockpit
- **What:** Rebuilt the Film Room (`src/components/dataEngine/FilmRoom.tsx`) into a full-width 3-column desktop studio layout (`xl:grid-cols-[252px_minmax(0,1fr)_390px]`, `max-w-[1920px]`), placing the Team Switcher + Quick Roster on the left rail, the Video Player / Practice Clock + Transport + Timeline Scrubber in the center, and the Metric Pad right beside the video edge on the right rail. Widened the Pitch Tagger wrapper (`src/app/(frontend)/agent/[id]/page.tsx`) to `max-w-[1600px]`.
- **Why:** Eliminated wasted side gutters on PC monitors so analysts can watch video and tap roster/metric controls without long cursor travel or scrolling back and forth.

### B. Contextual Onboarding & Coachmark Engine
- **What:** Built and wired the non-blocking, hotkey-safe onboarding tour and micro-tip system:
  - `src/lib/dataEngine/onboarding.ts` (+ `onboarding.test.ts`, 6 tests) — state schema, `localStorage` persistence (`ki-onboarding-v1`), viewport-clamped popover placement, reactive `LINEUP` ↔ `PITCH MAP` Step 3 swapping, and blocked-hotkey list.
  - `src/hooks/dataEngine/useOnboarding.ts` — hydration via `requestAnimationFrame`, auto-launch gate, master toggle, completed tours, one-time micro-tips, and 3-quick-tap streak tracking.
  - `src/components/dataEngine/CoachmarkOverlay.tsx` — portal-mounted SVG `<mask>` spotlight overlay (`z-index: 900`), popover bubble (`z-index: 910`), `ResizeObserver` anchoring, capture-phase hotkey blocking (`ArrowRight`/`ArrowLeft`/`Escape` tour nav while shielding `Space`, `A`, `S`, `1–6` from firing accidental match tags).
  - `src/components/dataEngine/CoachmarkMicroTip.tsx` — portal-mounted one-time contextual tips (`z-index: 910`).
  - `src/components/dataEngine/TacticalPitchSvg.tsx` — added `armedSlotId` sorting so the active player token renders on top with a `#7AC78F` pulse ring.
  - `src/components/dataEngine/PitchMetricPad.tsx` — added `onHoldOpen` and `dataTourId` props.
- **Why:** Gives first-time collectors guided, view-aware orientation while letting experienced users permanently shut off hints and protecting live match tagging from accidental hotkey writes during tours.

### C. Film Room & Onboarding UI Polish Tweaks
- **Single-line Transport + Kickoff Row (`FilmRoom.tsx`):**
  - Tightened button padding, shortened segment option labels (`1H @0'`, `Kickoff`, `+ Seg`), widened the segment `<select>` from `w-[88px]` to `w-[98px]`, and tuned the grid rails to `xl:grid-cols-[252px_minmax(0,1fr)_390px]`.
  - **Why:** Previously wrapped onto 2 lines (and in the intermediate pass clipped on the right edge) because global `.collect-page button` enforces `min-height: 42px`. Now the entire bar fits cleanly on one line with spare gap at `1440×900`, pulling the **Timeline Scrubber** fully above the fold while preventing `#4 Sylvester`, `#11 Boniface`, and `INTERCEPTION` (beside keycap `[5]`) from truncating.
- **Eliminated `? Hints: On` Hydration Flash (`FilmRoom.tsx`, `PitchCollector.tsx`):**
  - Rendered a neutral `? Hints` pill (with `aria-pressed={onboarding.hydrated && onboarding.hintsEnabled}`) until `onboarding.hydrated === true`.
  - **Why:** Prevented `? Hints: On` from briefly flashing on reload when a user had previously set `hintsEnabled: false` in `localStorage`.
- **Explicit Overlay Stacking (`CoachmarkOverlay.tsx`, `CoachmarkMicroTip.tsx`):**
  - Added inline `zIndex: 900` (SVG mask) and `zIndex: 910` (bubble & micro-tip) alongside Tailwind classes so stacking order is guaranteed.

### D. Cleaned Event Dictionary & Collector Pad
- Updated `src/lib/dataEngine/dictionary.ts` and `src/lib/dataEngine/pitchGeometry.ts` (detailed item-by-item in Section 2).

### E. Upgraded Period-Safe Auto-Chaining Engine
- Rewrote `src/lib/dataEngine/flow.ts` with strict chronological sorting, period-boundary isolation, standardized `child → parent` `linkedEventUuid` direction, and new Football/Rugby triggers (detailed in Section 2).

### F. Decoupled Hard-Refuse Validator & Film Room Soft QA Panel
- Created `src/lib/dataEngine/validation.ts` and `src/lib/dataEngine/validation.test.ts`.
- Wired **synchronous hard refusals** into the actual ingestion endpoint `POST /api/data-engine/events/sync` (`src/app/api/data-engine/events/sync/route.ts`), sorting batches chronologically and returning per-event `{ eventUuid, code, reason }` rejections without blocking valid events in the same batch.
- Wired **non-blocking soft QA warnings** into `src/components/dataEngine/FilmRoom.tsx` via a collapsible amber `QA Flags (N)` panel above `Every Action`, with one-click jump-to-timestamp links.

---

## 2. What Was Implemented from the 5 Documents (and Why)

### Doc 01 — `01-logic-and-architecture-audit`
| Recommendation | Status | Why |
|---|---|---|
| Restrict `key-pass` and `assist` outcomes to `['complete']` | **Implemented** | Opta-accurate; an incomplete pass cannot lead to a shot or goal. Also removed `doubleTapOutcome` from `key-pass`. |
| Restrict `progressive-pass` outcomes to `['complete']` | **Implemented** | By definition, a progressive pass must complete. Removed `doubleTapOutcome: 'incomplete'`. |
| Add `'penalty'` subType to `shot-in-box` | **Implemented** | Lets new penalty spot-kicks flow through unified shot/xG/goal/save tracking (`shot-in-box` + `subType: 'penalty'`). |
| Trim duplicate Football tags (`ball`, `ball-won`, `cross-against`) and Rugby `score-against` from active UI | **Implemented (UI-only via `deprecated: true`)** | Reduces collector confusion and speeds up tagging (`All (40)` instead of `44`). Marked `deprecated: true` and filtered out in `sortEventsByFrequency` while keeping definitions readable for legacy rows. |
| Remove `oppositeEventType: 'ball-won'` from `ball-lost` | **Implemented** | Prevents double-tap on `ball-lost` from emitting deprecated `ball-won`. |
| Downgrade `OUTFIELD_GK_ACTION` from hard refusal to Soft QA Warning | **Implemented** | Unlogged emergency outfielder-in-goal reshuffles happen in real matches; hard-refusing would block valid save tags. |
| Downgrade Rugby `PLAYER_SIN_BINNED` to Soft QA Warning with 60s grace buffer | **Implemented** | Grassroots live clocks drift; flagging `0 < elapsed <= 540s` catches real sin-bin violations without rejecting slightly early return-to-play tags. |
| Sort events by `(period, minute, second)` before sequence checks | **Implemented** | Out-of-order Pass-2 insertions and live back-filling are normal; both `flow.ts` and `validation.ts` sort chronologically first. |
| Separate live ingestion hard refusals from Film Room soft warnings | **Implemented** | Hard refusals run synchronously on `POST /api/data-engine/events/sync`; soft QA runs client-side in Film Room so live mobile tagging stays instant. |
| Enforce period boundary checks in sequence logic | **Implemented** | Prevents a `45+2'` `1H` pass from ever auto-linking to a `46'` `2H` goal. |
| Standardize `linkedEventUuid` direction (`child → parent`) | **Implemented** | Prevents circular links (`assist`/`key-pass` → `goal`/`shot`, `gk-save` → `shot`, `block` → `shot`/`cross`, `conversion` → `try`, `lineout-throw`/`jumper` → `lineout`). |
| Exclude passes from `BLOCK_NO_SHOT` | **Implemented** | Blocking an open-play pass is an `interception`, not a `block`. `block` accepts only opponent `shot-in-box`, `shot-out-box`, `cross-left`, or `cross-right`. |
| Do not auto-log ghost opponent `foul (won)` rows | **Confirmed / Kept off** | Matches the audit; avoids writing duplicate opponent rows when no fouled player was selected. |

### Doc 02 — `02-auto-chained-events`
| Trigger / Addition | Status | Why |
|---|---|---|
| Existing Football `goal` → `assist` + `key-pass` (`<=120s`, diff player) | **Kept + Fixed** | Added same-period check, chronological sorting, skipped `key-pass` if builder is already `key-pass`, and skipped assist chaining on `subType: 'penalty'`. |
| Existing Rugby `try` → `rugby-assist` (`<=120s`, diff player) | **Kept + Fixed** | Added same-period check, chronological sorting, and excluded `penalty-try` (a penalty try has no passer assist). |
| Football `shot-in-box` / `shot-out-box` → upgrade preceding pass (`<=10s`) to `key-pass` | **Implemented** | Automates Opta key-pass attribution without adding collector taps (skips penalty shots and avoids duplicating an existing `key-pass` for the same shot). |
| Football `block` → auto-link preceding opponent `shot-*` / `cross-*` (`<=5s`, same period) | **Implemented** | Keeps block-to-threat links consistent (`child → parent`). |
| Football `goal` (`subType: 'penalty'`) → auto-link preceding `penalty` (`won`, `<=60s`, same period) | **Implemented** | Connects penalty awards to penalty goals cleanly. |
| Football `own-goal` increments opponent score | **Already active** | `compiler.ts` (lines 739–753) already increments the opponent's score. |
| Football `second-yellow` → auto-log `red-card` (`subType: 'second-yellow'`) | **Implemented** | Automatically dismisses the player when they have 1 prior `yellow-card` and no existing `red-card`, linked to the `second-yellow`. |
| Football `cross-left`/`cross-right` (`complete`) → link `box-touch`/`shot-in-box` (`<=4s`) | **Implemented** | Links the box event (`child`) to the preceding cross (`parent`) within the same period. |
| Rugby `try` → prompt `conversion` | **Already active** | `dictionary.ts` already defines `nextActions` for `conversion` on `try`. |
| Rugby `penalty-conceded` → prompt opponent `penalty-gain` | **Implemented** | Added `nextActions` (`kick-to-touch`, `tap-and-go`, `scrum`, `points`) in `dictionary.ts`. |
| Rugby `ruck` → auto-classify `under-3s` / `over-3s` from video timestamps | **Implemented** | `flow.ts` now calls `classifyRuckSpeed(videoStartMs, videoEndMs)` when `subType` is unset; `FilmRoom.tsx` leaves `ruck` `subType` unset on quick-tap so auto-classification fires. |
| Rugby `lineout-throw` / `lineout-jumper` → auto-link preceding `lineout` (`<=10s`) | **Implemented** | Keeps live hooker/jumper tagging connected to parent lineouts without hard-refusing unlinked throws. |
| Both `sub` swaps active pitch status | **Already active** | `PitchCollector.tsx` calls `applySubstitutionSwap` on `sub` confirmation. |

### Doc 03 — `03-hard-refuse-validation-rules`
Implemented in `src/lib/dataEngine/validation.ts` and enforced synchronously inside `POST /api/data-engine/events/sync`:
- **Shared rules (all 8 implemented):** `CLOCK_BOUNDS`, `PLAYER_SENT_OFF`, `PLAYER_SUBBED_OFF` (allowing Rugby roll-on / HIA re-entry), `SELF_ASSIST`, `TEAM_MISMATCH_ASSIST`, `DUPLICATE_EVENT` (skips exact `eventUuid` idempotent retries), `UNKNOWN_LINK`, `OUT_OF_SCOPE_OUTCOME`.
- **Football rules (all 7 implemented):** `BLOCK_NO_SHOT` (strictly shots/crosses within `5s`, same period), `GK_SAVE_NO_SHOT` (`shot-*` or legacy saved `penalty-missed` within `10s`, same period), `GOAL_DOUBLE_RESOLUTION`, `GOAL_FROM_OWN_GOAL`, `SECOND_YELLOW_NO_FIRST`, `DOUBLE_YELLOW`, `ASSIST_ON_NON_GOAL`.
- **Rugby rules (3 of 4 as hard refusals):** `CONVERSION_NO_TRY` (`180s`, same team, same period, excludes `penalty-try`), `DOUBLE_CONVERSION`, `RUGBY_ASSIST_NO_PARENT`.
- **Batch resilience:** Incoming events are sorted chronologically before validating so paired `shot → goal → assist` or `yellow → second-yellow → red` events in one sync batch pass cleanly. Rejections return per-event `{ eventUuid, code, reason }` so valid events still commit, and `offlineQueue.ts` already clears rejected UUIDs so one bad event cannot loop forever.
- **Note on endpoint path:** The docs referenced `POST /api/events`; the actual ingestion route in this repo is `POST /api/data-engine/events/sync`.

### Doc 04 — `04-soft-qa-warnings`
All **12** checklist flags implemented in `runMatchQaAudit()` (`src/lib/dataEngine/validation.ts`) and surfaced in Film Room's collapsible amber `QA Flags (N)` panel:
1. `UNASSIGNED_KEY_EVENT`
2. `OUTFIELD_GK_ACTION` (downgraded from hard refusal)
3. `SIN_BIN_ACTIVITY` (downgraded from hard refusal; 60s clock-drift grace buffer, flags `<= 540s`)
4. `SAME_TEAM_TURNOVER`
5. `MISSING_PITCH_COORDS`
6. `OUT_OF_ORDER_TIMESTAMP`
7. `RAPID_OPPOSING_SCORES`
8. `SHOT_SAVE_MISMATCH`
9. `DANGLING_SHOT_ON_TARGET`
10. `PENALTY_TRY_MISMATCH`
11. `LINEOUT_RECONCILIATION_MISMATCH`
12. `ACTIVE_PLAYER_COUNT`
Plus **1 practical addition**: `LINEOUT_NO_CONTEXT` (moved here from hard refusals — see Section 3).

### Doc 05 — `05-event-definition-glossary`
- Aligned `FOOTBALL_EVENTS` and `RUGBY_EVENTS` outcomes/subTypes with the cleaned glossary (`key-pass`, `progressive-pass`, `assist`, `shot-in-box` penalty subType, deprecated tags hidden from the live pad).

---

## 3. What Was NOT Implemented (or Adjusted) — and Why

| Item | Decision | Reason |
|---|---|---|
| **Auto-logging `turnover-conceded` on Rugby `knock-on` / `lost-in-tackle` / `step-out`** (Doc 02) | **NOT implemented** | `src/lib/dataEngine/compiler.ts` (lines 1391–1411 and 1461–1469) **already increments `turnoversConceded`, `rb.turnoversConceded`, and `hs.losses`** when compiling `knock-on`, `lost-in-tackle`, and `step-out`. Auto-emitting a second `turnover-conceded` ledger row would **double-count every turnover conceded**. |
| **Hard-deleting `ball`, `ball-won`, `cross-against`, `score-against`, and `penalty-missed` from `dictionary.ts` & `compiler.ts`** (Docs 01, 05) | **Adjusted (deprecated, not deleted)** | Historical ledger rows, `globalEvents`, `teamStats.ts`, `matchLists.ts`, and `refereeStats.ts` still reference `penalty-missed` and legacy event slugs. Marking them `deprecated: true` hides them from the live collector pad while keeping historical matches and reports compiling cleanly. |
| **Hard refusal for `LINEOUT_NO_CONTEXT`** (Doc 03) | **Downgraded to Soft QA Warning** | In fast live Rugby tagging, collectors often tap the hooker (`lineout-throw`) or jumper (`lineout-jumper`) before tapping the parent `lineout` outcome. Hard-refusing those events would drop real set-piece data. Instead, `flow.ts` auto-links a nearby `lineout` when present, and Film Room flags unlinked rows as `LINEOUT_NO_CONTEXT` for Pass-2 review. |
| **Hard refusal for `OUTFIELD_GK_ACTION` & Rugby `PLAYER_SIN_BINNED`** (Doc 01, 03) | **Downgraded to Soft QA Warnings** | Emergency unlogged GK swaps and 15–30s grassroots clock drift near the end of a 10-minute sin-bin would cause false rejections during live matches. |
| **Auto-logging opponent `foul (won)` without a secondary player** (Doc 01) | **NOT implemented** | Creates ghost opponent rows with no player-level analytics value. |
| **Live `10:00` sin-bin countdown widget & live `yellow-card` UI banner** (Doc 02) | **Deferred** | The sin-bin *validation rule* (with 60s grace buffer) is live in Film Room QA, but no floating countdown timer UI was added in this pass to keep the live Pitch Tagger uncluttered. |
| **Pre-existing ESLint warning/error in `PitchCollector.tsx:205`** | **Left untouched** | Existing `react-hooks/set-state-in-effect` at line 205 (syncing `initialMatch` prop) was unrelated to today's changes; avoided refactoring working unrelated code. |

---

## 4. Verification Summary

- **Unit Tests:** `28 / 28` passing across `onboarding.test.ts` (6), `pitchTagging.test.ts` (6), `previewSeed.test.ts` (2), and `validation.test.ts` (14 covering shared/Football/Rugby hard refusals, period boundaries, new auto-chaining, ruck speed classification, soft QA warnings, and Rugby 60s sin-bin grace buffer).
- **TypeScript:** `npx tsc --noEmit` passed with `0` errors.
- **ESLint (touched files):** `0` errors and `0` warnings across all newly created/modified files (`dictionary.ts`, `pitchGeometry.ts`, `flow.ts`, `validation.ts`, `validation.test.ts`, `sync/route.ts`, `FilmRoom.tsx`, `CoachmarkOverlay.tsx`, `CoachmarkMicroTip.tsx`); only the pre-existing `PitchCollector.tsx:205` issue remains untouched.
- **Browser Visual Check (`1440×900`, headless Chromium):**
  - `/agent/1/film` (`r4-film-final.png`): single-line transport + kickoff bar (`-10s -2s Play +2s +10s | 0.5x 1x 1.5x 2x` + `1H @0' Kickoff + Seg`), Timeline Scrubber fully above the fold, unclipped player labels and `INTERCEPTION` beside `[5]`, neutral `? Hints` before hydration / `? Hints: Off` after reload, `All (40)` with deprecated tags removed, zero console errors.
  - `/agent/1` (`r2-pitch-1440.png`): `? Hints: Off`, `All (40)`, zero horizontal overflow (`scrollWidth === 1440`), zero console errors.

---

## 5. Files Created / Modified in This Session

- **Created:**
  - `src/lib/dataEngine/validation.ts`
  - `src/lib/dataEngine/validation.test.ts`
  - `SESSION_SUMMARY_2026-12-21.md`
- **Modified:**
  - `src/lib/dataEngine/dictionary.ts`
  - `src/lib/dataEngine/pitchGeometry.ts`
  - `src/lib/dataEngine/flow.ts`
  - `src/app/api/data-engine/events/sync/route.ts`
  - `src/components/dataEngine/FilmRoom.tsx`
  - `src/components/dataEngine/PitchCollector.tsx`
  - `src/components/dataEngine/CoachmarkOverlay.tsx`
  - `src/components/dataEngine/CoachmarkMicroTip.tsx`
- **Completed Earlier Today (same workspace session):**
  - `src/lib/dataEngine/onboarding.ts` & `src/lib/dataEngine/onboarding.test.ts`
  - `src/hooks/dataEngine/useOnboarding.ts`
  - `src/components/dataEngine/TacticalPitchSvg.tsx`
  - `src/components/dataEngine/PitchMetricPad.tsx`
  - `src/app/(frontend)/agent/[id]/page.tsx`
