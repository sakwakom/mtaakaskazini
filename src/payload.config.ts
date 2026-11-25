import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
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
import { QuizPayouts } from './collections/QuizPayouts'
import { QuizThemes } from './collections/QuizThemes'
import { QuizQuestions } from './collections/QuizQuestions'
import { QuizFeedback } from './collections/QuizFeedback'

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
import { ImportAudits } from './collections/ImportAudits'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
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
    components: {
      beforeDashboard: ['./components/admin/dashboard/WidgetGrid'],
    },
  },

  collections: [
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
    Quizzes,
    QuizPlayers,
    QuizAttempts,
    QuizGroups,
    QuizChallenges,
    QuizPayouts,
    QuizThemes,
    QuizQuestions,
    QuizFeedback,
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
    ImportAudits,
  ],
  globals: [LivescoreSettings, AnalyticsSettings, TickerSettings],

  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    push: false, // <-- ADDED HERE
    // Converts every enum column to varchar before the schema is pushed/migrated.
    // This avoids PostgreSQL enum migration issues.
    beforeSchemaInit: [
      ({ schema, adapter }) => {
        for (const tableName in adapter.rawTables) {
          const table = adapter.rawTables[tableName]
          for (const fieldName in table.columns) {
            const column = table.columns[fieldName]
            if (column.type === 'enum') {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
