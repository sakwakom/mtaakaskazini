# scripts/

Operational scripts for Kaskazini Intel. Run with `npx tsx scripts/<sub>/<name>.mjs`.
All scripts target the current `src/payload.config.ts` and require a working `.env`
(`DATABASE_URL`, `PAYLOAD_SECRET`).

**Run without `--apply` first.** Most support a dry-run mode that prints what
would change. Never run `archive/` scripts again unless you know what you're undoing.

## `check-db.mjs` (top level)

Quick connection + basic counts. Safe to run any time.

## `reports/` — read-only inspection

| Script | What it does |
|---|---|
| `pull-all-teams.mjs` | Teams grouped by sport → county. Flags: `--csv`, `--json`, `--flat`, `--sport`, `--county`, `--gender`, `--competition`, `--inactive`, `--fields`, `--out` |
| `pull-all-squads.mjs` | Squad players grouped by team. Flags: `--csv`, `--json`, `--flat`, `--team`, `--sport`, `--all`, `--out` |
| `dump-context.mjs` | Dump schema + sample rows for AI handoff |
| `report-kpl-lineups.mjs` | KPL lineup coverage |
| `count-kpl-progress.mjs` | Count unfinished KPL fixtures/seasons |
| `dump-kpl-data.mjs` | Full KPL teams/matches/standings dump |
| `dump-matchday-squads.mjs` | Per-matchday squad snapshot |
| `list-stadiums.mjs` | Stadiums with county + ownership |
| `list-rugby-teams.mjs` | Men + women rugby teams |
| `export-stadiums.mjs` | Stadiums → CSV |

## `imports/` — repeatable seed data

Idempotent — re-running is safe. Match by name/slug, skip if present.

| Script | What it does |
|---|---|
| `import-teams.mjs` | Football teams |
| `import-coaches.mjs` | Coaches + stints |
| `import-rugby-teams.mjs` | Rugby teams |
| `import-rugby-stadiums.mjs` | Rugby venues |
| `import-women-rugby.mjs` | Women's rugby teams |
| `bulk-import-stadiums.mjs` | Bulk stadium CSV |

## `fixtures/` — ongoing fixture sync

The `sync-*.mjs` scripts are **templates**: copy one, replace the `FIXTURES`
array, rename. Idempotent — re-running after a poster update applies changes
(match by competition + home + away, then compare kickoff/stadium/status/round).

| Script | What it does |
|---|---|
| `sync-matchweek7.mjs` | KPL Gameweek 7 (14–15 Nov 2026) |
| `sync-fkf-wpl-round8.mjs` | FKF WPL Round 8 (14–15 Nov 2026) |
| `create-harambee-stars-fixtures.mjs` | Harambee Stars international windows |
| `create-ivory-coast-match.mjs` | One-off: Kenya vs Ivory Coast |
| `update-ivory-coast-match.mjs` | Patch that match |
| `create-kenya-u23-callup.mjs` | U23 call-up list |
| `update-kenya-u23-lineup.mjs` | Patch U23 lineup |

**Known gotcha:** `sync-*.mjs` bypasses clash/stadium validation via
`context: { skipStadiumCheck, skipClashCheck, skipDraftLineups }`. If the
stadium is genuinely double-booked (e.g. Afraha on 14 Nov had both a KPL match
and a WPL match), both will be inserted. Verify posters don't collide before
`--apply`.

## `archive/` — applied, one-off, superseded

**Do not run.** Kept for reproducibility and audit trail.

- `fix-*.mjs` (17) — one-off data repairs
- `add-rugby-stadiums*.mjs` (3) — superseded by `src/migrations/`
- `apply-image-lineups*.mjs` (7) — latest is `-v11`
- `audit-*.mjs`, `find-*.mjs` (6) — one-off audits
- `create-all-kenya-cups`, `create-blakblad-fixtures`, `create-missing-kenya-cup-men`, `add-caf-a` — one-off fixture setup
- `cleanup-and-link`, `clear-constituencies`, `backfill-stadium-ownership`, `link-all-rugby-stadiums`, `link-masaku`, `reconcile-kenya-cup-men` — one-off data cleanup
- `add-indexes.mjs` — paired with `src/migrations/20261111_143802_add_performance_indexes.ts`
## Importing payload config from a script

Scripts under `scripts/` (top level) can use:
    import config from '../src/payload.config.ts'

Scripts under `scripts/<subfolder>/` (one level deeper) must use **two** `../`:
    import config from '../../src/payload.config.ts'

Recommended for anything sub-foldered: use `process.cwd()` so the script survives future moves:
    const config = (await import(path.resolve(process.cwd(), 'src/payload.config.ts'))).default