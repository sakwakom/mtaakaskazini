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
  - Never paste command OUTPUT (lines like `526: ...` or `--- heading`) into PowerShell; paste only scripts. Long scripts are split into pieces that each check the previous piece ran.
  - Select fields are varchar here (events.type, etc.): adding options needs no migration. New arrays/tables DO need one (back up, scan up SQL; `down` becomes `SELECT 1`; the scan will match the DROPs inside `down`, which is expected).
  - Never commit backups/ or data exports (personal data); check `git log --stat origin/main..HEAD | Select-String "backups/"` before pushing.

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
Added since: /match/[id] page (tabs Details/Stats/Line-ups/Table via ?tab=, results link to it, in sitemap; basketball = 4x15 quarters + OT; events by half; stats tab only when data); Match stats tab on Matches (periodScores, teamStats; lists in lib/matchStats.ts); rugby event types (conversion, drop-goal, missed variants) and assist, limited per sport by EVENTS_FOR_SPORT with validation on save; rugby player columns (Conv, Pens, DG) and rugbyDiscipline cards on team performance; player career profile /sports/players/[id] (merges records linked by samePerson); Pata Grao maps load near view.

## Open / next
1. Sport-aware event dropdown in the Events tab (needs a custom Payload select component; today wrong-sport types are only rejected on save).
2. Rugby team stats beyond discipline (conversion success rate); possession etc. only where staff enter them.
3. Check: signed-out /match/<id> loads (else overrideAccess: true); rugby performance cards; player profile with linked records.
4. cron-job.org notifications job must call /cron/notifications/api.
5. Data: 49 players have no gender; set samePerson whenever a player moves club.
6. Footer: Instagram, YouTube, TikTok URLs; privacy page: mention Cookie settings button.
7. Optional: CRON_SECRET rotation; chart-type upgrades on ticket-platforms teams page; stadium usage keyed by team id.
