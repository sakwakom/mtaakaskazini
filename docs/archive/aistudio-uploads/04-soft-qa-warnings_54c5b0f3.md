# Soft QA Warnings (Non-Blocking Film Room Flags)

These rules run asynchronously post-match or on-demand in the Film Room / Report view. They surface amber review flags without slowing down live pitch-side event tagging.

## Flag Checklist

* **Unassigned Key Event:** `goal`, `own-goal`, `try`, `yellow-card`, `red-card`, or `second-yellow` saved without a player assigned.
* **Outfield GK Action:** `gk-*` event tagged to a non-GK without a logged GK substitution/red card.
* **Rugby Sin-Bin Activity:** Player tagged in an event while inside their `10:00` yellow-card window.
* **Same-Team Consecutive Turnover:** `ball-recovery` or `interception` logged within `2s` by the team already in possession.
* **Missing Pitch Coordinates:** `shot-*`, `goal`, `try`, `penalty-goal`, or `drop-goal` missing `pitchX`/`pitchY`.
* **Out-of-Order Timestamp:** Event timestamp is earlier than the previous entry in the same period during live mode.
* **Rapid Opposing Scores:** Two `goal` or `try` events logged `< 15s` apart.
* **Shot/Save Mismatch:** `shot-*` marked `off-target` but linked to a `gk-save`.
* **Dangling Shot on Target:** `shot-*` (`on-target`) still unresolved at halftime or full-time.
* **Penalty-Try Mismatch:** Rugby `penalty-conceded` (`penalty-try`) logged without a corresponding `try` (`subType: 'penalty-try'`).
* **Lineout Reconciliation Mismatch:** `lineout` outcomes (`won` + `lost` + `steal`) do not equal total `lineout-throw` events.
* **Active Player Count:** More than `11` (Football) or `15` (Rugby) active players on pitch simultaneously.
