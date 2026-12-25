# Logic & Architecture Audit (What Works vs. What Needs Fixing)

## 1. Logical Flaws & Bugs (Fix Before Coding)

* **`key-pass` outcome mismatch (`incomplete`):** In your glossary, `key-pass` allows `complete, incomplete`. By definition (Opta and standard analytics), a key pass *must* reach a teammate who takes a shot—an incomplete pass cannot be a key pass. Restrict `key-pass` and `assist` to `complete` only.
* **Football `penalty` vs. `penalty-missed` vs. `goal` triple-logging:** Currently, a scored penalty requires logging `penalty` (`won`) → `goal` (`subType: 'penalty'`), while a missed penalty uses `penalty-missed` (`saved` / `missed`). This splits penalty shots across two different `eventType` slugs, making conversion rates and xG calculations messy.
  * *Better approach:* Log every spot-kick as `shot-in-box` with `subType: 'penalty'` (outcomes: `on-target`, `off-target`, `blocked`), and let your existing `goal` / `gk-save` auto-chain handle the rest. Keep `penalty` strictly for the foul award (`won` / `conceded`).
* **`OUTFIELD_GK_ACTION` breaks on unlogged emergency GK swaps:** If a team uses all subs and puts an outfielder in goal without logging a formal `sub` (e.g., an injury reshuffle), a hard refusal will permanently block the collector from tagging saves. Downgrade this to a **Soft QA Warning** or allow a 1-tap override.
* **Rugby `PLAYER_SIN_BINNED` clock drift:** In live grassroots tagging, collectors frequently log a yellow card 15–30 seconds late, or forget to pause the clock during injuries. A hard refusal at exactly `10:00` will reject valid return-to-play actions if the live clock drifted. Make this a **Soft QA Warning** (or give a 60-second grace buffer).
* **Clock reversal as a Soft Warning vs. Pass-2:** If a collector is tagging live and realizes they missed a pass 10 seconds ago, inserting it out of chronological order is normal. Ensure your backend sorts events by `(period, minute, second)` rather than insertion order before running sequence checks (`<= 10s`, `<= 120s`).

## 2. Unnecessary / Redundant Events & Rules (Trim for Tagger Speed)

* **Duplicate Football turnover tags (`ball-won`/`ball-lost` vs. `ball` vs. `ball-recovery`):** Having three overlapping ways to tag a loose ball (`ball-won`, `ball` with `own-won`, and `ball-recovery`) will cause inconsistent data across collectors.
  * *Trim:* Keep `ball-recovery` (picking up a loose ball), `tackle` / `interception` (active wins), and `ball-lost` (unforced turnover). Drop generic `ball` and `ball-won`.
* **`cross-against` (Football) & `score-against` (Rugby):** Do not make collectors tag opponent team-level tallies manually. Both are 100% derivable at query/report time by querying opponent `cross-left`/`cross-right` and opponent `try`/`conversion`/`penalty-goal`/`drop-goal`.
* **Auto-logging opponent `foul (won)` on `foul (committed)`:** Unless the collector explicitly tags the fouled player, auto-generating a ghost opponent row doubles database writes without adding player-level value. Only create the paired event if a secondary player is selected.
* **`BLOCK_NO_SHOT` including passes (`5s`):** Blocking a pass in open play is an `interception`, not a `block`. Keep `block` strictly for `shot-in-box`, `shot-out-box`, and optionally `cross-left` / `cross-right`.

## 3. High-Value Improvements

1. **Separate Live Ingestion from Post-Match Validation:** Run **Hard Refusals** synchronously on `POST /api/events` so bad data never enters the DB. Run **Soft QA Warnings** asynchronously via a background sweep (or on-demand in Film Room) so live mobile tagging never lags.
2. **Add Period Boundary Checks:** Add a Hard Refusal preventing sequence auto-chaining across periods (e.g., a pass at `45+2'` of H1 should never auto-link to a goal at `46'` of H2).
3. **Standardize `linkedEventUuid` Direction:** Always point the *child* event to the *parent* trigger event (e.g., `assist` → `goal`, `gk-save` → `shot`, `conversion` → `try`) so you never have circular references when deleting or editing an event.
