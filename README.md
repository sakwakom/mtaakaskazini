# Kaskazini Intel

Sports data and startup/tech insights for Kenya. Tagline: THE TRUE NORTH FOR INSIGHTS.

Stack: Next.js 15, Payload 3 (admin at `/admin`), Postgres on Supabase, Tailwind v4.

## Run locally

1. `npm install`
2. Create `.env` with the database URL, `PAYLOAD_SECRET` and `CRON_SECRET` (ask the project owner; never commit it).
3. `npm run dev`, then open http://localhost:3000

## Database changes

`push` is off, so schema changes go through migrations only:
`npx payload migrate:create name`, review the `up` SQL for `DROP`/`DELETE`/`TRUNCATE`, then `npx payload migrate` and `npm run generate:types`. Back up first. Never run `migrate:down`, `refresh` or `fresh`.

## Scheduled jobs

Routes under `/cron/*` need the header `Authorization: Bearer <CRON_SECRET>`.
Notifications run at `/cron/notifications/api`.

## Notes

See `PROJECT_NOTES.md` for working rules, data rules and open tasks.
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ nationwideData.json
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ collect
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  └─ export
│  │  │     └─ competitions
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  └─ LineupQuickEdit.tsx
│  │  ├─ admin-dashboard
│  │  │  └─ AdminSidebar.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  └─ frontend.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     └─ dataEngineTiers.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ nationwideData.json
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ collect
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx)
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  └─ QuickLineupImporter.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ scope.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  └─ frontend.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     └─ importer.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ nationwideData.json
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ collect
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  └─ QuickLineupImporter.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ scope.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  └─ frontend.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     └─ importer.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ collect
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  └─ QuickLineupImporter.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ scope.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     └─ importer.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ importer-context.txt
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ migrate-safe.ps1
├─ migration-guard.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ schemaLock.int.spec.ts
├─ schemaLock.ts
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ backup.ps1
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ collect
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ events
│  │  │     │  └─ route.ts
│  │  │     ├─ extract
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ ImporterSourceBar.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickEventsImporter.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  └─ QuickLineupImporter.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ sx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ scope.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rounds.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ teamStatus.ts
│  │  ├─ teamStatusRugby.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     ├─ importer.int.spec.ts
│     └─ teamStatus.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ importer-context.txt
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ migrate-safe.ps1
├─ migration-guard.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ schema.lock.json
├─ schemaLock.ts
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ backup.ps1
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ finish-repair.mjs
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ migrate-safe.ps1
│  ├─ migration-guard.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ collect
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ events
│  │  │     │  └─ route.ts
│  │  │     ├─ extract
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ ImporterSourceBar.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickEventsImporter.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  └─ QuickLineupImporter.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatchImporterWorkbench.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HeaderNavLink.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ scope.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rounds.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ schemaLock.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsExtras.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ teamStatus.ts
│  │  ├─ teamStatusFootball.ts
│  │  ├─ teamStatusRugby.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  ├─ 20261124_195541_restore_competition_fields.json
│  │  ├─ 20261124_195541_restore_competition_fields.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     ├─ importer.int.spec.ts
│     ├─ schemaLock.int.spec.ts
│     ├─ standingsExtras.int.spec.ts
│     └─ teamStatus.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ importer-context.txt
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ migrate-safe.ps1
├─ migration-guard.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ schema.lock.json
├─ schemaLock.ts
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ backup.ps1
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ finish-repair.mjs
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ migrate-safe.ps1
│  ├─ migration-guard.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ collect
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ events
│  │  │     │  └─ route.ts
│  │  │     ├─ extract
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ CreditSeatLedger.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ OutboxEvents.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ ImporterSourceBar.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickEventsImporter.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  └─ QuickLineupImporter.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatchImporterWorkbench.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HeaderNavLink.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ scope.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rounds.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ schemaLock.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsExtras.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ teamStatus.ts
│  │  ├─ teamStatusFootball.ts
│  │  ├─ teamStatusRugby.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  ├─ 20261124_195541_restore_competition_fields.json
│  │  ├─ 20261124_195541_restore_competition_fields.ts
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.json
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     ├─ importer.int.spec.ts
│     ├─ schemaLock.int.spec.ts
│     ├─ standingsExtras.int.spec.ts
│     └─ teamStatus.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ importer-context.txt
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ migrate-safe.ps1
├─ migration-guard.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ schema.lock.json
├─ schemaLock.ts
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ backup.ps1
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ finish-repair.mjs
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ migrate-safe.ps1
│  ├─ migration-guard.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ collect
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ events
│  │  │     │  └─ route.ts
│  │  │     ├─ extract
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ CreditSeatLedger.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ OutboxEvents.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ ImporterSourceBar.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickEventsImporter.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  └─ QuickLineupImporter.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatchImporterWorkbench.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HeaderNavLink.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ scope.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rounds.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ schemaLock.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsExtras.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ teamStatus.ts
│  │  ├─ teamStatusFootball.ts
│  │  ├─ teamStatusRugby.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  ├─ 20261124_195541_restore_competition_fields.json
│  │  ├─ 20261124_195541_restore_competition_fields.ts
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.json
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     ├─ importer.int.spec.ts
│     ├─ schemaLock.int.spec.ts
│     ├─ standingsExtras.int.spec.ts
│     └─ teamStatus.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ importer-context.txt
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ migrate-safe.ps1
├─ migration-guard.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ schema.lock.json
├─ schemaLock.ts
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ backup.ps1
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ finish-repair.mjs
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ migrate-safe.ps1
│  ├─ migration-guard.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ agent
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ film
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ events
│  │  │     │  └─ route.ts
│  │  │     ├─ extract
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ CreditSeatLedger.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ OutboxEvents.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ ImporterSourceBar.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickEventsImporter.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  └─ QuickLineupImporter.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatchImporterWorkbench.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ FilmRoom.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HeaderNavLink.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ batchWorker.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ rbacFbac.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ scope.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rounds.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ schemaLock.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsExtras.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ teamStatus.ts
│  │  ├─ teamStatusFootball.ts
│  │  ├─ teamStatusRugby.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  ├─ 20261124_195541_restore_competition_fields.json
│  │  ├─ 20261124_195541_restore_competition_fields.ts
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.json
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineIngestion.int.spec.ts
│     ├─ dataEngineLedger.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     ├─ importer.int.spec.ts
│     ├─ schemaLock.int.spec.ts
│     ├─ standingsExtras.int.spec.ts
│     └─ teamStatus.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ club-profile-context.txt
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ importer-context.txt
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ migrate-safe.ps1
├─ migration-guard.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  └─ sw-collect.js
├─ README.md
├─ schema.lock.json
├─ schemaLock.ts
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ backup.ps1
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ finish-repair.mjs
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ migrate-safe.ps1
│  ├─ migration-guard.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  └─ set-quins-nov21-lineups.ts
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ agent
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ film
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ sponsors
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ admin
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  └─ onboard
│  │  │  │     └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ events
│  │  │     │  └─ route.ts
│  │  │     ├─ extract
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ CreditSeatLedger.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ OutboxEvents.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ ImporterSourceBar.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickEventsImporter.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  └─ QuickLineupImporter.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatchImporterWorkbench.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ FilmRoom.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  └─ PublicMatchInsights.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HeaderNavLink.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ auth.ts
│  │  │  ├─ batchWorker.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ rbacFbac.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ scope.ts
│  │  │  └─ tiers.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rounds.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ schemaLock.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsExtras.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ teamStatus.ts
│  │  ├─ teamStatusFootball.ts
│  │  ├─ teamStatusRugby.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  ├─ 20261124_195541_restore_competition_fields.json
│  │  ├─ 20261124_195541_restore_competition_fields.ts
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.json
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineIngestion.int.spec.ts
│     ├─ dataEngineLedger.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     ├─ importer.int.spec.ts
│     ├─ schemaLock.int.spec.ts
│     ├─ standingsExtras.int.spec.ts
│     └─ teamStatus.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
├─ vitest.setup.ts
└─ _audit
   ├─ buttons
   │  ├─ src__app__(frontend)__contact__page.tsx
   │  ├─ src__app__(frontend)__events__submit__page.tsx
   │  ├─ src__app__(frontend)__import-fixtures__page.tsx
   │  ├─ src__app__(frontend)__import-raises__page.tsx
   │  ├─ src__app__(frontend)__login__page.tsx
   │  ├─ src__app__(frontend)__quiz__create__page.tsx
   │  ├─ src__app__(frontend)__signup__page.tsx
   │  ├─ src__app__(frontend)__sports__teams-sync__page.tsx
   │  ├─ src__app__(frontend)__startups__list-yours__StartupForm.tsx
   │  ├─ src__components__AddToCalendar.tsx
   │  ├─ src__components__AuthForms.tsx
   │  ├─ src__components__BackToTop.tsx
   │  ├─ src__components__BuyTicketButton.tsx
   │  ├─ src__components__CommentForm.tsx
   │  ├─ src__components__ContactForm.tsx
   │  ├─ src__components__dataEngine__CollectorHub.tsx
   │  ├─ src__components__dataEngine__PitchCollector.tsx
   │  ├─ src__components__FormBits.tsx
   │  ├─ src__components__Header.tsx
   │  ├─ src__components__ImportFixturesForm.tsx
   │  ├─ src__components__ImportRaisesForm.tsx
   │  ├─ src__components__LogoutButton.tsx
   │  ├─ src__components__NewsletterForm.tsx
   │  ├─ src__components__PollBuilder.tsx
   │  ├─ src__components__PollVoteForm.tsx
   │  ├─ src__components__PreferenceCenter.tsx
   │  ├─ src__components__QuestionsEditor.tsx
   │  ├─ src__components__QuizBuilder.tsx
   │  ├─ src__components__QuizPlayer.tsx
   │  ├─ src__components__ReportQuestion.tsx
   │  ├─ src__components__ShareButtons.tsx
   │  └─ src__components__ThemeToggle.tsx
   └─ buttons.zip

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ club-links-context-2.txt
├─ club-links-context.txt
├─ club-profile-context-2.txt
├─ club-profile-context.txt
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_HANDOFF.txt
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ Dockerfile.worker
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ importer-context.txt
├─ k8s
│  └─ data-engine.yaml
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ migrate-safe.ps1
├─ migration-guard.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ patches
│  ├─ club-profile.ps1
│  ├─ jobs-num-fix.ps1
│  └─ teams-honours.ps1
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  ├─ earth-data-bg.jpg
│  └─ sw-collect.js
├─ README.md
├─ schema.lock.json
├─ schemaLock.ts
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ backup.ps1
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ finish-repair.mjs
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ migrate-safe.ps1
│  ├─ migration-guard.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  ├─ set-quins-nov21-lineups.ts
│  └─ update-admin-links.ps1
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ agent
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ visuals
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ film
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ sponsors
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  ├─ Kaskazini
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ admin
│  │  │  │  │  └─ upgrade-user
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ crew-stream
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ onboard
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ video
│  │  │  │     ├─ active-learning
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ ai-ingest
│  │  │  │        └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ events
│  │  │     │  └─ route.ts
│  │  │     ├─ extract
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ CreditSeatLedger.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ OutboxEvents.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ QuickActions.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ ImporterSourceBar.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickEventsImporter.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  ├─ QuickLineupImporter.tsx
│  │  │  ├─ StartupLookupField.tsx
│  │  │  └─ StartupRaisesTab.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatchImporterWorkbench.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ ChartPopup.tsx
│  │  ├─ club
│  │  │  ├─ ClubKit.tsx
│  │  │  └─ ClubViews.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ FilmRoom.tsx
│  │  │  ├─ FilmTimelineBar.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  ├─ PitchMetricPad.tsx
│  │  │  ├─ PitchShotMap.tsx
│  │  │  ├─ PitchVectorMap.tsx
│  │  │  ├─ PitchZoneGrid.tsx
│  │  │  ├─ PublicMatchInsights.tsx
│  │  │  ├─ TacticalPitchSvg.tsx
│  │  │  └─ VisualsBuilder.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HeaderNavLink.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ InstrumentChart.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SmileChart.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubmitStartupForm.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ hooks
│  │  └─ dataEngine
│  │     └─ useOfflineMatchSync.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ clubData.ts
│  │  ├─ clubStats.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ apiClient.ts
│  │  │  ├─ auth.ts
│  │  │  ├─ batchWorker.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ flow.ts
│  │  │  ├─ insights.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ pitchGeometry.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ rbacFbac.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ saga.ts
│  │  │  ├─ scope.ts
│  │  │  ├─ tiers.ts
│  │  │  ├─ visualsMetrics.ts
│  │  │  └─ xg.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ flags.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rounds.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ schemaLock.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsExtras.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ teamStatus.ts
│  │  ├─ teamStatusFootball.ts
│  │  ├─ teamStatusRugby.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  ├─ 20261124_195541_restore_competition_fields.json
│  │  ├─ 20261124_195541_restore_competition_fields.ts
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.json
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.ts
│  │  ├─ 20261127_075004_startup_raises_instruments_and_links.json
│  │  ├─ 20261127_075004_startup_raises_instruments_and_links.ts
│  │  ├─ 20261128_194645_add_team_honours.json
│  │  ├─ 20261128_194645_add_team_honours.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ startup-bundle.txt
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineIngestion.int.spec.ts
│     ├─ dataEngineInvariants.int.spec.ts
│     ├─ dataEngineLedger.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     ├─ dataEngineVideoSaga.int.spec.ts
│     ├─ importer.int.spec.ts
│     ├─ schemaLock.int.spec.ts
│     ├─ standingsExtras.int.spec.ts
│     └─ teamStatus.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ club-links-context-2.txt
├─ club-links-context.txt
├─ club-profile-context-2.txt
├─ club-profile-context.txt
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_HANDOFF.txt
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ Dockerfile.worker
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ importer-context.txt
├─ k8s
│  └─ data-engine.yaml
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ migrate-safe.ps1
├─ migration-guard.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ patches
│  ├─ club-profile.ps1
│  ├─ jobs-num-fix.ps1
│  └─ teams-honours.ps1
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  ├─ earth-data-bg.jpg
│  └─ sw-collect.js
├─ README.md
├─ schema.lock.json
├─ schemaLock.ts
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ backup.ps1
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ finish-repair.mjs
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ migrate-safe.ps1
│  ├─ migration-guard.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  ├─ set-quins-nov21-lineups.ts
│  └─ update-admin-links.ps1
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ agent
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ visuals
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ film
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ sponsors
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  ├─ Kaskazini
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ admin
│  │  │  │  │  └─ upgrade-user
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ crew-stream
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ onboard
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ video
│  │  │  │     ├─ active-learning
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ ai-ingest
│  │  │  │        └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ events
│  │  │     │  └─ route.ts
│  │  │     ├─ extract
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ CreditSeatLedger.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ OutboxEvents.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ QuickActions.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ ImporterSourceBar.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickEventsImporter.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  ├─ QuickLineupImporter.tsx
│  │  │  ├─ StartupLookupField.tsx
│  │  │  └─ StartupRaisesTab.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatchImporterWorkbench.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ ChartPopup.tsx
│  │  ├─ club
│  │  │  ├─ ClubKit.tsx
│  │  │  └─ ClubViews.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ FilmRoom.tsx
│  │  │  ├─ FilmTimelineBar.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  ├─ PitchMetricPad.tsx
│  │  │  ├─ PitchShotMap.tsx
│  │  │  ├─ PitchVectorMap.tsx
│  │  │  ├─ PitchZoneGrid.tsx
│  │  │  ├─ PublicMatchInsights.tsx
│  │  │  ├─ TacticalPitchSvg.tsx
│  │  │  └─ VisualsBuilder.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HeaderNavLink.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ InstrumentChart.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SmileChart.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubmitStartupForm.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ hooks
│  │  └─ dataEngine
│  │     └─ useOfflineMatchSync.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ clubData.ts
│  │  ├─ clubStats.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ apiClient.ts
│  │  │  ├─ auth.ts
│  │  │  ├─ batchWorker.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ flow.ts
│  │  │  ├─ insights.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ pitchGeometry.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ rbacFbac.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ saga.ts
│  │  │  ├─ scope.ts
│  │  │  ├─ tiers.ts
│  │  │  ├─ visualsMetrics.ts
│  │  │  └─ xg.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ flags.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rounds.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ schemaLock.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsExtras.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ teamStatus.ts
│  │  ├─ teamStatusFootball.ts
│  │  ├─ teamStatusRugby.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  ├─ 20261124_195541_restore_competition_fields.json
│  │  ├─ 20261124_195541_restore_competition_fields.ts
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.json
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.ts
│  │  ├─ 20261127_075004_startup_raises_instruments_and_links.json
│  │  ├─ 20261127_075004_startup_raises_instruments_and_links.ts
│  │  ├─ 20261128_194645_add_team_honours.json
│  │  ├─ 20261128_194645_add_team_honours.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ startup-bundle.txt
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineIngestion.int.spec.ts
│     ├─ dataEngineInvariants.int.spec.ts
│     ├─ dataEngineLedger.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     ├─ dataEngineVideoSaga.int.spec.ts
│     ├─ importer.int.spec.ts
│     ├─ schemaLock.int.spec.ts
│     ├─ standingsExtras.int.spec.ts
│     └─ teamStatus.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```
```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ club-links-context-2.txt
├─ club-links-context.txt
├─ club-profile-context-2.txt
├─ club-profile-context.txt
├─ context-dump.txt
├─ DATA_ENGINE_HANDOFF.md
├─ DATA_ENGINE_HANDOFF.txt
├─ DATA_ENGINE_README.md
├─ docker-compose.yml
├─ Dockerfile
├─ Dockerfile.worker
├─ eslint.config.mjs
├─ export_supabase.py
├─ get-files.ps1
├─ HANDOFF_WIDGETS.md
├─ importer-context.txt
├─ k8s
│  └─ data-engine.yaml
├─ kpl-dump.txt
├─ kpl-lineups-report.txt
├─ kpl-squads-audit.txt
├─ migrate-safe.ps1
├─ migration-guard.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ patches
│  ├─ club-links.ps1
│  ├─ club-profile.ps1
│  ├─ jobs-num-fix.ps1
│  └─ teams-honours.ps1
├─ playwright.config.ts
├─ pnpm-workspace.yaml
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ public
│  ├─ collect-icon.svg
│  ├─ earth-data-bg.jpg
│  └─ sw-collect.js
├─ README.md
├─ schema.lock.json
├─ schemaLock.ts
├─ scripts
│  ├─ archive
│  │  ├─ add-caf-a.mjs
│  │  ├─ add-indexes.mjs
│  │  ├─ add-rugby-stadiums-v2.mjs
│  │  ├─ add-rugby-stadiums-v3.mjs
│  │  ├─ add-rugby-stadiums.mjs
│  │  ├─ apply-image-lineups-v11.mjs
│  │  ├─ apply-image-lineups-v4.mjs
│  │  ├─ apply-image-lineups-v6.mjs
│  │  ├─ apply-image-lineups-v7.mjs
│  │  ├─ apply-image-lineups-v8.mjs
│  │  ├─ apply-image-lineups-v9.mjs
│  │  ├─ apply-image-lineups.mjs
│  │  ├─ audit-gk-positions.mjs
│  │  ├─ audit-kenya-cup-detail.mjs
│  │  ├─ audit-kenya-cup.mjs
│  │  ├─ audit-kpl-squads.mjs
│  │  ├─ audit-stadium-duplicates.mjs
│  │  ├─ backfill-stadium-ownership.mjs
│  │  ├─ cleanup-and-link.mjs
│  │  ├─ clear-constituencies.mjs
│  │  ├─ create-all-kenya-cups.mjs
│  │  ├─ create-blakblad-fixtures.mjs
│  │  ├─ create-missing-kenya-cup-men.mjs
│  │  ├─ find-kickoff-files.mjs
│  │  ├─ fix-all-locked-docs.mjs
│  │  ├─ fix-all-stadiums-columns.mjs
│  │  ├─ fix-failed-stadiums.mjs
│  │  ├─ fix-final-5.mjs
│  │  ├─ fix-harambee-fixtures.mjs
│  │  ├─ fix-kenya-cup-kickoffs.mjs
│  │  ├─ fix-labels-sql.mjs
│  │  ├─ fix-labels.mjs
│  │  ├─ fix-last-kenya-cup.mjs
│  │  ├─ fix-locked-docs.mjs
│  │  ├─ fix-police-matches.mjs
│  │  ├─ fix-police-sql.mjs
│  │  ├─ fix-rugby-orphans.mjs
│  │  ├─ fix-stadiums-nulls.mjs
│  │  ├─ fix-stadiums-rels.mjs
│  │  ├─ fix-strathmore.mjs
│  │  ├─ link-all-rugby-stadiums.mjs
│  │  ├─ link-masaku.mjs
│  │  └─ reconcile-kenya-cup-men.mjs
│  ├─ backup.ps1
│  ├─ check-db.mjs
│  ├─ CleanupSeed.ts
│  ├─ finish-repair.mjs
│  ├─ fix-kabras-nov21.ts
│  ├─ fix-nov21-lineups.ts
│  ├─ fixtures
│  │  ├─ create-harambee-stars-fixtures.mjs
│  │  ├─ create-ivory-coast-match.mjs
│  │  ├─ create-kenya-u23-callup.mjs
│  │  ├─ sync-fkf-wpl-round8.mjs
│  │  ├─ sync-matchweek7.mjs
│  │  ├─ sync-wnsl-round6.mjs
│  │  ├─ update-ivory-coast-match.mjs
│  │  └─ update-kenya-u23-lineup.mjs
│  ├─ imports
│  │  ├─ bulk-import-stadiums.mjs
│  │  ├─ import-coaches.mjs
│  │  ├─ import-rugby-stadiums.mjs
│  │  ├─ import-rugby-teams.mjs
│  │  ├─ import-teams.mjs
│  │  └─ import-women-rugby.mjs
│  ├─ lineups
│  │  └─ template.mjs
│  ├─ migrate-safe.ps1
│  ├─ migration-guard.mjs
│  ├─ nationwideData.json
│  ├─ patch-matches-importer.mjs
│  ├─ README.md
│  ├─ reports
│  │  ├─ add-guch-youth-players.mjs
│  │  ├─ add-madira-players.mjs
│  │  ├─ add-obucuun-players.mjs
│  │  ├─ audit-finished-matches.mjs
│  │  ├─ backfill-player-gender.mjs
│  │  ├─ bulk-update-stadium.mjs
│  │  ├─ check-next-kcb.mjs
│  │  ├─ check-tables.mjs
│  │  ├─ count-kpl-progress.mjs
│  │  ├─ create-gucha-obucuun-match.mjs
│  │  ├─ debug-player-dropdown.mjs
│  │  ├─ deep-check.mjs
│  │  ├─ dump-context.mjs
│  │  ├─ dump-kpl-data.mjs
│  │  ├─ dump-matchday-squads.mjs
│  │  ├─ export-stadiums.mjs
│  │  ├─ find-missing-stadiums.mjs
│  │  ├─ find-ulinzi-matches.mjs
│  │  ├─ fix-aps-lineups.mjs
│  │  ├─ fix-kpl-gw1-subs.mjs
│  │  ├─ fix-kpl-gw2-subs.mjs
│  │  ├─ fix-kpl-gw3-subs.mjs
│  │  ├─ fix-police-lineups.mjs
│  │  ├─ fix-posta-lineups.mjs
│  │  ├─ fix-shabana-lineups.mjs
│  │  ├─ group-kpl-by-stadium.mjs
│  │  ├─ kpl-by-venue.mjs
│  │  ├─ list-rugby-teams.mjs
│  │  ├─ list-stadiums.mjs
│  │  ├─ pull-all-stadiums.mjs
│  │  ├─ pull-all-teams.mjs
│  │  └─ report-kpl-lineups.mjs
│  ├─ seedNationwide.ts
│  ├─ seedRugby.ts
│  ├─ seedStreamPlatforms.ts
│  ├─ set-denmak-lineup.ts
│  ├─ set-kabras-apwarriors-nov21.ts
│  ├─ set-kcb-nov21-lineups.ts
│  ├─ set-kpl-nov20-events.ts
│  ├─ set-lineups-learning.ts
│  ├─ set-mombasa-nov21-lineup.ts
│  ├─ set-nov20-21-lineups.ts
│  ├─ set-nov21-rugby-lineups.ts
│  ├─ set-quins-nov21-lineups.ts
│  └─ update-admin-links.ps1
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ account
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ ManagePreferencesButtonWrapper.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ actions.ts
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ league
│  │  │  │  │  ├─ LeagueTable.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ team-dashboard
│  │  │  │     └─ page.tsx
│  │  │  ├─ agent
│  │  │  │  ├─ analytics
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ invite
│  │  │  │  │  └─ [token]
│  │  │  │  │     ├─ InviteAcceptClient.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ visuals
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     ├─ film
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ loading.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ report
│  │  │  │        └─ page.tsx
│  │  │  ├─ article
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ author
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ category
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ contact
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ cron
│  │  │  │  ├─ analytics-cleanup
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ livescore
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ api
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ data
│  │  │  │  └─ page.tsx
│  │  │  ├─ data-trove
│  │  │  │  ├─ from-our-past
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ og
│  │  │  │  │  └─ route.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ error.tsx
│  │  │  ├─ events
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ submit
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ calender.ics
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ page.tsx
│  │  │  ├─ features
│  │  │  │  └─ page.tsx
│  │  │  ├─ feed.xml
│  │  │  │  └─ route.ts
│  │  │  ├─ gate-analysis
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-report
│  │  │  │  └─ page.tsx
│  │  │  ├─ gate-tracker
│  │  │  │  └─ page.tsx
│  │  │  ├─ go
│  │  │  │  └─ ticket
│  │  │  │     └─ [id]
│  │  │  │        └─ route.ts
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ post
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ layout.tsx
│  │  │  ├─ live
│  │  │  │  └─ [id]
│  │  │  │     └─ route.ts
│  │  │  ├─ livescores
│  │  │  │  ├─ calendar
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ loading.tsx
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
│  │  │  ├─ match
│  │  │  │  └─ [id]
│  │  │  │     ├─ loading.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ match-desk
│  │  │  │  └─ page.tsx
│  │  │  ├─ newsletter
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [id]
│  │  │  │     └─ page.tsx
│  │  │  ├─ not-found.tsx
│  │  │  ├─ our-stories
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ page.tsx
│  │  │  ├─ polls
│  │  │  │  ├─ actions.ts
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ chart
│  │  │  │     │  └─ [q]
│  │  │  │     │     └─ route.ts
│  │  │  │     ├─ create
│  │  │  │     │  └─ page.tsx
│  │  │  │     └─ page.tsx
│  │  │  ├─ privacy
│  │  │  │  ├─ loading.tsx
│  │  │  │  └─ page.tsx
│  │  │  ├─ quiz
│  │  │  │  ├─ actions-create.ts
│  │  │  │  ├─ actions-edit.ts
│  │  │  │  ├─ actions-feedback.ts
│  │  │  │  ├─ actions-groups.ts
│  │  │  │  ├─ actions-manage.ts
│  │  │  │  ├─ actions-play.ts
│  │  │  │  ├─ actions-profile.ts
│  │  │  │  ├─ challenge
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ create
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ groups
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ manage
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ [kind]
│  │  │  │  │     └─ [id]
│  │  │  │  │        └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ profile
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ series
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     ├─ add
│  │  │  │     │  └─ page.tsx
│  │  │  │     ├─ page.tsx
│  │  │  │     └─ play
│  │  │  │        └─ page.tsx
│  │  │  ├─ search
│  │  │  │  └─ page.tsx
│  │  │  ├─ section
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ signup
│  │  │  │  └─ page.tsx
│  │  │  ├─ sports
│  │  │  │  ├─ coach-licences
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ coaches
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ records
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ injuries
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ analytics
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ positions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ stadiums
│  │  │  │  │  ├─ analysis
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ insights
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ performance
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ sponsors
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ loading.tsx
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ the-analyst
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-offers
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ ticket-platforms
│  │  │  │  │  ├─ competitions
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ free-and-gate
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  ├─ teams
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  └─ trends
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ venue-spend
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  ├─ analysis
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ directory
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ list-yours
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ StartupForm.tsx
│  │  │  │  ├─ loading.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ stats
│  │  │  │  └─ page.tsx
│  │  │  ├─ styles.css
│  │  │  ├─ tag
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ tech
│  │  │  │  ├─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ track-view
│  │  │  │  └─ route.ts
│  │  │  ├─ unsubscribe
│  │  │  │  └─ page.tsx
│  │  │  └─ verify-email
│  │  │     └─ page.tsx
│  │  ├─ (payload)
│  │  │  ├─ api
│  │  │  │  ├─ graphql
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ graphql-playground
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ [...slug]
│  │  │  │     └─ route.ts
│  │  │  ├─ custom.scss
│  │  │  ├─ Kaskazini
│  │  │  │  ├─ importMap.js
│  │  │  │  └─ [[...segments]]
│  │  │  │     ├─ not-found.tsx
│  │  │  │     └─ page.tsx
│  │  │  └─ layout.tsx
│  │  ├─ api
│  │  │  ├─ admin-dashboard
│  │  │  │  ├─ lookups
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matrix
│  │  │  │  │  └─ [slug]
│  │  │  │  │     └─ route.ts
│  │  │  │  └─ team-stats
│  │  │  │     └─ route.ts
│  │  │  ├─ data-engine
│  │  │  │  ├─ admin
│  │  │  │  │  └─ upgrade-user
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ competitions
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     └─ approve
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ crew-stream
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ events
│  │  │  │  │  └─ sync
│  │  │  │  │     └─ route.ts
│  │  │  │  ├─ invites
│  │  │  │  │  ├─ accept
│  │  │  │  │  │  └─ route.ts
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ matches
│  │  │  │  │  ├─ route.ts
│  │  │  │  │  └─ [id]
│  │  │  │  │     ├─ approve
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ export
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     ├─ join
│  │  │  │  │     │  └─ route.ts
│  │  │  │  │     └─ state
│  │  │  │  │        └─ route.ts
│  │  │  │  ├─ onboard
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ video
│  │  │  │     ├─ active-learning
│  │  │  │     │  └─ route.ts
│  │  │  │     └─ ai-ingest
│  │  │  │        └─ route.ts
│  │  │  ├─ export
│  │  │  │  └─ competitions
│  │  │  │     └─ route.ts
│  │  │  └─ importer
│  │  │     ├─ apply
│  │  │     │  └─ route.ts
│  │  │     ├─ events
│  │  │     │  └─ route.ts
│  │  │     ├─ extract
│  │  │     │  └─ route.ts
│  │  │     ├─ fixtures
│  │  │     │  └─ route.ts
│  │  │     └─ preview
│  │  │        └─ route.ts
│  │  ├─ manifest.ts
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ AgentCompetitions.ts
│  │  ├─ AgentInvites.ts
│  │  ├─ AgentMatches.ts
│  │  ├─ Articles.ts
│  │  ├─ CallUps.ts
│  │  ├─ Categories.ts
│  │  ├─ Coaches.ts
│  │  ├─ CoachStints.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ CreditSeatLedger.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ ImportAudits.ts
│  │  ├─ InjuryTypes.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEventLedger.ts
│  │  ├─ Media.ts
│  │  ├─ Newsletters.ts
│  │  ├─ NotificationPrefs.ts
│  │  ├─ Offers.ts
│  │  ├─ OutboxEvents.ts
│  │  ├─ PageViews.ts
│  │  ├─ PastCategories.ts
│  │  ├─ Polls.ts
│  │  ├─ PollVotes.ts
│  │  ├─ QuizAttempts.ts
│  │  ├─ QuizChallenges.ts
│  │  ├─ QuizFeedback.ts
│  │  ├─ QuizGroups.ts
│  │  ├─ QuizOrganisations.ts
│  │  ├─ QuizPayouts.ts
│  │  ├─ QuizPlayers.ts
│  │  ├─ QuizQuestions.ts
│  │  ├─ QuizSeries.ts
│  │  ├─ QuizThemes.ts
│  │  ├─ Quizzes.ts
│  │  ├─ Referees.ts
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
│  │  ├─ StreamPlatforms.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketClicks.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ admin
│  │  │  ├─ CompetitionAwareNumber.tsx
│  │  │  ├─ dashboard
│  │  │  │  ├─ AdminMetrics.tsx
│  │  │  │  ├─ ArticleTraffic.tsx
│  │  │  │  ├─ CategoryTraffic.tsx
│  │  │  │  ├─ DashboardSection.tsx
│  │  │  │  ├─ DataHealth.tsx
│  │  │  │  ├─ KplSnapshot.tsx
│  │  │  │  ├─ LineupHygiene.tsx
│  │  │  │  ├─ LiveNow.tsx
│  │  │  │  ├─ MyContent.tsx
│  │  │  │  ├─ PendingReview.tsx
│  │  │  │  ├─ QuickActions.tsx
│  │  │  │  ├─ TodayFixtures.tsx
│  │  │  │  ├─ TopPages.tsx
│  │  │  │  └─ WidgetGrid.tsx
│  │  │  ├─ DuplicateConflictModal.tsx
│  │  │  ├─ EventTypeField.tsx
│  │  │  ├─ HomeGroundAutofill.tsx
│  │  │  ├─ ImporterSourceBar.tsx
│  │  │  ├─ LineupQuickEdit.tsx
│  │  │  ├─ QuickEventsImporter.tsx
│  │  │  ├─ QuickFixtureImporter.tsx
│  │  │  ├─ QuickLineupImporter.tsx
│  │  │  ├─ StartupLookupField.tsx
│  │  │  └─ StartupRaisesTab.tsx
│  │  ├─ admin-dashboard
│  │  │  ├─ AdminSidebar.tsx
│  │  │  ├─ DashboardCharts.tsx
│  │  │  ├─ MatchImporterWorkbench.tsx
│  │  │  ├─ MatrixTable.tsx
│  │  │  └─ TeamDashboardClient.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AssistIcon.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarChart.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ BuyTicketButton.tsx
│  │  ├─ Candles.tsx
│  │  ├─ CardMatches.tsx
│  │  ├─ ChartCard.tsx
│  │  ├─ ChartGrid.tsx
│  │  ├─ ChartPopup.tsx
│  │  ├─ club
│  │  │  ├─ ClubKit.tsx
│  │  │  └─ ClubViews.tsx
│  │  ├─ CohortGrid.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ dataEngine
│  │  │  ├─ CollectorHub.tsx
│  │  │  ├─ DualJoinClient.tsx
│  │  │  ├─ FilmRoom.tsx
│  │  │  ├─ FilmTimelineBar.tsx
│  │  │  ├─ MatchReportView.tsx
│  │  │  ├─ PitchCollector.tsx
│  │  │  ├─ PitchMetricPad.tsx
│  │  │  ├─ PitchShotMap.tsx
│  │  │  ├─ PitchVectorMap.tsx
│  │  │  ├─ PitchZoneGrid.tsx
│  │  │  ├─ PublicMatchInsights.tsx
│  │  │  ├─ TacticalPitchSvg.tsx
│  │  │  └─ VisualsBuilder.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ DivergingBar.tsx
│  │  ├─ Donut.tsx
│  │  ├─ DotPlot.tsx
│  │  ├─ DotRows.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FacetTable.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ FundingTimeline.tsx
│  │  ├─ Funnel.tsx
│  │  ├─ GameStateChart.tsx
│  │  ├─ GanttChart.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HeaderNavLink.tsx
│  │  ├─ Heatmap.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ InstrumentChart.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ KpiStrip.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LineChart.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ MatchCalendar.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PlatformShell.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ PreferenceCenter.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ RangeChart.tsx
│  │  ├─ RankedSpark.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ RoleGrid.tsx
│  │  ├─ Scatter.tsx
│  │  ├─ ScoreBubbles.tsx
│  │  ├─ ScorelineCharts.tsx
│  │  ├─ ScoringHeatmap.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SmileChart.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ SparkCards.tsx
│  │  ├─ SportsSidebar.tsx
│  │  ├─ StackedBars.tsx
│  │  ├─ StadiumMapCard.tsx
│  │  ├─ StadiumTabs.tsx
│  │  ├─ StandingsTabs.tsx
│  │  ├─ SubmitStartupForm.tsx
│  │  ├─ SubTabs.tsx
│  │  ├─ TeamLines.tsx
│  │  ├─ TeamScatter.tsx
│  │  ├─ TeamStatsTab.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
│  │  ├─ TierRanges.tsx
│  │  ├─ Treemap.tsx
│  │  ├─ Turnstile.tsx
│  │  ├─ ViewTracker.tsx
│  │  ├─ VisualBlock.tsx
│  │  ├─ VisualChart.tsx
│  │  ├─ VisualEmbed.tsx
│  │  ├─ VisualMap.tsx
│  │  ├─ VisualThumb.tsx
│  │  ├─ VisualTimeline.tsx
│  │  └─ Wordmark.tsx
│  ├─ globals
│  │  ├─ AnalyticsSettings.ts
│  │  ├─ LivescoreSettings.ts
│  │  └─ TickerSettings.ts
│  ├─ hooks
│  │  └─ dataEngine
│  │     └─ useOfflineMatchSync.ts
│  ├─ lib
│  │  ├─ abbrev.ts
│  │  ├─ adminMatrix.ts
│  │  ├─ analystMenu.ts
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ chartTheme.ts
│  │  ├─ clubData.ts
│  │  ├─ clubStats.ts
│  │  ├─ coachLicences.ts
│  │  ├─ coachLists.ts
│  │  ├─ coachRecord.ts
│  │  ├─ coachStats.ts
│  │  ├─ compCharts.ts
│  │  ├─ competitionData.ts
│  │  ├─ constituencies.ts
│  │  ├─ contact.ts
│  │  ├─ counties.ts
│  │  ├─ countries.ts
│  │  ├─ csv.ts
│  │  ├─ dataEngine
│  │  │  ├─ apiClient.ts
│  │  │  ├─ auth.ts
│  │  │  ├─ batchWorker.ts
│  │  │  ├─ compiler.ts
│  │  │  ├─ dictionary.ts
│  │  │  ├─ dualJoin.ts
│  │  │  ├─ flow.ts
│  │  │  ├─ insights.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ offlineQueue.ts
│  │  │  ├─ pitchGeometry.ts
│  │  │  ├─ promote.ts
│  │  │  ├─ rbacFbac.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ saga.ts
│  │  │  ├─ scope.ts
│  │  │  ├─ tiers.ts
│  │  │  ├─ visualsMetrics.ts
│  │  │  └─ xg.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ fixedLists.ts
│  │  ├─ flags.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateStats.ts
│  │  ├─ gateSync.ts
│  │  ├─ gkStats.ts
│  │  ├─ groundInsights.ts
│  │  ├─ hireOwner.ts
│  │  ├─ importer
│  │  │  ├─ fixtureService.ts
│  │  │  ├─ ledger.ts
│  │  │  ├─ normalizer.ts
│  │  │  ├─ parser.ts
│  │  │  ├─ persistence.ts
│  │  │  ├─ resilience.ts
│  │  │  ├─ resolver.ts
│  │  │  ├─ types.ts
│  │  │  └─ validator.ts
│  │  ├─ injuryStats.ts
│  │  ├─ jobs.ts
│  │  ├─ licences.ts
│  │  ├─ lineupCopy.ts
│  │  ├─ lineupFormats.ts
│  │  ├─ lineupTrends.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ matchStats.ts
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ playerAnalytics.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
│  │  ├─ promoFields.ts
│  │  ├─ quizAccess.ts
│  │  ├─ quizAi.ts
│  │  ├─ quizApi.ts
│  │  ├─ quizBank.ts
│  │  ├─ quizBuild.ts
│  │  ├─ quizCore.ts
│  │  ├─ quizData.ts
│  │  ├─ quizFields.ts
│  │  ├─ quizNav.ts
│  │  ├─ quizRank.ts
│  │  ├─ quizTopics.ts
│  │  ├─ raises.ts
│  │  ├─ raiseStats.ts
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ rounds.ts
│  │  ├─ rugbyStandings.ts
│  │  ├─ schemaLock.ts
│  │  ├─ scoreStats.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ sportsSide.ts
│  │  ├─ stadiumLists.ts
│  │  ├─ stadiumPerformance.ts
│  │  ├─ stadiumUsage.ts
│  │  ├─ standings.ts
│  │  ├─ standingsExtras.ts
│  │  ├─ standingsViews.ts
│  │  ├─ tableData.ts
│  │  ├─ teamCounties.ts
│  │  ├─ teamResults.ts
│  │  ├─ teamStats.ts
│  │  ├─ teamStatus.ts
│  │  ├─ teamStatusFootball.ts
│  │  ├─ teamStatusRugby.ts
│  │  ├─ ticketInfo.ts
│  │  ├─ ticketPlatformData.ts
│  │  ├─ ticketPlatformStats.ts
│  │  ├─ ticketPromos.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  ├─ venueSpend.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
│  │  ├─ 20261022_061946_add_team_gender.json
│  │  ├─ 20261022_061946_add_team_gender.ts
│  │  ├─ 20261022_113920.json
│  │  ├─ 20261022_113920.ts
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.json
│  │  ├─ 20261022_113952_add_cointy_and_stadium_ownership.ts
│  │  ├─ 20261024_031733.json
│  │  ├─ 20261024_031733.ts
│  │  ├─ 20261025_084321.json
│  │  ├─ 20261025_084321.ts
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.json
│  │  ├─ 20261026_024051_add_hire_cost_promos_clicks.ts
│  │  ├─ 20261027_173617_add_coach_licences.json
│  │  ├─ 20261027_173617_add_coach_licences.ts
│  │  ├─ 20261029_034754_add_lineup_complete.json
│  │  ├─ 20261029_034754_add_lineup_complete.ts
│  │  ├─ 20261029_093109_add_competition_organiser.json
│  │  ├─ 20261029_093109_add_competition_organiser.ts
│  │  ├─ 20261029_131833_add_events_organiser.json
│  │  ├─ 20261029_131833_add_events_organiser.ts
│  │  ├─ 20261101_111005_add_squad_nationality_history.json
│  │  ├─ 20261101_111005_add_squad_nationality_history.ts
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.json
│  │  ├─ 20261101_113334_add_ownership_constituency_free_use.ts
│  │  ├─ 20261101_161042_add_livescore_order_tags.json
│  │  ├─ 20261101_161042_add_livescore_order_tags.ts
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.json
│  │  ├─ 20261101_161401_add_competition_logo_parent_relegation.ts
│  │  ├─ 20261101_161745_add_competition_zone_fields.json
│  │  ├─ 20261101_161745_add_competition_zone_fields.ts
│  │  ├─ 20261102_063236_add_lineup_format.json
│  │  ├─ 20261102_063236_add_lineup_format.ts
│  │  ├─ 20261102_161029_add_lineup_format_more.json
│  │  ├─ 20261102_161029_add_lineup_format_more.ts
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.json
│  │  ├─ 20261103_030954_add_competition_scope_participants_charts_promoted.ts
│  │  ├─ 20261103_111237_add_national_team_fields.json
│  │  ├─ 20261103_111237_add_national_team_fields.ts
│  │  ├─ 20261104_055604_add_lineup_new_player.json
│  │  ├─ 20261104_055604_add_lineup_new_player.ts
│  │  ├─ 20261105_074132_add_injury_types.json
│  │  ├─ 20261105_074132_add_injury_types.ts
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.json
│  │  ├─ 20261105_083134_add_lineup_goalkeeper.ts
│  │  ├─ 20261108_035133_add_sub_off_player.json
│  │  ├─ 20261108_035133_add_sub_off_player.ts
│  │  ├─ 20261108_092311_add_squad_players_injuries.json
│  │  ├─ 20261108_092311_add_squad_players_injuries.ts
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.json
│  │  ├─ 20261109_050305_add_display_label_and_call_ups.ts
│  │  ├─ 20261109_102024_add_result_type.json
│  │  ├─ 20261109_102024_add_result_type.ts
│  │  ├─ 20261109_200126_add_paybill.json
│  │  ├─ 20261109_200126_add_paybill.ts
│  │  ├─ 20261110_095259_add_sponsorship_deals.json
│  │  ├─ 20261110_095259_add_sponsorship_deals.ts
│  │  ├─ 20261110_110419_add_startups.json
│  │  ├─ 20261110_110419_add_startups.ts
│  │  ├─ 20261111_143802_add_performance_indexes.json
│  │  ├─ 20261111_143802_add_performance_indexes.ts
│  │  ├─ 20261112_122025_add_stadium_country.json
│  │  ├─ 20261112_122025_add_stadium_country.ts
│  │  ├─ 20261113_032637_add_match_stats.json
│  │  ├─ 20261113_032637_add_match_stats.ts
│  │  ├─ 20261113_172701_referee_country_update.json
│  │  ├─ 20261113_172701_referee_country_update.ts
│  │  ├─ 20261114_132915_add_assist_ref.json
│  │  ├─ 20261114_132915_add_assist_ref.ts
│  │  ├─ 20261114_140123_add_competition_tabs.json
│  │  ├─ 20261114_140123_add_competition_tabs.ts
│  │  ├─ 20261115_101239_add_competition_entries.json
│  │  ├─ 20261115_101239_add_competition_entries.ts
│  │  ├─ 20261119_125203_add_entry_teams_rugby.json
│  │  ├─ 20261119_125203_add_entry_teams_rugby.ts
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.json
│  │  ├─ 20261121_052030_add_parking_streaming_walkover.ts
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.json
│  │  ├─ 20261121_053858_add_rugby_points_walkover_penalty.ts
│  │  ├─ 20261121_084331_add_notification_prefs.json
│  │  ├─ 20261121_084331_add_notification_prefs.ts
│  │  ├─ 20261121_104618_add_stream_platforms.json
│  │  ├─ 20261121_104618_add_stream_platforms.ts
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.json
│  │  ├─ 20261121_142012_add_data_engine_shadow_ledger.ts
│  │  ├─ 20261122_161947_add_user_departments.json
│  │  ├─ 20261122_161947_add_user_departments.ts
│  │  ├─ 20261123_131109.json
│  │  ├─ 20261123_131109.ts
│  │  ├─ 20261123_add_mega_menu_featured.ts
│  │  ├─ 20261124_195541_restore_competition_fields.json
│  │  ├─ 20261124_195541_restore_competition_fields.ts
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.json
│  │  ├─ 20261125_083115_add_video_tagger_acl_credit_ledger.ts
│  │  ├─ 20261127_075004_startup_raises_instruments_and_links.json
│  │  ├─ 20261127_075004_startup_raises_instruments_and_links.ts
│  │  ├─ 20261128_194645_add_team_honours.json
│  │  ├─ 20261128_194645_add_team_honours.ts
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ startup-bundle.txt
├─ tests
│  ├─ e2e
│  │  ├─ admin.e2e.spec.ts
│  │  ├─ frontend.e2e.spec.ts
│  │  └─ importer.e2e.spec.ts
│  ├─ helpers
│  │  ├─ login.ts
│  │  └─ seedUser.ts
│  └─ int
│     ├─ api.int.spec.ts
│     ├─ dataEngineCompiler.int.spec.ts
│     ├─ dataEngineIngestion.int.spec.ts
│     ├─ dataEngineInvariants.int.spec.ts
│     ├─ dataEngineLedger.int.spec.ts
│     ├─ dataEngineScopeAndJoin.int.spec.ts
│     ├─ dataEngineTiers.int.spec.ts
│     ├─ dataEngineVideoSaga.int.spec.ts
│     ├─ importer.int.spec.ts
│     ├─ schemaLock.int.spec.ts
│     ├─ standingsExtras.int.spec.ts
│     └─ teamStatus.int.spec.ts
├─ tsconfig.json
├─ update-charts.ps1
├─ vitest.config.mts
└─ vitest.setup.ts

```