import crypto from 'node:crypto'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig, type CollectionConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { getSiteUrl } from './lib/site'
import { Media } from './collections/Media'
import { Categories } from './collections/Categories'
import { Articles } from './collections/Articles'

import { Ads } from './collections/Ads'
import { Offers } from './collections/Offers'
import { Newsletters } from './collections/Newsletters'
import { resendAdapter } from '@payloadcms/email-resend'
import { Subscribers } from './collections/Subscribers'
import { Comments } from './collections/Comments'

import { Sports } from './collections/Sports'
import { Competitions } from './collections/Competitions'
import { Matches } from './collections/Matches'
import { FetchWindows } from './collections/FetchWindows'
import { LiveEntries } from './collections/LiveEntries'
import { LivescoreSettings } from './globals/LivescoreSettings'
import { Stadiums } from './collections/Stadiums'
import { TicketPlatforms } from './collections/TicketPlatforms'
import { StreamPlatforms } from './collections/StreamPlatforms'
import { JerseyBrands } from './collections/JerseyBrands'
import { Jerseys } from './collections/Jerseys'

import { GateReports } from './collections/GateReports'
import { Visuals } from './collections/Visuals'

import { PageViews } from './collections/PageViews'
import { AnalyticsSettings } from './globals/AnalyticsSettings'

import { Tags } from './collections/Tags'
import { TickerSettings } from './globals/TickerSettings'

import { StartupNiches } from './collections/StartupNiches'
import { StartupRaises } from './collections/StartupRaises'

import { QuizOrganisations } from './collections/QuizOrganisations'
import { QuizSeries } from './collections/QuizSeries'
import { Quizzes } from './collections/Quizzes'
import { QuizPlayers } from './collections/QuizPlayers'
import { QuizAttempts } from './collections/QuizAttempts'
import { QuizGroups } from './collections/QuizGroups'
import { QuizChallenges } from './collections/QuizChallenges'
import { QuizTournaments } from './collections/QuizTournaments'
import { QuizPayouts } from './collections/QuizPayouts'
import { QuizThemes } from './collections/QuizThemes'
import { QuizQuestions } from './collections/QuizQuestions'
import { QuizFeedback } from './collections/QuizFeedback'
import { QuizPointsLedger } from './collections/QuizPointsLedger'
import { QuizQuests } from './collections/QuizQuests'
import { QuizTriviaNights } from './collections/QuizTriviaNights'

import { JobNiches } from './collections/JobNiches'
import { Jobs } from './collections/Jobs'
import { Events } from './collections/Events'

import { Polls } from './collections/Polls'
import { PollVotes } from './collections/PollVotes'
import { PastCategories } from './collections/PastCategories'
import { NotificationPrefs } from './collections/NotificationPrefs'
import { ContactMessages } from './collections/ContactMessages'

import { Teams } from './collections/Teams'
import { SquadPlayers } from './collections/SquadPlayers'
import { Lineups } from './collections/Lineups'
import { Referees } from './collections/Referees'
import { Coaches } from './collections/Coaches'
import { CoachStints } from './collections/CoachStints'
import { TicketClicks } from './collections/TicketClicks'
import { Startups } from './collections/Startups'
import { SponsorshipDeals } from './collections/SponsorshipDeals'
import { CallUps } from './collections/CallUps'
import { InjuryTypes } from './collections/InjuryTypes'
import { AgentCompetitions } from './collections/AgentCompetitions'
import { AgentInvites } from './collections/AgentInvites'
import { AgentMatches } from './collections/AgentMatches'
import { MatchEventLedger } from './collections/MatchEventLedger'
import { CreditSeatLedger } from './collections/CreditSeatLedger'
import { OutboxEvents } from './collections/OutboxEvents'
import { ImportAudits } from './collections/ImportAudits'
import { Organizations } from './collections/Organizations'
import { ClubObligations } from './collections/ClubObligations'
import { MatrixSavedViews } from './collections/MatrixSavedViews'
import { AuditLogs } from './collections/AuditLogs'
import { ErrorLogs } from './collections/ErrorLogs'
import { SiteControls } from './globals/SiteControls'
import { ObservabilitySettings } from './globals/ObservabilitySettings'
import { ScoutingTierPermissions } from './globals/ScoutingTierPermissions'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const COLLECTION_GROUPS: Record<string, string> = {
  // ── Content (editorial) ──
  articles: 'Content',
  categories: 'Content',
  tags: 'Content',
  media: 'Content',
  visuals: 'Content',
  comments: 'Content',

  // ── Sports (match data) ──
  sports: 'Sports',
  competitions: 'Sports',
  matches: 'Sports',
  organizations: 'Sports',
  teams: 'Sports',
  'squad-players': 'Sports',
  lineups: 'Sports',
  referees: 'Sports',
  coaches: 'Sports',
  'coach-stints': 'Sports',
  stadiums: 'Sports',
  'call-ups': 'Sports',
  'injury-types': 'Sports',
  'fetch-windows': 'Sports',
  'live-entries': 'Sports',

  // ── Engagement ──
  polls: 'Engagement',
  'poll-votes': 'Engagement',
  'past-categories': 'Engagement',

  // ── Careers ──
  jobs: 'Careers',
  'job-niches': 'Careers',
  events: 'Careers',

  // ── Quiz ──
  quizzes: 'Quiz',
  'quiz-questions': 'Quiz',
  'quiz-players': 'Quiz',
  'quiz-attempts': 'Quiz',
  'quiz-groups': 'Quiz',
  'quiz-challenges': 'Quiz',
  'quiz-feedback': 'Quiz',
  'quiz-payouts': 'Quiz',
  'quiz-series': 'Quiz',
  'quiz-themes': 'Quiz',
  'quiz-orgs': 'Quiz',
  'quiz-tournaments': 'Quiz',
  'quiz-points-ledger': 'Quiz',
  'quiz-quests': 'Quiz',
  'quiz-trivia-nights': 'Quiz',

  // ── Business ──
  startups: 'Business',
  'startup-niches': 'Business',
  'startup-raises': 'Business',
  'sponsorship-deals': 'Business',
  'club-obligations': 'Business',
  'gate-reports': 'Business',

  // ── Ticketing & Merch ──
  'ticket-platforms': 'Ticketing & Merch',
  'stream-platforms': 'Ticketing & Merch',
  'ticket-clicks': 'Ticketing & Merch',
  offers: 'Ticketing & Merch',
  ads: 'Ticketing & Merch',
  jerseys: 'Ticketing & Merch',
  'jersey-brands': 'Ticketing & Merch',

  // ── Data Engine ──
  'agent-competitions': 'Data Engine',
  'agent-invites': 'Data Engine',
  'agent-matches': 'Data Engine',
  'match-event-ledger': 'Data Engine',
  'import-audits': 'Data Engine',
  'credit-seat-ledger': 'Data Engine',
  'outbox-events': 'Data Engine',

  // ── Audience ──
  subscribers: 'Audience',
  newsletters: 'Audience',
  'notification-prefs': 'Audience',
  'contact-messages': 'Audience',

  // ── System & Logs ──
  users: 'System',
  'page-views': 'System',
  'matrix-saved-views': 'System',
  'audit-logs': 'System & Logs',
  'error-logs': 'System & Logs',
}

const withGroup = (collections: CollectionConfig[]): CollectionConfig[] =>
  collections.map((c) => {
    const group = c.admin?.group ?? COLLECTION_GROUPS[c.slug]
    if (!group) return c
    return { ...c, admin: { ...(c.admin ?? {}), group } }
  })

export default buildConfig({
  // 1. Change the Admin Route
  routes: {
    admin: '/Kaskazini',
  },
  // Disable unused GraphQL endpoint & playground so scanners cannot introspect schema
  graphQL: {
    disable: true,
    disablePlaygroundInProduction: true,
  },
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        defaultFromAddress: process.env.EMAIL_FROM || 'onboarding@resend.dev',
        defaultFromName: 'Kaskazini Intel',
        apiKey: process.env.RESEND_API_KEY,
      })
    : undefined,
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    // 2. Add Live Preview
    livePreview: {
      url: ({ data, collectionConfig }) => {
        const baseUrl = getSiteUrl()

        if (collectionConfig?.slug === 'articles') {
          return `${baseUrl}/article/${data?.slug || ''}`
        }

        return baseUrl
      },
      collections: ['articles'], // Expand this array as needed
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 375, height: 667 },
        { label: 'Tablet', name: 'tablet', width: 768, height: 1024 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
    components: {
      // 3. Add the new QuickActions widget alongside your existing WidgetGrid
      beforeDashboard: [
        './components/admin/dashboard/WidgetGrid',
        './components/admin/dashboard/QuickActions',
      ],
    },
  },

  collections: withGroup([
    Users,
    Media,
    Categories,
    Articles,
    Ads,
    Stadiums,
    TicketPlatforms,
    StreamPlatforms,
    JerseyBrands,
    Jerseys,
    Offers,
    Subscribers,
    Comments,
    Newsletters,
    Sports,
    Competitions,
    Matches,
    FetchWindows,
    LiveEntries,
    GateReports,
    Visuals,
    PageViews,
    Tags,
    StartupNiches,
    StartupRaises,
    QuizOrganisations,
    QuizSeries,
    QuizTournaments,
    Quizzes,
    QuizPlayers,
    QuizAttempts,
    QuizGroups,
    QuizChallenges,
    QuizPayouts,
    QuizThemes,
    QuizQuestions,
    QuizFeedback,
    QuizPointsLedger,
    QuizQuests,
    QuizTriviaNights,
    JobNiches,
    Jobs,
    Events,
    Polls,
    PollVotes,
    PastCategories,
    NotificationPrefs,
    ContactMessages,
    Teams,
    SquadPlayers,
    Lineups,
    Referees,
    Coaches,
    CoachStints,
    TicketClicks,
    Startups,
    SponsorshipDeals,
    CallUps,
    InjuryTypes,
    AgentCompetitions,
    AgentInvites,
    AgentMatches,
    MatchEventLedger,
    CreditSeatLedger,
    OutboxEvents,
    ImportAudits,
    Organizations,
    ClubObligations,
    MatrixSavedViews,
    AuditLogs,
    ErrorLogs,
  ]),

  globals: [
    LivescoreSettings,
    AnalyticsSettings,
    TickerSettings,
    SiteControls,
    ObservabilitySettings,
    ScoutingTierPermissions,
  ],

  editor: lexicalEditor(),
  secret: (() => {
    const envSecret = (process.env.PAYLOAD_SECRET || '').trim()
    const isBuild = process.env.NEXT_PHASE === 'phase-production-build'
    if (process.env.NODE_ENV === 'production' && !isBuild) {
      if (envSecret.length < 32) {
        throw new Error('PAYLOAD_SECRET must be set and at least 32 characters in production.')
      }
      return envSecret
    }
    if (envSecret.length >= 32) return envSecret
    if (envSecret.length > 0) {
      console.warn('[payload.config] PAYLOAD_SECRET is shorter than 32 chars in non-production.')
      return envSecret
    }
    const g = globalThis as { __kaskaziniDevSecret?: string }
    if (!g.__kaskaziniDevSecret) {
      g.__kaskaziniDevSecret = crypto.randomBytes(32).toString('hex')
    }
    return g.__kaskaziniDevSecret
  })(),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    push: false,
    beforeSchemaInit: [
      ({ schema, adapter }) => {
        for (const tableName in adapter.rawTables) {
          const table = adapter.rawTables[tableName]
          for (const fieldName in table.columns) {
            const column = table.columns[fieldName]
            if (column.type === 'enum') {
              ;(column as any).type = 'varchar'
            }
          }
        }
        return schema
      },
    ],
  }),
  sharp,
  plugins: [],
})
