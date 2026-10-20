# Kaskazini hand-off summary 
**Caveats**
- My last large reply (gender, livescore calendar, CSV import, one-place match entry) was **cut off mid-file** at `import-squads/actions.ts`. Treat everything after that point as **not delivered** (§6).
- I have only seen files you pasted or code I wrote. Items marked *(as sent)* are code I gave you. I can't confirm you applied it, and almost none of it has been tested end to end.
- The recurring failure in this project is a pasted block landing next to the old one instead of replacing it. That gives duplicate fields or imports, or files in the wrong folder. When a file fails to parse, ask for it and resend it in full.

---

## 1. Project overview and tech stack

**Kaskazini** (tagline "The True North for Insights") is a Kenyan news and data platform covering sports, tech and people stories. It also has livescores, gate collection data, startup raises, quizzes, polls, jobs and events. **The site is built for data: capture every logical unique field.**

- **Stack:** Next.js 16.3.3 (App Router, Turbopack), React, TypeScript, Payload CMS 3 (local API, admin at `/admin`), PostgreSQL on Supabase (eu-west-1, session pooler 5432), Tailwind CSS v4.
- **Services:**
  - Live: Resend (email), Cloudflare Turnstile (spam), API-Football (free plan), Open Trivia DB, Anthropic (AI quizzes), QuickChart (newsletter charts), Leaflet/OSM (maps).
  - Conditional: Cloudflare R2 via `@payloadcms/storage-s3` (active only when `S3_BUCKET` is set).
  - Dormant: Africa's Talking SMS.
  - Not built: Paystack.
- **Dev environment:** Windows, PowerShell, VS Code. Project at `C:\Projects\mtaakaskazini`. Git remote `github.com/sakwakom/mtaakaskazini` (private).
- **Brand:** name and tagline live in `src/lib/site.ts`. Blue accent `#0a7cff`. Brand green `#002D04` (`bg-brand`). Fonts: Anton (headlines), Source Serif 4 (body), Space Mono (kickers). Dark mode by default, `mk_theme` in localStorage. The menu item "Story za Mtaa" (slug `story-za-mtaa`) deliberately keeps "Mtaa".
- **Env vars (`.env`, never committed):** `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (test keys), `CRON_SECRET` (rotate before launch), `FOOTBALL_API_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `SMS_ENABLED`, `NEXT_PUBLIC_SMS_ENABLED`, `AT_*`, `NEXT_PUBLIC_ADS_EMAIL`, `CONTACT_TO`, `S3_BUCKET`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.
- **Workflow after any collection change:**
  1. `npm run dev` and answer **y** to schema prompts.
  2. `npm run generate:types` in a second terminal.
  3. Ctrl+Shift+P → TypeScript: Restart TS Server.
  - Stale types cause "not assignable to CollectionSlug" errors.
  - After deleting `.next`, load one page before restarting the TS server.
- **Cron calls (PowerShell):** `$s = "CRON_SECRET"; Invoke-RestMethod -Uri "http://localhost:3000/cron/..." -Headers @{ Authorization = "Bearer $s" }`

---

## 2. Directory structure (as built; verify against disk)

```
src/
  access/roles.ts                       isStaff, isEditorOrAdmin
  payload.config.ts                     collections, globals, s3Storage (conditional), Resend adapter
  payload-types.ts                      generated
  collections/
    Users, Media, Categories, Articles, Ads, Offers, Subscribers, Comments, Newsletters,
    Sports, Competitions, Matches, FetchWindows, LiveEntries, GateReports, Visuals, PageViews, Tags,
    StartupNiches, StartupRaises, QuizOrganisations, QuizSeries, Quizzes, QuizPlayers, QuizAttempts,
    QuizGroups, QuizChallenges, QuizPayouts, QuizThemes, QuizQuestions, QuizFeedback,
    JobNiches, Jobs, Events, Polls, PollVotes, PastCategories, NotificationPrefs, ContactMessages,
    Stadiums, TicketPlatforms, JerseyBrands, Jerseys, Teams, SquadPlayers, Lineups, Referees,
    MatchEvents  (LEGACY: remove after migrate-events)
  globals/ LivescoreSettings.ts, AnalyticsSettings.ts, TickerSettings.ts
  lib/
    site.ts seo.ts ogImages.ts sections.ts sectionData.ts upload.ts money.ts season.ts csv.ts
    articles.ts auth.ts turnstile.ts analytics.ts format.ts raises.ts visualData.ts chartImage.ts
    richtext.ts embeds.ts socialEmbed.ts tableData.ts social.ts
    livescore.ts competitionData.ts standings.ts bracket.ts apiFootball.ts apiTeams.ts
    gateFields.ts gateSync.ts gateAnalysis.ts matchLists.ts refereeStats.ts importRunner.ts
    quizCore.ts quizFields.ts quizNav.ts quizAccess.ts quizRank.ts quizApi.ts quizAi.ts quizData.ts
    quizBank.ts quizTopics.ts quizBuild.ts polls.ts pollChart.ts pollServer.ts
    notify.ts contact.ts jobs.ts events.ts newsletter.ts newsletterTemplate.ts sms.ts
  components/
    Header, Footer, Wordmark, BackToTop, SectionSubNav, TickerTape, TickerBar, OfferTicker, EventBanner
    Livescore, LiveRefresh, LiveFeed, MatchCalendar, CompetitionSidebar, CompetitionView, Bracket
    BarList, GateChart, ArticleCard, HomeBlocks, VisualBlock/Chart/Map/Timeline/Embed/Thumb, PastGrid
    QuizBuilder, QuestionsEditor, ReportQuestion, QuizPlayer, QuizNav, LeaderTable, FormBits
    PollBuilder, PollCard, PollVoteForm, PollResults, ContactForm, JobCard, EventCard, AddToCalendar
    RaiseChart/Details/Explorer, Turnstile, FlashNotice, JsonLd, ShareButtons, ThemeToggle, AdSlot, ...
  app/
    sitemap.ts robots.ts
    (frontend)/
      layout.tsx page.tsx styles.css not-found.tsx error.tsx actions.ts og/route.tsx feed.xml/route.ts
      article/[slug]/page.tsx   author/[id]   category/[slug]   section/[slug]   tag/[slug]   search
      sports/  layout.tsx page.tsx [slug]/page.tsx jerseys/page.tsx referees/page.tsx teams-sync/{page,actions}
      tech/ page.tsx [slug]     our-stories/ page.tsx [slug]     features/page.tsx
      data-trove/ page.tsx from-our-past/page.tsx     data/page.tsx     startups/page.tsx
      livescores/page.tsx   gate-tracker/page.tsx   gate-report/page.tsx   gate-analysis/page.tsx
      import-fixtures/{page,actions}   import-raises/   (import-squads, import-stadiums, import hub: NOT YET)
      quiz/ page.tsx create [slug] [slug]/add series groups challenge manage profile actions-*.ts
      polls/ page.tsx create manage [slug] [slug]/chart/[q]/route.ts actions.ts
      jobs/  events/  newsletter/  contact/  account/notifications/  login signup verify-email unsubscribe
      hit/route.ts   live/[id]/route.ts
      cron/ livescore newsletters analytics-cleanup notifications
            (one-offs, delete after use: setup-sections, seed-quiz, migrate-events)
```

The `my-route` folder from the Payload template still exists. Delete it before launch.

---

## 3. Database schema and state

Payload collections on Postgres, with the schema auto-pushed in dev. Slugs that differ from class names: `quiz-orgs`, `quiz-players`, `quiz-attempts`, `quiz-groups`, `quiz-challenges`, `quiz-series`, `quiz-themes`, `quiz-questions`, `quiz-feedback`, `poll-votes`, `past-categories`, `notification-prefs`, `contact-messages`, `ticket-platforms`, `jersey-brands`, `squad-players`, `startup-raises`, `startup-niches`, `gate-reports`, `fetch-windows`, `match-events`.

**Scores domain (current focus)**

- **competitions**
  - Fields: name, sport→sports, country, `format` (league/cup/tournament/friendly), `gender` (men/women/mixed), `season` (text, e.g. 2026/27), `source` (manual/api), `apiLeagueId`, `apiSeason`, `pointsWin`, `pointsDraw`, `active`.
- **matches**
  - Sidebar: status, homeScore, awayScore, minute, lockScore, eventsSynced, hidden, apiFixtureId.
  - *Details* tab:
    - competition, group, round
    - `homeTeam`/`awayTeam`→teams (pickers)
    - `home`/`away` (hidden text copied from the teams by a hook; everything else reads these)
    - kickoff
    - `stadium`→stadiums (required unless `apiFixtureId`)
    - `venue` (hidden, the API's name)
    - note
  - *Gate and tickets* tab:
    - freeEntry
    - hidden legacy `tickets[]`
    - tiers `vvip`/`vip`/`regular`, each a group of {price, sold, attended}
    - totalTicketsSold, totalAttendance
    - saleChannel (online/gate/both), ticketPlatform, ticketUrl
    - `gateCollectionInput` (virtual text with commas), `gateCollection` (number, staff-only), gateNote
  - *Events* array:
    - type (goal, penalty, own-goal, penalty-missed, yellow, second-yellow, red)
    - `teamRef`→teams (filtered to the match's two teams)
    - `team` (hidden home/away, set by a hook)
    - `playerRef`→squad-players (filtered to the chosen team)
    - `player` text (a typed new name creates a squad player with the competition's gender)
    - minute
  - *Match officials* array: role (mc, cr, ar1, ar2, rr, fourth, var, avar), person→referees.
- **gate-reports**
  - Fields: club, `competition`→competitions (replaces the hidden legacy `level`), season, date, opponent, `amountInput` (commas) + `amount` (number), `match`→matches (set when auto-created), homeAway, kickoffTime, stadium, tiers, totals, saleChannel, ticketPlatform, ticketUrl.
  - Update access blocks editing reports that have a `match` link.
  - Public fields: club, competition, season, date, opponent, amount. Everything else is staff-only.
- **teams**: name (unique), shortName, country, logo→media, apiTeamId, owner.
- **squad-players**: name, team, shirtNumber, position GK/DEF/MID/FWD, `gender`, apiPlayerId.
- **lineups**: match, side, formation, starting[], substitutes[].
- **referees**: name (unique), county, `gender`, active.
- **stadiums**: name (unique), location, county, mapUrl, active.
- **ticket-platforms**: name (unique), website, active.
- **jersey-brands**, **jerseys**: club, kit, season, image, brand, replicaPrice/fanPrice/kidsPrice, buyUrl, active.
- **livescore-settings** global: enabled, dailyLimit (default 90), usageDate/usageCount, lastFetchAt, lastResult, `planBlockedDate`, `planBlockReason`.
- **fetch-windows**: label, repeat, days, start/end HH:mm, intervalMinutes, estimatedCalls, active.

**Other domains (unchanged unless noted)**
- **articles**: `customSlug`, `slug` (unique, readOnly), `slugHistory[]`. Old slugs 301-redirect. `category`/`extraCategories` are filtered with `quizOnly != true`.
- **categories**: parent, showInMenu, menuOrder, `kind`, `quizOnly`, `alsoRelevantTo`. Root slugs must be exactly `sports`, `tech`, `our-stories`.
- **quizzes**: category, subCategories, theme, heroImage, source (manual/api/ai-articles/ai-data/bank), timer default 40s.
- **quiz-questions** (the bank: hash unique, categories, status active/flagged/removed), **quiz-feedback**.
- **polls** (+heroImage), **poll-votes** (`voteKey` unique).
- **visuals** (+`pastCategory`), **past-categories**.
- **notification-prefs** (user unique), **contact-messages**.

---

## 4. Features: done vs pending

**Built (code delivered; most untested)**
- [x] Articles, editorial workflow, tags, authors, live blog, embeds, corrections, custom slugs with redirects
- [x] Sections with a two-layer menu: Sports, Tech, Our Stories, Data Trove (`lib/sections.ts`), Features page, From Our Past
- [x] Accounts: signup, verify, login, comments with spam controls, newsletter and unsubscribe, notification preferences with daily digest cron
- [x] Newsletter composer, archive, scheduler, QuickChart images
- [x] Analytics (first-party plus GA4/Plausible/Clarity/Meta with consent), `/stats`
- [x] Startup raises tracker and CSV import (`/import-raises`)
- [x] Quizzes: themes, categories, question bank, feedback, article-URL quizzes, add-questions, groups, challenges, prizes
- [x] Polls (choice/open, branded SVG charts, pins), jobs, events (address and Maps link), contact form
- [x] SEO: metadata, `/og`, sitemap, robots, RSS, search, 404/error pages, skip link
- [x] Back to top, clickable footer logo, hero images for quiz/poll/event, `public/og/` preview registry
- [x] R2 storage (conditional)
- [x] Livescores: competition sidebar, standings, top scorers, team and goalkeeper clean sheets, bracket tab, groups, auto-live on read
- [x] API layer with budget and plan-error guard; team and logo sync page
- [x] Gate reports redesign, `/gate-analysis` (staff), public tracker per competition, jerseys, referees page
- [x] Matches as the single entry point (tabs, events, officials, auto Gate report) *(as sent)*

**Last batch (sent before the cut-off; apply, then test)**
- [x] Gender on squad players, referees and competitions; referees page gender filter
- [x] Livescore: round and date on top, status at the bottom, gate prices hidden when finished, `MatchCalendar` highlighting match days
- [x] Matches: `homeTeam`/`awayTeam` pickers, stadium picker replacing venue, events team and player filtering, auto-created squad players
- [x] `importRunner.ts` and `import-fixtures/actions.ts`

**Pending, in order**
1. **Finish CSV import:** `import-squads/actions.ts` (cut off), `import-stadiums/actions.ts`, a shared `ImportForm` component, pages `/import-squads`, `/import-stadiums`, a hub `/import`, and an updated `/import-fixtures/page.tsx` for the new columns.
2. **Backfill one-off route** (promised, not delivered): link existing matches' `home`/`away` text to Team records, creating missing teams, and set `homeTeam`/`awayTeam`. Old matches also lack `stadium`.
3. Run `/cron/migrate-events`, verify goals on matches, then remove `MatchEvents` from the config and delete the file and route.
4. **Test pass** (nothing below is verified): signup/verify/login, comments, newsletter, livescores and the API job, fixtures import, gate tracker and analysis, quiz full flow, polls, jobs, events and calendar, notifications, contact, mobile.
5. Legal pages: privacy (phone numbers, children, polls, analytics, Meta Pixel, notifications), terms, corrections, about, advertise.
6. Accounts: password reset, delete account, double opt-in for the footer newsletter.
7. Hardening: security headers, Sentry, backups, newsletter batch sending with List-Unsubscribe.
8. Launch: domain, hosting (Vercel), Resend domain, real Turnstile keys, cron scheduler (cron-job.org), rotate `CRON_SECRET`, set `NEXT_PUBLIC_SITE_URL`.
9. **Part 2b:** site create-forms for users: matches and tournaments (squads, formations, goals). Premium tiering later.
10. **Part B:** embed blocks (poll/quiz/event) in articles, homepage poll, poll open/close emails, newsletter quiz and poll sections, investor leaderboard and raises newsletter block, PNG chart export with OG previews.
11. **Paystack** (M-Pesa and cards) for paid pins, premium listings, paywall and subscriptions.
12. API squads, lineups and H2H: **not built**. The free plan refuses most of them. Revisit on upgrade.

**API-Football free plan findings**
- `teams?league=39&season=2025` returned "Free plans do not have access to this season, try from 2022 to 2024".
- `fixtures?...&date=2024-08-17` returned "do not have access to this date, try from 2026-10-17 to 2026-10-19" (a moving window around today).
- The two messages conflict. The code therefore treats any message matching `/plan|subscription/i` as a plan block, records it for the day, and stops further calls.
- Dashboard categories: Leagues, League, Games, Game, Head-to-Head, Standings, Team, Player. Squads and lineups availability is unconfirmed.
- Fetch windows: use short windows around kickoffs at 10 to 15 minute intervals. Calls per day = runs × leagues. Keep the daily cap at 90.

---

## 5. Critical code (as sent)

### `src/lib/site.ts`
```ts
export const SITE_NAME = 'Kaskazini'
export const TAGLINE = 'The True North for Insights'
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
export const absUrl = (path: string) => (/^https?:\/\//i.test(path) ? path : `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`)
```

### `src/lib/money.ts`
```ts
export const parseMoney = (s: string): number | null => {
  const t = s.replace(/kes|ksh|\s|,/gi, '')
  return /^\d{1,12}$/.test(t) ? Number(t) : null
}
export const formatMoney = (n: number) => Math.round(n).toLocaleString('en-US')
export const kesText = (n: number) => `KES ${formatMoney(n)}`
```

### `src/lib/season.ts`
```ts
export function seasonOf(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 3 * 3_600_000)
  const y = d.getUTCFullYear()
  const start = d.getUTCMonth() + 1 >= 7 ? y : y - 1
  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`
}
```

### Article slug logic (`Articles.ts` hooks; debugged heavily)
```ts
const slugify = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 80).replace(/-$/, '')
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// beforeChange:
const title = String(data.title ?? originalDoc?.title ?? '')
const customRaw = data.customSlug !== undefined ? data.customSlug : originalDoc?.customSlug
const custom = slugify(String(customRaw ?? ''))
const base = custom || slugify(title) || 'article'
data.customSlug = custom || null
const current: string | undefined = originalDoc?.slug
let slug = base
if (current && (current === base || new RegExp(`^${escapeRe(base)}-\\d+$`).test(current))) {
  slug = current
} else {
  for (let n = 1; n < 100; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`
    const clash = await req.payload.count({
      collection: 'articles',
      where: { and: [
        { or: [{ slug: { equals: candidate } }, { 'slugHistory.slug': { equals: candidate } }] },
        ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
      ] },
      overrideAccess: true,
    })
    if (clash.totalDocs === 0) { slug = candidate; break }
  }
}
data.slug = slug
const history = (originalDoc?.slugHistory ?? []).map((h: { slug: string }) => ({ slug: h.slug }))
if (current && current !== slug && !history.some((h) => h.slug === current)) history.push({ slug: current })
data.slugHistory = history.filter((h) => h.slug !== slug).slice(-20)
```
The article page calls `permanentRedirect` when an old slug matches `slugHistory.slug`.

### `src/lib/sections.ts` (central menu config)
```ts
export type SectionKey = 'sports' | 'tech' | 'our-stories' | 'data-trove'
export type CategorySectionKey = Exclude<SectionKey, 'data-trove'>
export type SubItem = { label: string; href: string; slug?: string; quiz?: boolean; exact?: boolean }
export type Section = { key: SectionKey; title: string; base: string; root: string; aliases: string[]; extraPaths: string[]; items: SubItem[] }

export const SECTIONS: Record<SectionKey, Section> = {
  sports: { key: 'sports', title: 'Sports', base: '/sports', root: 'sports', aliases: ['Sports'], extraPaths: ['/livescores', '/gate-tracker'],
    items: [
      { label: 'All sports', href: '/sports', exact: true },
      { label: 'Football', href: '/sports/football', slug: 'football' },
      { label: 'Rugby', href: '/sports/rugby', slug: 'rugby' },
      { label: 'Basketball', href: '/sports/basketball', slug: 'basketball' },
      { label: 'The Analyst', href: '/sports/the-analyst', slug: 'the-analyst' },
      { label: 'Football Gate Collection', href: '/gate-tracker' },
      { label: 'Jerseys', href: '/sports/jerseys' },
      { label: 'Referees', href: '/sports/referees' },   // add if missing
      { label: 'Quizzes', href: '/quiz?category=sports', quiz: true },
      { label: 'The Sports Feature', href: '/sports/the-sports-feature', slug: 'the-sports-feature' },
    ] },
  tech: { key: 'tech', title: 'Tech', base: '/tech', root: 'tech', aliases: ['Computers and tech', 'Technology', 'Tech'], extraPaths: ['/startups'],
    items: [
      { label: 'Latest', href: '/tech', exact: true },
      { label: 'Startup News', href: '/tech/startup-news', slug: 'startup-news' },
      { label: 'Startup Raises', href: '/startups' },
      { label: 'Tech Policy', href: '/tech/tech-policy', slug: 'tech-policy' },
      { label: 'The Tech Story', href: '/tech/the-tech-story', slug: 'the-tech-story' },
      { label: 'Tech Analyst', href: '/tech/tech-analyst', slug: 'tech-analyst' },
      { label: 'Reviews', href: '/tech/reviews', slug: 'reviews' },
      { label: 'Tech Quiz', href: '/quiz?category=tech', quiz: true },
    ] },
  'our-stories': { key: 'our-stories', title: 'Our Stories', base: '/our-stories', root: 'our-stories', aliases: [], extraPaths: [],
    items: [
      { label: 'All stories', href: '/our-stories', exact: true },
      { label: 'Story za Mtaa', href: '/our-stories/story-za-mtaa', slug: 'story-za-mtaa' },
      { label: 'The Tech Story', href: '/tech/the-tech-story' },
      { label: 'The Sports Feature', href: '/sports/the-sports-feature' },
      { label: 'Juu ya Mawe', href: '/our-stories/juu-ya-mawe', slug: 'juu-ya-mawe' },
    ] },
  'data-trove': { key: 'data-trove', title: 'Data Trove', base: '/data-trove', root: 'data-trove', aliases: [], extraPaths: ['/data'],
    items: [
      { label: 'Latest', href: '/data-trove', exact: true },
      { label: 'Startup Raises', href: '/startups' },
      { label: 'Data Stories', href: '/data' },
      { label: 'From Our Past', href: '/data-trove/from-our-past' },
    ] },
}
export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[]
export const isSectionKey = (v: unknown): v is CategorySectionKey => typeof v === 'string' && v !== 'data-trove' && (SECTION_KEYS as string[]).includes(v)
export const sectionOf = (slugs: (string | null | undefined)[]): SectionKey | null => SECTION_KEYS.find((k) => slugs.includes(SECTIONS[k].root)) ?? null
export function sectionForPath(path: string, categoryParam?: string | null): SectionKey | null {
  for (const k of SECTION_KEYS) {
    const s = SECTIONS[k]
    if (path === s.base || path.startsWith(`${s.base}/`)) return k
    if (s.extraPaths.some((p) => path === p || path.startsWith(`${p}/`))) return k
    if (path === '/quiz' && categoryParam === k) return k
  }
  return null
}
export function itemActive(s: Section, it: SubItem, path: string, categoryParam: string | null, activeSlug?: string): boolean {
  if (it.quiz) return path === '/quiz' && categoryParam === s.key
  if (activeSlug && it.slug === activeSlug) return true
  return it.exact ? path === it.href : path === it.href || path.startsWith(`${it.href}/`)
}
export const sectionHrefFor = (rootKey: SectionKey, categorySlug: string) =>
  categorySlug === SECTIONS[rootKey].root ? SECTIONS[rootKey].base : `${SECTIONS[rootKey].base}/${categorySlug}`
```

### `src/lib/apiFootball.ts` (single gateway for API-Football)
```ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { todayNairobi } from './livescore'

export const API = 'https://v3.football.api-sports.io'
export type Budget = { used: number; limit: number; spend: () => Promise<void> }

export async function budget(): Promise<Budget> {
  const payload = await getPayloadClient()
  const s = (await payload.findGlobal({ slug: 'livescore-settings', overrideAccess: true })) as any
  const date = todayNairobi()
  const used = s.usageDate === date ? (s.usageCount ?? 0) : 0
  const b: Budget = {
    used, limit: s.dailyLimit ?? 90,
    spend: async () => {
      b.used++
      await payload.updateGlobal({ slug: 'livescore-settings', data: { usageDate: date, usageCount: b.used, lastFetchAt: new Date().toISOString() }, overrideAccess: true })
    },
  }
  return b
}
export async function planBlocked(): Promise<boolean> {
  const payload = await getPayloadClient()
  const s = (await payload.findGlobal({ slug: 'livescore-settings', overrideAccess: true })) as any
  return s.planBlockedDate === todayNairobi()
}
async function rememberPlanBlock(reason: string) {
  const payload = await getPayloadClient()
  await payload.updateGlobal({ slug: 'livescore-settings', data: { planBlockedDate: todayNairobi(), planBlockReason: reason.slice(0, 250) }, overrideAccess: true })
}
export class PlanError extends Error {}
export async function callApi(b: Budget, key: string, path: string): Promise<any[]> {
  if (b.used >= b.limit) throw new Error('daily call limit reached')
  if (await planBlocked()) throw new PlanError('the plan refused a request earlier today')
  await b.spend()
  const res = await fetch(`${API}/${path}`, { headers: { 'x-apisports-key': key }, cache: 'no-store' })
  if (!res.ok) throw new Error(`API returned ${res.status}`)
  const json = await res.json()
  const errs = json.errors
  const messages = errs ? (Array.isArray(errs) ? errs : Object.values(errs)) : []
  const plan = messages.find((m: any) => /plan|subscription/i.test(String(m)))
  if (plan) { await rememberPlanBlock(String(plan)); throw new PlanError(String(plan)) }
  if (messages.length) throw new Error(`API error: ${JSON.stringify(errs).slice(0, 200)}`)
  return json.response ?? []
}
```

### `cron/livescore/route.ts` essentials
Flow:
1. Authorise with `CRON_SECRET`.
2. Check `enabled`, then `planBlocked()`.
3. Compute the Nairobi date, time and weekday.
4. Find active `fetch-windows` covering now (shortest interval wins; `?force=1` bypasses).
5. Apply the interval gate on `lastFetchAt`.
6. Load active API competitions with `apiLeagueId`, skipping any without `apiSeason`.
7. Per competition: `callApi(... fixtures?league=&season=&date=&timezone=Africa/Nairobi)`, then `saveFixture`.
8. If budget remains, `syncGoals`.
9. Write `lastResult`.

`saveFixture`:
- Creates or updates a match.
- Respects `lockScore`.
- Writes competition, home, away, kickoff, status, minute, scores, venue and apiFixtureId.
- Never touches gate or stadium data.

`syncGoals`:
- Makes ONE batched `fixtures?ids=a-b-c` call for up to 20 finished matches with `eventsSynced != true` that aren't locked.
- Writes `events[]` onto the match, skipping matches whose events were already typed by hand.
- Sets `eventsSynced`.

```ts
const STATUS: Record<string, string> = {
  NS: 'scheduled', TBD: 'scheduled',
  '1H': 'live', '2H': 'live', ET: 'live', BT: 'live', P: 'live', LIVE: 'live', INT: 'live',
  HT: 'halftime',
  FT: 'finished', AET: 'finished', PEN: 'finished', AWD: 'finished', WO: 'finished',
  PST: 'postponed', CANC: 'postponed', ABD: 'postponed', SUSP: 'postponed',
}
const EVENT: Record<string, Record<string, string>> = {
  Goal: { 'Normal Goal': 'goal', Penalty: 'penalty', 'Own Goal': 'own-goal', 'Missed Penalty': 'penalty-missed' },
  Card: { 'Yellow Card': 'yellow', 'Red Card': 'red', 'Second Yellow card': 'second-yellow' },
}
// per event: { type, team: e.team?.id === r.teams.home.id ? 'home' : 'away', player: e.player.name, minute: e.time?.elapsed }
```

### `src/lib/gateSync.ts`
```ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { formatMoney } from './money'
import { seasonOf } from './season'
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export async function syncGateReport(payload: Payload, match: any) {
  const existing: any = (await payload.find({ collection: 'gate-reports', where: { match: { equals: match.id } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  if (match.status !== 'finished' || match.gateCollection == null) {
    if (existing) await payload.delete({ collection: 'gate-reports', id: existing.id, overrideAccess: true })
    return
  }
  const competition = idOf(match.competition)
  const comp: any = competition ? await payload.findByID({ collection: 'competitions', id: competition, depth: 0, overrideAccess: true }).catch(() => null) : null
  const data: any = {
    club: match.home, opponent: match.away, competition,
    season: comp?.season || seasonOf(match.kickoff),
    date: match.kickoff, amount: match.gateCollection, amountInput: formatMoney(match.gateCollection),
    match: match.id, homeAway: 'home',
    kickoffTime: new Date(match.kickoff).toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    stadium: idOf(match.stadium) ?? null,
    vvip: match.vvip, vip: match.vip, regular: match.regular,
    totalTicketsSold: match.totalTicketsSold ?? null, totalAttendance: match.totalAttendance ?? null,
    saleChannel: match.saleChannel ?? null, ticketPlatform: idOf(match.ticketPlatform) ?? null, ticketUrl: match.ticketUrl ?? null,
  }
  if (existing) await payload.update({ collection: 'gate-reports', id: existing.id, data, overrideAccess: true })
  else await payload.create({ collection: 'gate-reports', data, overrideAccess: true })
}
```
Rules:
- A finished match with a collection gets a linked report. Otherwise the report is removed.
- `/gate-analysis` reads finished matches with any gate data, plus reports with no match, so stadium and attendance analytics work without money figures.
- The gate is credited to the **home** team.

### `src/lib/gateFields.ts` (stadium rule)
```ts
export const stadiumField = (required: boolean): Field => ({
  name: 'stadium', type: 'relationship', relationTo: 'stadiums', index: true,
  label: required ? 'Venue (stadium)' : 'Stadium',
  admin: { description: 'Pick one, or use Create new to add a stadium.' },
  validate: required
    ? (v: unknown, { siblingData, req }: any) =>
        v || siblingData?.apiFixtureId || req?.context?.skipStadiumCheck ? true : 'Pick the stadium. It is needed to track stadium usage.'
    : undefined,
})
// tier(name,label): group { price (public), sold (staff), attended (staff) }
// totals validated >= sum of tiers
// gateDetailFields = [tier vvip, tier vip, tier regular, totalTicketsSold, totalAttendance, saleChannel, ticketPlatform, ticketUrl]
```

### `Matches.ts` hooks (the complex part)
```ts
import { APIError, type CollectionConfig } from 'payload'
import type { Payload } from 'payload'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const same = (a: any, b: any) => a != null && b != null && String(idOf(a)) === String(idOf(b))
const matchTeams = ({ data }: any) => { const ids = [idOf(data?.homeTeam), idOf(data?.awayTeam)].filter(Boolean); return { id: { in: ids.length ? ids : [0] } } }
const teamSquad = ({ siblingData }: any) => ({ team: { equals: idOf(siblingData?.teamRef) || 0 } })

async function squadPlayer(payload: Payload, team: number, name: string, gender?: string) {
  const squad = (await payload.find({ collection: 'squad-players', where: { team: { equals: team } }, limit: 1000, depth: 0, overrideAccess: true })).docs as any[]
  const found = squad.find((p) => p.name.trim().toLowerCase() === name.toLowerCase())
  if (found) return found.id as number
  const made: any = await payload.create({ collection: 'squad-players', data: { name, team, ...(gender ? { gender } : {}) } as any, overrideAccess: true })
  return made.id as number
}

hooks: {
  beforeValidate: [async ({ data, req }) => {
    if (!data) return data
    for (const [rel, text] of [['homeTeam', 'home'], ['awayTeam', 'away']] as const) {
      const id = idOf(data[rel]); if (!id) continue
      const t: any = await req.payload.findByID({ collection: 'teams', id, depth: 0, overrideAccess: true }).catch(() => null)
      if (t) data[text] = t.name
    }
    if (data.home && data.away) data.label = `${data.home} v ${data.away}`
    if (data.freeEntry) data.tickets = []
    if (data.gateCollectionInput !== undefined) {
      const typed = String(data.gateCollectionInput ?? '').trim()
      data.gateCollection = typed ? parseMoney(typed) : null
    }
    return data
  }],
  beforeChange: [async ({ data, req }) => {
    const rows: any[] = data?.events ?? []; if (!rows.length) return data
    const comp: any = idOf(data.competition) ? await req.payload.findByID({ collection: 'competitions', id: idOf(data.competition), depth: 0, overrideAccess: true }).catch(() => null) : null
    const gender = comp?.gender === 'women' ? 'female' : comp?.gender === 'men' ? 'male' : undefined
    for (const r of rows) {
      const team = idOf(r.teamRef)
      if (team) {
        if (same(team, data.homeTeam)) r.team = 'home'
        else if (same(team, data.awayTeam)) r.team = 'away'
        else throw new APIError('An event team must be one of the two teams of this match.', 400)
      }
      const typed = String(r.player ?? '').trim()
      if (!r.playerRef && typed && team) r.playerRef = await squadPlayer(req.payload, Number(team), typed, gender)
      if (r.playerRef && !typed) {
        const p: any = await req.payload.findByID({ collection: 'squad-players', id: idOf(r.playerRef), depth: 0, overrideAccess: true }).catch(() => null)
        if (p) r.player = p.name
      }
    }
    return data
  }],
  afterChange: [async ({ doc, req }) => { try { await syncGateReport(req.payload, doc) } catch (e) { req.payload.logger.error(`Gate report sync failed: ${String(e)}`) } return doc }],
}
```
Field layout is the tabs from §3.

Validation rules:
- `homeTeam` is valid if `v || siblingData?.home` (API matches carry text only).
- `awayTeam` follows the same rule and also rejects the same team as home.
- The event `teamRef` is valid if `v || siblingData?.team`.
- The event `player` is valid if it is non-empty or `siblingData?.playerRef` is set.

### `src/lib/standings.ts` (key functions)
```ts
export function eventsOf(matches: any[]): Ev[] {
  return matches.flatMap((m) => (m.events ?? []).map((e: any) => ({
    type: e.type, player: e.player ?? '', team: e.team, match: m,
    playerRef: e.playerRef && typeof e.playerRef === 'object' ? e.playerRef : null })))
}
export function topScorers(events: Ev[]): CountRow[] {           // goal + penalty only; own goals and cards excluded
  const map = new Map<string, CountRow>()
  for (const e of events) {
    if (e.type !== 'goal' && e.type !== 'penalty') continue
    const team = e.match && typeof e.match === 'object' ? ((e.team === 'home' ? e.match.home : e.match.away) ?? '') : ''
    const linked = e.playerRef && typeof e.playerRef === 'object' ? e.playerRef : null
    const name = linked ? linked.name : e.player
    const k = linked ? `ref:${linked.id}` : `txt:${key(e.player)}|${key(team)}`
    const r = map.get(k) ?? { name, team, count: 0 }; r.count++; map.set(k, r)
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}
```
- `goalkeeperCleanSheets(matches, lineups)`:
  - The goalkeeper is the starting-XI squad player with position `GK` for that match and side.
  - It counts only finished matches where the opponent scored 0.
  - Matches with no lineup are skipped, never guessed.
- `standings(matches, win, draw)`: per-group tables, sorted by points, GD, GF, then name.
- `cleanSheets(matches)`: per team, from scores.
- `competitionData.loadCompetition(id)`:
  - Loads matches at `depth: 1` and applies auto-live (scheduled and past kickoff ⇒ `live`).
  - Derives events with `eventsOf(matches)`.
  - Loads lineups at depth 2.

### `src/lib/importRunner.ts`
```ts
import { isEditorOrAdmin } from '@/access/roles'
import { getCurrentUser } from './auth'
import { parseCsv } from './csv'     // existing helper; ASSUMED signature parseCsv(text) => string[][]. Verify.

export type ImportState = { message?: string; errors?: string[] }
export type RowResult = { error: string } | { duplicate: true } | { ok: true }
export type RowCtx = { line: number; get: (name: string) => string; dryRun: boolean }
export const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')

export async function runImport<C>(form: FormData, opts: { required: string[]; prepare: () => Promise<C>; row: (c: C, r: RowCtx) => Promise<RowResult> }): Promise<ImportState> {
  if (!isEditorOrAdmin(await getCurrentUser())) return { message: 'Only editors and admins can import data.' }
  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) return { message: 'Choose a CSV file first.' }
  if (file.size > 900_000) return { message: 'File is too large. Split it into smaller files.' }
  const dryRun = form.get('dryRun') === 'on'
  const table = parseCsv(await file.text())
  if (table.length < 2) return { message: 'The file has no data rows.' }
  const header = table[0].map((h) => h.trim().toLowerCase())
  const missing = opts.required.filter((n) => !header.includes(n))
  if (missing.length) return { message: `Missing column(s): ${missing.join(', ')}. The first row must be the header.` }
  const data = table.slice(1)
  if (data.length > 2000) return { message: 'Too many rows (max 2000 per file).' }
  const ctx = await opts.prepare()
  const errors: string[] = []; let done = 0; let duplicates = 0
  for (let i = 0; i < data.length; i++) {
    const line = i + 2
    const get = (name: string) => { const c = header.indexOf(name); return c === -1 ? '' : (data[i][c] ?? '').trim() }
    try {
      const r = await opts.row(ctx, { line, get, dryRun })
      if ('error' in r) errors.push(`Row ${line}: ${r.error}`)
      else if ('duplicate' in r) duplicates++
      else done++
    } catch (e) { errors.push(`Row ${line}: could not save (${String(e).slice(0, 80)}).`) }
  }
  return { message: `${dryRun ? 'Dry run: ' : ''}${done} ${dryRun ? 'would be imported' : 'imported'}, ${duplicates} duplicate(s) skipped, ${errors.length} problem row(s).`, errors: errors.slice(0, 30) }
}
```

### `import-fixtures/actions.ts` contract
- **Required columns:** `competition, date (YYYY-MM-DD), time (HH:mm, Nairobi), home, away, stadium`.
- **Optional columns:** `round, group, free, regular|normal, vip, vvip, mc, cr, ar1, ar2, rr, fourth, var, avar`.
- **Rules:**
  - The competition and stadium must already exist, so import stadiums first.
  - API competitions are refused.
  - Missing teams and referees are auto-created, with referee gender taken from the competition.
  - A duplicate is the same competition, home, away and kickoff.
  - `kickoff` is built as `${date}T${time}:00+03:00`.
- **Create:** `homeTeam`, `awayTeam`, `stadium`, `status: 'scheduled'`, `vvip/vip/regular: { price }`, `officials[]`.

### `livescore.ts` essentials
- Exports `NAIROBI`, `todayNairobi()`, `shiftDate()`, `getMatchesForDate(date, sportSlug?)` and `matchDays(month, sportSlug?)`.
- `getMatchesForDate`:
  - Loads at depth 2.
  - Matches logos by lowercased team name from `teams`.
  - Reports `status = scheduled && kickoff <= now ? 'live' : status`.
  - Hides `gate` text when finished.
  - Builds tier text from `m.regular/vip/vvip.price`, falling back to legacy `tickets[]`.
  - Sorts live first, then by kickoff.
- `matchDays` returns a `Set` of Nairobi dates for the calendar.

### `Livescore.tsx`, `MatchCalendar.tsx`, `livescores/page.tsx`
- **Row layout:**
  1. A top line `[round · weekday day month]`.
  2. Two `TeamLine`s: a 24px logo slot, a bold truncating name and the score, separated by an 8px gap.
  3. The status line at the bottom: Full time, the minute, or the kickoff time.
  4. Gate text, for non-finished matches only.
- **`MatchCalendar`:**
  - A `<details>` month grid starting on Monday.
  - Days with matches are bold with a dot, the selected day is filled, today is outlined.
  - Query params: `date`, `month`, `sport`.
- **Page:** the competition sidebar plus either `CompetitionView` (`?c=ID&tab=`) or the day view with sport pills, Prev/Next/Today and the calendar.

---

## 6. Open bugs and immediate next steps

**Truncated delivery.** Re-send these in the new chat, in this order:
1. `src/app/(frontend)/import-squads/actions.ts`
   - Required columns: `team, name`.
   - Optional columns: `position` (GK/DEF/MID/FWD or the full word), `shirt` (1 to 99), `gender` (male or female).
   - Create missing teams, skip duplicates by team and name, support dry run.
2. `src/app/(frontend)/import-stadiums/actions.ts`
   - Required columns: `name, location, county`.
   - Optional column: `map_url`, validated with `isMapUrl`.
   - Duplicates are matched by name.
3. An `ImportForm` client component:
   - `useActionState`, a file input and a dry-run checkbox.
   - Shows the message plus the first 30 errors.
   - Offers a sample header.
4. Pages `/import-fixtures`, `/import-squads`, `/import-stadiums` and a hub `/import` (editors only).
   - Update `import-fixtures/page.tsx` and its form for the new columns.
   - Add `/import*` to the `robots.ts` disallow list and to the staff menu.
5. A **backfill one-off route:**
   - For every match with `home`/`away` text but no `homeTeam`/`awayTeam`, find or create the Team by name and set the relations.
   - Give legacy matches a stadium, or update them with `req.context.skipStadiumCheck`.
   - Until it runs, saving old matches in the admin is blocked by the required pickers.
6. Gender filtering for **players** exists only through the admin Filters menu. No public players page is built, so ask the user if they want one.

**Verify after applying**
- API updates on matches that have no `stadium`: confirm the `apiFixtureId` exemption holds on partial updates in Payload's validation.
- `req.context.skipStadiumCheck` only works if the caller sets it.
- `/cron/livescore` on the free plan: watch `lastResult` and `planBlockReason` after a windowed run, and keep total window calls at or under the daily cap.
- `MatchEvents` is still registered. After `/cron/migrate-events` is verified:
  1. Remove it from the config.
  2. Delete the collection file and the migrate route.
  3. Accept the schema prompt.
- The Sports menu needs a Referees item, and `/sports/referees` needs adding to `sitemap.ts` `STATIC`.

**Unresolved: admin login.**
- After one of the earlier schema pushes, admin login stopped working.
- The Supabase log export showed Postgres error `42703 column "password" of relation "users" does not exist` (2026-10-17 08:02), plus repeated `ALTER TABLE "users" ALTER COLUMN "login_attempts" SET DEFAULT 0`.
- The user said "ignore the logs" and never confirmed whether it still fails.
- Ask first. If it still fails:
  - Check that the `users` table has `hash`, `salt`, `login_attempts` and `lock_until` columns matching the current Users collection (`auth: true`).
  - Check that no collection edit removed or renamed auth fields.

**Housekeeping**
- Delete the one-off routes (`setup-sections`, `seed-quiz`, `migrate-events`) after use.
- Delete the `my-route` folder.
- Rotate `CRON_SECRET`.
- Switch to real Turnstile keys and verify the Resend domain.
- Commit regularly: `git add . ; git commit -m "..." ; git push`.

**First actions in the new chat**
1. Ask whether admin login works.
2. Re-send the three import files, the `ImportForm` component and the backfill route.
3. Run the schema prompt and `generate:types`.
4. Start the test pass.