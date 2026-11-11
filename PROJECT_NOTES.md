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
Livescores (calendar, sidebar by sport), standings (league/home/away/form/scorers/GK, click club for results), competitions, teams, national teams and call-ups, stadiums (owners, constituency fills county, hire cost, Paybill on gate-only), matches (neutral, round list, free entry, offers, result type, subs with minutes), lineups, coaches (licences, stints, tenure, records), referees (+ analysis, most/no-card matches), players (by league, positions, minutes and subs, line-up trends, nationality, birthdays/age, injuries), gate tracker, ticket platforms, venue spend, The Analyst menu (Teams/Stadiums/Referees/Coaches/Injuries), hover sub-menus, startup raises analysis, jobs analysis, sponsorship deals, startups (profiles, directory, list-yours form), investors (list and portfolio), seed routes (delete after use).

## Open / next
1. Link startup names in raises charts to profiles.
2. Wrap related charts in `<ChartGrid>` on: team performance, gate tracker prices, injuries, stadium analysis.
3. Stadium usage keyed by team id (only if Kenya national team records combining is a problem).
4. Run seed-startups route (dry run, then ?apply=1), then delete it. Delete other one-off cron routes.
5. Old tsc errors in quiz/poll/Bracket files; fixtures importer ignores neutral/leg/hire/owner; privacy page should mention anonymous ticket-click counting; CRON_SECRET rotation.
6. Confirm migrations ran: `npx payload migrate:status`.