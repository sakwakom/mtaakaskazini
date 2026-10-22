# Payload Blank Template

This template comes configured with the bare minimum to get started on anything you need.

## Quick start

This template can be deployed directly from our Cloud hosting and it will setup MongoDB and cloud S3 object storage for media.

## Quick Start - local setup

To spin up this template locally, follow these steps:

### Clone

After you click the `Deploy` button above, you'll want to have standalone copy of this repo on your machine. If you've already cloned this repo, skip to [Development](#development).

### Development

1. First [clone the repo](#clone) if you have not done so already
2. `cd my-project && cp .env.example .env` to copy the example environment variables. You'll need to add the `MONGODB_URL` from your Cloud project to your `.env` if you want to use S3 storage and the MongoDB database that was created for you.

3. `pnpm install && pnpm dev` to install dependencies and start the dev server
4. open `http://localhost:3000` to open the app in your browser

That's it! Changes made in `./src` will be reflected in your app. Follow the on-screen instructions to login and create your first admin user. Then check out [Production](#production) once you're ready to build and serve your app, and [Deployment](#deployment) when you're ready to go live.

#### Docker (Optional)

If you prefer to use Docker for local development instead of a local MongoDB instance, the provided docker-compose.yml file can be used.

To do so, follow these steps:

- Modify the `MONGODB_URL` in your `.env` file to `mongodb://127.0.0.1/<dbname>`
- Modify the `docker-compose.yml` file's `MONGODB_URL` to match the above `<dbname>`
- Run `docker-compose up` to start the database, optionally pass `-d` to run in the background.

## How it works

The Payload config is tailored specifically to the needs of most websites. It is pre-configured in the following ways:

### Collections

See the [Collections](https://payloadcms.com/docs/configuration/collections) docs for details on how to extend this functionality.

- #### Users (Authentication)

  Users are auth-enabled collections that have access to the admin panel.

  For additional help, see the official [Auth Example](https://github.com/payloadcms/payload/tree/3.x/examples/auth) or the [Authentication](https://payloadcms.com/docs/authentication/overview#authentication-overview) docs.

- #### Media

  This is the uploads enabled collection. It features pre-configured sizes, focal point and manual resizing to help you manage your pictures.

### Docker

Alternatively, you can use [Docker](https://www.docker.com) to spin up this template locally. To do so, follow these steps:

1. Follow [steps 1 and 2 from above](#development), the docker-compose file will automatically use the `.env` file in your project root
1. Next run `docker-compose up`
1. Follow [steps 4 and 5 from above](#development) to login and create your first admin user

That's it! The Docker instance will help you get up and running quickly while also standardizing the development environment across your teams.

## Questions

If you have any issues or questions, reach out to us on [Discord](https://discord.com/invite/payload) or start a [GitHub discussion](https://github.com/payloadcms/payload/discussions).

```
mtaakaskazini
├─ .fallow
│  ├─ cache.bin
│  ├─ churn.bin
│  └─ graph-cache.bin
├─ .npmrc
├─ .prettierrc.json
├─ .yarnrc
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ postcss.config.mjs
├─ README.md
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ actions.ts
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
│  │  │  │  ├─ migrate-events
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ notifications
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ seed-quiz
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ setup-sections
│  │  │  │     └─ route.ts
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
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  └─ actions.ts
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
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
│  │  │  │  └─ page.tsx
│  │  │  ├─ login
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
│  │  │  ├─ quiz
│  │  │  │  ├─ action-edit.ts
│  │  │  │  ├─ action-feedback.ts
│  │  │  │  ├─ actions-create.ts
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
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  └─ page.tsx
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
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ Articles.ts
│  │  ├─ Categories.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEvents.ts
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
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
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
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ competitionData.ts
│  │  ├─ contact.ts
│  │  ├─ csv.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateSync.ts
│  │  ├─ jobs.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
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
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ standings.ts
│  │  ├─ tableData.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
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
│     └─ api.int.spec.ts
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
├─ docker-compose.yml
├─ Dockerfile
├─ eslint.config.mjs
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ playwright.config.ts
├─ postcss.config.mjs
├─ README.md
├─ src
│  ├─ access
│  │  └─ roles.ts
│  ├─ app
│  │  ├─ (frontend)
│  │  │  ├─ actions.ts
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
│  │  │  │  ├─ migrate-events
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ notifications
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ seed-quiz
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ setup-sections
│  │  │  │     └─ route.ts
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
│  │  │  ├─ hit
│  │  │  │  └─ route.ts
│  │  │  ├─ import-fixtures
│  │  │  │  └─ actions.ts
│  │  │  ├─ import-raises
│  │  │  │  ├─ actions.ts
│  │  │  │  └─ page.tsx
│  │  │  ├─ jobs
│  │  │  │  ├─ actions.ts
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
│  │  │  │  └─ page.tsx
│  │  │  ├─ login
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
│  │  │  ├─ quiz
│  │  │  │  ├─ action-edit.ts
│  │  │  │  ├─ action-feedback.ts
│  │  │  │  ├─ actions-create.ts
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
│  │  │  │  ├─ jerseys
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ layout.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ referees
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ teams-sync
│  │  │  │  │  ├─ actions.ts
│  │  │  │  │  └─ page.tsx
│  │  │  │  └─ [slug]
│  │  │  │     └─ page.tsx
│  │  │  ├─ startups
│  │  │  │  └─ page.tsx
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
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
│  │  ├─ Articles.ts
│  │  ├─ Categories.ts
│  │  ├─ Comments.ts
│  │  ├─ Competitions.ts
│  │  ├─ ContactMessages.ts
│  │  ├─ Events.ts
│  │  ├─ FetchWindows.ts
│  │  ├─ GateReports.ts
│  │  ├─ JerseyBrands.ts
│  │  ├─ Jerseys.ts
│  │  ├─ JobNiches.ts
│  │  ├─ Jobs.ts
│  │  ├─ Lineups.ts
│  │  ├─ LiveEntries.ts
│  │  ├─ Matches.ts
│  │  ├─ MatchEvents.ts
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
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Subscribers.ts
│  │  ├─ Tags.ts
│  │  ├─ Teams.ts
│  │  ├─ TickerSettings.ts
│  │  ├─ TicketPlatforms.ts
│  │  ├─ Users.ts
│  │  └─ Visuals.ts
│  ├─ components
│  │  ├─ AddToCalendar.tsx
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
│  │  ├─ AuthForms.tsx
│  │  ├─ AuthorBox.tsx
│  │  ├─ BackToTop.tsx
│  │  ├─ BarList.tsx
│  │  ├─ Bracket.tsx
│  │  ├─ CommentForm.tsx
│  │  ├─ CommentSection.tsx
│  │  ├─ CompetitionSidebar.tsx
│  │  ├─ CompetitionView.tsx
│  │  ├─ ContactForm.tsx
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
│  │  ├─ EmbedFrame.tsx
│  │  ├─ EventBanner.tsx
│  │  ├─ EventCard.tsx
│  │  ├─ FlashNotice.tsx
│  │  ├─ Footer.tsx
│  │  ├─ FormBits.tsx
│  │  ├─ GateChart.tsx
│  │  ├─ Header.tsx
│  │  ├─ HomeBlocks.tsx
│  │  ├─ ImportFixturesForm.tsx
│  │  ├─ ImportRaisesForm.tsx
│  │  ├─ JobCard.tsx
│  │  ├─ JsonLd.tsx
│  │  ├─ LeaderTable.tsx
│  │  ├─ LiveFeed.tsx
│  │  ├─ LiveRefresh.tsx
│  │  ├─ Livescore.tsx
│  │  ├─ LogoutButton.tsx
│  │  ├─ NewsletterForm.tsx
│  │  ├─ OfferTicker.tsx
│  │  ├─ page.tsx
│  │  ├─ PageTracker.tsx
│  │  ├─ PastGrid.tsx
│  │  ├─ PollBuilder.tsx
│  │  ├─ PollCard.tsx
│  │  ├─ PollResults.tsx
│  │  ├─ PollVoteForm.tsx
│  │  ├─ QuestionsEditor.tsx
│  │  ├─ QuizBuilder.tsx
│  │  ├─ QuizNav.tsx
│  │  ├─ QuizPlayer.tsx
│  │  ├─ RaiseChart.tsx
│  │  ├─ RaiseDetails.tsx
│  │  ├─ RaiseExplorer.tsx
│  │  ├─ ReportQuestion.tsx
│  │  ├─ RichBody.tsx
│  │  ├─ SectionFeed.tsx
│  │  ├─ SectionSubNav.tsx
│  │  ├─ ShareButtons.tsx
│  │  ├─ SocialLinks.tsx
│  │  ├─ ThemeToggle.tsx
│  │  ├─ ThirdPartyAnalytics.tsx
│  │  ├─ TickerBar.tsx
│  │  ├─ TickerTape.tsx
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
│  │  ├─ analytics.ts
│  │  ├─ apiFootball.ts
│  │  ├─ apiTeams.ts
│  │  ├─ articles.ts
│  │  ├─ auth.ts
│  │  ├─ bracket.ts
│  │  ├─ chartImage.ts
│  │  ├─ competitionData.ts
│  │  ├─ contact.ts
│  │  ├─ csv.ts
│  │  ├─ defaultSelectValues.ts
│  │  ├─ embeds.ts
│  │  ├─ events.ts
│  │  ├─ format.ts
│  │  ├─ gateAnalysis.ts
│  │  ├─ gateFields.ts
│  │  ├─ gateSync.ts
│  │  ├─ jobs.ts
│  │  ├─ livescore.ts
│  │  ├─ matchLists.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
│  │  ├─ pollChart.ts
│  │  ├─ polls.ts
│  │  ├─ pollServer.ts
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
│  │  ├─ refereeStats.ts
│  │  ├─ richtext.ts
│  │  ├─ season.ts
│  │  ├─ sectionData.ts
│  │  ├─ sections.ts
│  │  ├─ seo.ts
│  │  ├─ site.ts
│  │  ├─ sms.ts
│  │  ├─ social.ts
│  │  ├─ socialEmbed.ts
│  │  ├─ standings.ts
│  │  ├─ tableData.ts
│  │  ├─ turnstile.ts
│  │  ├─ upload.ts
│  │  └─ visualData.ts
│  ├─ migrations
│  │  ├─ 20261019_171125.json
│  │  ├─ 20261019_171125.ts
│  │  ├─ 20261020_141142_add_gender.json
│  │  ├─ 20261020_141142_add_gender.ts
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
│     └─ api.int.spec.ts
├─ tsconfig.json
├─ vitest.config.mts
└─ vitest.setup.ts

```