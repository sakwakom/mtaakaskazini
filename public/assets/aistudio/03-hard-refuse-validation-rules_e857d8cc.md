# Hard-Refuse Rules (Synchronous Rejections)

These rules run synchronously during event ingestion (`POST /api/events`) to immediately block impossible match states from entering the database.

## 1. Shared Rules (Football & Rugby)

| **Rule Code** | **Validation Logic** | **Reason** |
|---|---|---|
| `CLOCK_BOUNDS` | Reject `minute < 0`, `second < 0`, or `second > 59` | Prevents invalid timestamps |
| `PLAYER_SENT_OFF` | Reject actions or subs involving a player with an active `red-card` / `second-yellow` | Dismissed players cannot re-enter or play |
| `PLAYER_SUBBED_OFF` | Reject actions by an outgoing player after their `sub` timestamp (unless Rugby HIA/blood roll-on is active) | Player is no longer on the pitch |
| `SELF_ASSIST` | Reject `assist` / `rugby-assist` where `playerSlot === secondaryPlayerSlot` | Players cannot assist themselves |
| `TEAM_MISMATCH_ASSIST` | Reject `assist` / `rugby-assist` from an opposing team player | Assists require teammates |
| `DUPLICATE_EVENT` | Reject identical `(teamSide, playerSlot, eventType, outcome, minute, second)` within `1s` | Blocks double-tap/hotkey bounce |
| `UNKNOWN_LINK` | Reject `linkedEventUuid` pointing to a deleted or nonexistent event | Prevents orphaned database links |
| `OUT_OF_SCOPE_OUTCOME` | Reject `outcome` or `subType` strings missing from `dictionary.ts` | Enforces clean enum integrity |

## 2. Football-Specific Rules

| **Rule Code** | **Validation Logic** | **Reason** |
|---|---|---|
| `BLOCK_NO_SHOT` | Reject `block` unless opponent `shot-*` or `cross-*` occurred within `5s` | Blocks require an incoming shot or cross |
| `GK_SAVE_NO_SHOT` | Reject `gk-save` unless opponent `shot-*` or `penalty-missed` (`saved`) occurred within `10s` | Saves require a preceding shot |
| `GOAL_DOUBLE_RESOLUTION` | Reject a second `gk-save` or `goal` linked to an already resolved `shotUuid` | Prevents double-counting one shot |
| `GOAL_FROM_OWN_GOAL` | Reject `assist` or `key-pass` linked to an `own-goal` | Own goals have no assists |
| `SECOND_YELLOW_NO_FIRST` | Reject `second-yellow` if player has `0` active `yellow-card` events | Must have a prior yellow card |
| `DOUBLE_YELLOW` | Reject a second plain `yellow-card` (force conversion to `second-yellow`) | Enforces automatic dismissal |
| `ASSIST_ON_NON_GOAL` | Reject `assist` unless linked to a valid `goal` | Assists only apply to goals |

## 3. Rugby-Specific Rules

| **Rule Code** | **Validation Logic** | **Reason** |
|---|---|---|
| `CONVERSION_NO_TRY` | Reject `conversion` unless a same-team `try` occurred within `180s` with no conversion yet | Conversions only follow tries |
| `DOUBLE_CONVERSION` | Reject a second `conversion` linked to the same `try` | Only one conversion per try |
| `RUGBY_ASSIST_NO_PARENT` | Reject `try-assist` without a `try`, or `line-break-assist` without a `line-break` | Keeps assist totals auditable |
| `LINEOUT_NO_CONTEXT` | Require parent `lineout` (or auto-create it) when `lineout-throw` / `lineout-jumper` is logged | Prevents orphaned set-piece rows |
