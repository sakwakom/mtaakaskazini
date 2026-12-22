# Auto-Chained Events (`src/lib/dataEngine/flow.ts`)

## 1. Already Active

| **Trigger Event** | **Condition** | **Automated Action** |
|---|---|---|
| **Football `goal`** | Same-team builder (`pass`, `progressive-pass`, `through-pass`, `key-pass`, `cross-*`, `set-piece-chance`) within `120s` by a different player | Attaches `secondaryPlayer` to `goal`, logs `assist`, and upgrades `pass`/`progressive-pass` to `key-pass` |
| **Rugby `try`** | Same-team `rugby-pass`, `base-pass`, `line-break`, or `offload` within `120s` by a different player | Attaches `secondaryPlayer` to `try` and logs `rugby-assist` |
| **Football `shot-*` (`on-target`)** | Single-agent mode | Prompts `gk-save` (`saved` / `conceded`); auto-logs `goal` if `conceded` |

## 2. Recommended Additions

| **Sport** | **Trigger Event** | **Condition** | **Proposed Auto-Action** |
|---|---|---|---|
| **Football** | `shot-in-box` / `shot-out-box` | Preceding same-team pass (`<= 10s`, different player) | Auto-upgrade builder pass to `key-pass` |
| **Football** | `block` | Preceding opponent `shot-*` or `cross-*` (`<= 3s`) | Link `block.linkedEventUuid` → shot/cross; set possession to loose/dead |
| **Football** | `goal` (`subType: 'penalty'`) | Preceding `penalty` (`won`) within `60s` | Link `goal.linkedEventUuid` → `penalty.eventUuid` |
| **Football** | `own-goal` | Logged for defending player | Increment opponent score tally automatically |
| **Football** | `second-yellow` | Player already has 1 active `yellow-card` | Auto-log `red-card` (`subType: 'second-yellow'`) and mark player dismissed |
| **Football** | `cross-left` / `cross-right` (`complete`) | Attacking `box-touch` or `shot-in-box` (`<= 4s`) | Link cross → box event |
| **Rugby** | `try` | Same-team `try` logged (excluding `penalty-try`) | Prompt `conversion` (`made` / `missed`) with default kicker pre-selected |
| **Rugby** | `penalty-conceded` | Team infringes | Prompt opponent `penalty-gain` (`kick-to-touch`, `tap-and-go`, `scrum`, `points`) |
| **Rugby** | `yellow-card` | Player binned | Start `10:00` sin-bin countdown and flag player temporarily off-field |
| **Rugby** | `knock-on` / `lost-in-tackle` / `step-out` | Player loses ball | Auto-log `turnover-conceded` and flip possession state |
| **Rugby** | `ruck` | Video timestamps (`videoEndMs - videoStartMs`) exist | Auto-tag `subType`: `under-3s` (`<= 3000ms`) or `over-3s` (`> 3000ms`) |
| **Both** | `sub` | Incoming player (`playerSlot`) + outgoing (`secondaryPlayerSlot`) | Swap active pitch status (`isStarter` / `onPitch` booleans) |
