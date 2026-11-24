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
  - Read/write files with [IO.File]::ReadAllText/WriteAllText/ReadAllLines using `System.Text.UTF8Encoding = [Text.UTF8Encoding]::new(False)`. Define `System.Text.UTF8Encoding` in each new session.
  - NEVER name a helper Rd, Sc, Gc, Ls, Rm or any built-in alias (Rd deleted files once).
  - Never patch a file with regex that I (the assistant) have not seen. Ask for the lines first: `Select-String -Path f -Pattern x | ForEach-Object { "$($_.LineNumber): $($_.Line.Trim())" }`.
  - Line-number patches must verify the lines before writing. `InsertRange` needs `[string[]]`.
  - No `elseif` on a new line after a closing brace.
- Check: `npx tsc --noEmit 2>&1 | Select-String "error TS" | Select-Object -First 8`.
- Sport slugs may be `football-livescores`: match with `/^football/i`, never `=== 'football'`.
- Paste only error lines, not whole logs. Quote paths containing (frontend) or [slug]; use -LiteralPath for [slug].
- Restore a damaged file: `git log --format=%h -- file`, then `git restore --source=<hash> -- file`. VS Code Local History also works.
  - Wrap every patch in `& { ... }` so a failed check aborts the whole block (a pasted script keeps running after a `throw` otherwise).
  - PowerShell variables are case-insensitive: never use `` and `` together. Use distinct names.
  - Paste long scripts in short pieces; a cut-off paste stalls at the `>> prompt (Ctrl+C). Helpers and their calls go in the same paste.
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
Assists: optional "Assisted by" (assistRef) on goal/try/field-goal/three-pointer events, with a sport icon (components/AssistIcon.tsx); old stand-alone assist rows were merged into it and deleted (type kept as legacy). Basketball scoring types field-goal, three-pointer, free-throw. Sport-aware Type dropdown in the Events tab (components/admin/EventTypeField.tsx, EVENTS_FOR_SPORT in lib/matchLists.ts). Migration add_assist_ref applied.
Standings sub-tabs (second row in StandingsTabs.tsx): per-competition checkboxes in Competitions > "Tabs to show on Livescores" (showTabs): Top scorers (Top try scorers for rugby), Assists (off by default, new sub-tab from assistRef counts in competitionData.ts) and Goalkeepers. League/Home/Away/Form always show. The other seven showTabs_* columns exist but are hidden in admin: NEVER accept a DROP COLUMN show_tabs_* in a future migration. Top row of CompetitionView keeps the original football check (=== 'football' never matches football-livescores, so the top-row football-only tabs stay hidden on purpose). Players list has an Assists column. Migrations add_assist_ref and add_competition_tabs applied.

## Open / next
1. When rugby data exists: check the Top try scorers sub-tab counts tries (byGroup in lib/gkStats.ts counts goals only; patch if empty).
2. Optional: CRON_SECRET rotation; chart-type upgrades on ticket-platforms teams page; stadium usage keyed by team id.
3. Footer: Instagram, YouTube, TikTok URLs when accounts exist.
---
## Update: Admin Dashboard Widgets (Nov 2026)
- **Architecture:** Dashboard widgets live in `src/components/admin/dashboard/`. Wired via `admin.components.beforeDashboard` in `payload.config.ts`.
- **Payload 3 Gotcha:** `beforeDashboard` components receive `{ user, payload, ... }` directly. They **do not** receive `req` (that was Payload 2).
- **Roles:** `req.user.role` is singular (reader, author, editor, admin). Readers currently CANNOT access `/admin` (blocked by `Users.access.admin`). Any reader-facing dashboard must be built on the public frontend.
- **Dashboard Layout:** Uses `DashboardSection.tsx` (native `<details>`/`<summary>` tags for zero-JS collapse) and a black theme (`var(--theme-elevation-0)`). 
- **Widgets Built:** Data Health, Today's Fixtures, Live Now, Lineup Hygiene, KPL Snapshot, Pending Review, My Content, Admin Metrics, Top Pages, Article Traffic, Category Traffic.
- **DB URL:** `payload.config.ts` uses `process.env.DATABASE_URL`. (Notes previously said `DATABASE_URI` — check `.env` if DB connects fail).

---
## Update: Admin Dashboard & User Preferences (Nov 2026)
- **Custom Admin Dashboard**: Created `/admin-dashboard` (route: `src/app/(frontend)/admin-dashboard/`). Fully protected by roles (admin/editor). Uses a bespoke dark UI, not Payload's default.
- **Dashboard Sections**: Uses `DashboardSection.tsx` (native `<details>`/`<summary>`) to group widgets.
- **Widgets**: Data Health, Today's Fixtures, Live Now, Pending Review, Admin Metrics, Top Pages, Article Traffic, Category Traffic, My Content, Lineup Hygiene, KPL Snapshot.
- **Export**: League Dashboard includes CSV and PDF exports (`/api/export/competitions` and `/competitions-pdf`).
- **User Preferences (Preference Center)**: Added a global popup (triggered via `localStorage`) and `/account` page allowing users to manage Newsletter, Events, Quizzes, Polls, Jobs, Raises, Matches, and Data Updates.
- **Departments**: Added `departments` (select/hasMany: sports, tech, news) to the `Users` collection for role-based access control.
- **NotificationPrefs**: Added `polls` and `jobs` checkboxes.

## UI/UX rules (locked — Pacer Dark Theme)

### Core theme
- Dark mode only. No light mode toggles. Body: `#101a14`. Accent: `#83c68e` (mint/lime). Text: `#ffffff`.
- Borders are **dotted** `1px rgba(255,255,255,0.15)`. Never solid, never thick.
- Rounded corners are `rounded-sm` (2px) or `rounded-none`. No `rounded-md`/`lg`/`xl`.
- Typography: Anton for display, Source Serif 4 for body, Space Mono for numbers/kickers/labels.

### Active states (permanent lime green)
- Every active menu item, tab, sub-tab, and current-page indicator uses **solid lime green** background `bg-[#83c68e] text-[#101a14]`.
- No underline-only active states. No border-only active states. Always full fill.
- The **Agent** link in the top bar and profile menu uses lime green permanently (not just on hover) because it is a premium feature.
- Applies to: Header, SectionSubNav, dropdowns, pagination, filter pills, table tabs, profile menu.

### CTAs (all lime green)
- Every call-to-action button (Subscribe, Start Reading, Read Full Story, Vote, Apply, Submit, Send, etc.) uses `bg-[#83c68e] text-[#101a14]`.
- The `.btn-cta` utility class is the canonical CTA style. Do not invent new CTA colors.

### Legibility
- No text below 10px. No `text-gray-400` on any surface.
- Every button must have explicit `text-white` or `text-[#101a14]`. Never rely on inherited color.
- The logo wordmark: "KASKAZINI" + "INTEL" both solid `#ffffff`. Never dimmed.
- Data Engine controls: solid dark green backgrounds with white or lime text, never translucent.

### Floating navbar
- The main nav row (logo + The Analyst/Features/Livescores/Quiz/Polls/Jobs/Events + actions) is a **floating pill**: `p-2` wrapper, `rounded-sm` inner, `bg-[#101a14]/80 backdrop-blur-xl`, dotted border.
- Top utility bar and SectionSubNav stay flat (not floating).
- Content scrolling behind the pill is blurred by the backdrop filter.

### Mega menus (all nav sections)
- Every nav section with sub-pages opens a **3-column mega menu**: 2 columns of links + 1 column of a featured story.
- Links use the Pacer pattern: 44×44 dotted icon box, Source Serif title, Space Mono sublabel, sliding → arrow on hover.
- Featured story = **most-hit article from the last 48h** OR **admin-overridden article** (see Articles collection field `megaMenuFeatured`).
- Icons are inline SVG (stroke-width 1.5, no fill) matching the section's purpose.

### Migration required
- Articles collection gains a `megaMenuFeatured` boolean. When true, that article is promoted to every mega menu's featured slot. Admins set this in Payload. Fallback = highest-hit article published in the last 48h.
