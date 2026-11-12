# Kaskazini Intel: PROJECT_NOTES.md
Paste this as the first message of a new chat. Keep replies short; send patches, not whole files.

## Stack
Next.js 15, Payload 3.23 (local API, /admin), Postgres on Supabase, Tailwind v4, Windows PowerShell.
Project: C:\Projects\mtaakaskazini. Fonts: Anton (display), Source Serif 4 (body), Space Mono (mono).
Theme: dark green, a little blue (--ki-* tokens in styles.css). Site: "Kaskazini Intel", tagline "THE TRUE NORTH FOR INSIGHTS".

## Working rules (important)
- push is false: DB changes ONLY by migration.
  1. Back up the DB.
  2. `npx payload migrate:create name`
  3. Check the up SQL for real destructive statements only: `DROP (TABLE|COLUMN|TYPE|INDEX)|DELETE FROM|TRUNCATE` (plain "ON DELETE cascade" is fine).
  4. Replace `down` with a no-op (`SELECT 1`), make `ADD COLUMN` into `ADD COLUMN IF NOT EXISTS`.
  5. `npx payload migrate; npm run generate:types; npx tsc --noEmit`.
  Never run migrate:down/refresh/fresh.
- PowerShell: `git add -A ; git commit -m "before N"` before every batch.
  - Read/write files with [IO.File]::ReadAllText/WriteAllText/ReadAllLines using `$u8 = [Text.UTF8Encoding]::new($false)`. Define `$u8` in each new session.
  - NEVER name a helper Rd, Sc, Gc, Ls, Rm or any built-in alias (Rd deleted files once).
  - Never patch a file with regex that I (the assistant) have not seen. Ask for the lines first: `Select-String -Path f -Pattern x | ForEach-Object { "$($_.LineNumber): $($_.Line.Trim())" }`.
  - Line-number patches must verify the lines before writing. `InsertRange` needs `[string[]]`.
  - No `elseif` on a new line after a closing brace.
- Check: `npx tsc --noEmit 2>&1 | Select-String "error TS" | Select-Object -First 8`.
- Sport slugs may be `football-livescores`: match with `/^football/i`, never `=== 'football'`.
- Paste only error lines, not whole logs. Quote paths containing (frontend) or [slug]; use -LiteralPath for [slug].
- Restore a damaged file: `git log --format=%h -- file`, then `git restore --source=<hash> -- file`. VS Code Local History also works.
  - Wrap every patch in `& { ... }` so a failed check aborts the whole block (a pasted script keeps running after a `throw` otherwise).
  - PowerShell variables are case-insensitive: never use `$p` and `$P` together. Use distinct names.
  - Paste long scripts in short pieces; a cut-off paste stalls at the `>>` prompt (Ctrl+C). Helpers and their calls go in the same paste.
  - A "before N" commit is skipped when the tree is clean, so a missing commit proves nothing. Check file contents.
  - Patch guards: refuse if the new text (e.g. ChartGrid) is already present, so a re-run cannot double-apply.
  - Deleted routes linger in `.next\types`: `Remove-Item -LiteralPath .next\types -Recurse -Force`.
  - Header rules in styles.css (`header a`, `!important`) beat Tailwind classes; menus use the dedicated `.ki-drop` class.
  - Next.js: a `page.tsx` and `route.ts` cannot share a folder (notifications route lives at /cron/notifications/api).

## Data rules decided
- Hire cost is a minimum; home team of a non-neutral match pays; neutral matches charge no team; owner-team home or "free use" = 0.
- Attendance counts for home non-neutral matches; public pages show group averages only, groups need 3+ matches.
- Finished match needs both scores. Walkover/abandoned use the "Result type" box (status stays Finished); walkovers are excluded from scoreline stats.
- Line-up: goalkeeper box + 10 outfield = 11 (football/hockey); rugby 15s adds "Players 12 to 15"; players only from the chosen side's squad; nobody twice; drafts copied from the team's last line-up; "copy from" field.
- Referee stats count the centre referee (CR) only.
- Competitions: scope (domestic/continental/world), participants (clubs/national teams), "show on analysis pages", parent for zones, relegated/promoted positions ("3" = bottom/top three).
- National teams: one Team record per discipline (e.g. "Kenya (Rugby 7s, men)") with displayName "Kenya", nickname, discipline; players linked by samePerson.
- Injuries: club-reported, one open injury per player. Sponsorship deals need a source link; shirt-front deals cannot overlap.

## Built (summary)
Livescores (calendar, sidebar by sport), standings, competitions, teams, national teams and call-ups, stadiums (owners, constituency, hire cost, Paybill), matches (neutral, round list, free entry, offers, result type, subs with minutes), lineups, coaches, referees (+ analysis), players (by league, positions, minutes and subs, line-up trends, injuries, analytics page), gate tracker, ticket platforms, venue spend, The Analyst menu, startup raises analysis, jobs analysis, sponsorship deals, startups (profiles, directory, list-yours), investors.
Added recently: ChartGrid on team performance, gate tracker, injuries, stadium analysis, stadium insights, free-and-gate; startup names link to profiles in raise details; /privacy page; fixtures importer neutral/leg/hire columns; section loading skeletons (sports, quiz, startups, jobs, polls, events); Pata Grao maps (load near view, open after 5s, ordered by usage); footer socials (X, Facebook, LinkedIn); .ki-drop dropdown fix. One-off cron routes and MatchEvents removed.
## Open / next
1. Ticket-platforms teams page: check whether ChartGrid was applied (`Select-String ChartGrid` on the file). Either the plain two-grid patch OR a redesign (spread -> Donut, loyalty -> Scatter, pairs -> Heatmap), not both.
2. cron-job.org: notifications job must call /cron/notifications/api.
3. Migration 20261111_143802_add_performance_indexes: check `npx payload migrate:status`; if pending, back up, scan up SQL, migrate.
4. Repo hygiene: add to .gitignore supabase_csv_exports/ (holds users, subscribers, contact messages), kickoff-dump.txt, export.txt, migrate.log, insights.patch, patch.ps1. Decide on scripts/*.mjs and the player analytics work (commit or ignore).
5. Template leftovers: README.md (Mongo text), src/app/my-route, src/components/page.tsx, tests/.
6. Quick checks: /privacy and footer link, stadium analysis Fill/Ownership, startup links, importer test CSV (dry run, bad leg=3).
7. Footer: Instagram, YouTube, TikTok URLs when accounts exist. Privacy page: mention Cookie settings button once its behaviour is known.
8. Data: 49 players have no gender.
9. Optional: CRON_SECRET rotation (old secret and no header must give 401); chart-type upgrades; stadium usage keyed by team id.
