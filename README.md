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
│  │  ├─ 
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
├─ export.txt
├─ export_supabase.py
├─ insights.patch
├─ migrate.log
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ patch.ps1
├─ playwright.config.ts
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ README.md
├─ scripts
│  ├─ add-caf-a.mjs
│  ├─ backfill-stadium-ownership.mjs
│  ├─ bulk-import-stadiums.mjs
│  ├─ check-db.mjs
│  ├─ clear-constituencies.mjs
│  ├─ export-stadiums.mjs
│  ├─ fix-all-locked-docs.mjs
│  ├─ fix-all-stadiums-columns.mjs
│  ├─ fix-failed-stadiums.mjs
│  ├─ fix-final-5.mjs
│  ├─ fix-labels-sql.mjs
│  ├─ fix-labels.mjs
│  ├─ fix-locked-docs.mjs
│  ├─ fix-stadiums-nulls.mjs
│  ├─ fix-stadiums-rels.mjs
│  ├─ import-coaches.mjs
│  ├─ import-rugby-teams.mjs
│  ├─ import-teams.mjs
│  └─ list-stadiums.mjs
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
│  │  │  │  ├─ backfill-player-labels
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ backfill-teams
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ lineup-debug
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ lineup-split-gk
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
│  │  │  │  ├─ seed-injury-types
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ seed-quiz
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ set-team-sports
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
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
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
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ positions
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
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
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
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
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
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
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
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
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
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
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
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ supabase_csv_exports
│  ├─ ads.csv
│  ├─ analytics_settings.csv
│  ├─ articles.csv
│  ├─ articles_corrections.csv
│  ├─ articles_rels.csv
│  ├─ articles_slug_history.csv
│  ├─ articles_sources.csv
│  ├─ categories.csv
│  ├─ categories_rels.csv
│  ├─ comments.csv
│  ├─ competitions.csv
│  ├─ contact_messages.csv
│  ├─ events.csv
│  ├─ fetch_windows.csv
│  ├─ fetch_windows_days.csv
│  ├─ gate_reports.csv
│  ├─ jerseys.csv
│  ├─ jersey_brands.csv
│  ├─ jobs.csv
│  ├─ jobs_requirements.csv
│  ├─ jobs_responsibilities.csv
│  ├─ job_niches.csv
│  ├─ lineups.csv
│  ├─ lineups_starting.csv
│  ├─ lineups_substitutes.csv
│  ├─ livescore_settings.csv
│  ├─ live_entries.csv
│  ├─ matches.csv
│  ├─ matches_events.csv
│  ├─ matches_officials.csv
│  ├─ matches_tickets.csv
│  ├─ match_events.csv
│  ├─ newsletters.csv
│  ├─ newsletters_bottom_banners.csv
│  ├─ newsletters_events.csv
│  ├─ newsletters_jobs.csv
│  ├─ newsletters_rels.csv
│  ├─ notification_prefs.csv
│  ├─ offers.csv
│  ├─ page_views.csv
│  ├─ past_categories.csv
│  ├─ payload_locked_documents.csv
│  ├─ payload_locked_documents_rels.csv
│  ├─ payload_migrations.csv
│  ├─ payload_preferences.csv
│  ├─ payload_preferences_rels.csv
│  ├─ polls.csv
│  ├─ polls_questions.csv
│  ├─ polls_questions_options.csv
│  ├─ poll_votes.csv
│  ├─ quizzes.csv
│  ├─ quizzes_prizes.csv
│  ├─ quizzes_questions.csv
│  ├─ quizzes_questions_options.csv
│  ├─ quizzes_rels.csv
│  ├─ quiz_attempts.csv
│  ├─ quiz_attempts_answers.csv
│  ├─ quiz_challenges.csv
│  ├─ quiz_challenges_rels.csv
│  ├─ quiz_feedback.csv
│  ├─ quiz_groups.csv
│  ├─ quiz_groups_rels.csv
│  ├─ quiz_orgs.csv
│  ├─ quiz_orgs_rels.csv
│  ├─ quiz_payouts.csv
│  ├─ quiz_players.csv
│  ├─ quiz_questions.csv
│  ├─ quiz_questions_options.csv
│  ├─ quiz_questions_rels.csv
│  ├─ quiz_series.csv
│  ├─ quiz_series_prizes.csv
│  ├─ quiz_themes.csv
│  ├─ referees.csv
│  ├─ sports.csv
│  ├─ squad_players.csv
│  ├─ stadiums.csv
│  ├─ startup_niches.csv
│  ├─ startup_raises.csv
│  ├─ startup_raises_investors.csv
│  ├─ subscribers.csv
│  ├─ tags.csv
│  ├─ teams.csv
│  ├─ ticker_settings.csv
│  ├─ ticker_settings_items.csv
│  ├─ ticket_platforms.csv
│  ├─ users.csv
│  ├─ visuals.csv
│  ├─ visuals_points.csv
│  └─ visuals_timeline.csv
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
├─ export.txt
├─ export_supabase.py
├─ insights.patch
├─ migrate.log
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ patch.ps1
├─ playwright.config.ts
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ README.md
├─ scripts
│  ├─ add-caf-a.mjs
│  ├─ backfill-stadium-ownership.mjs
│  ├─ bulk-import-stadiums.mjs
│  ├─ check-db.mjs
│  ├─ clear-constituencies.mjs
│  ├─ export-stadiums.mjs
│  ├─ fix-all-locked-docs.mjs
│  ├─ fix-all-stadiums-columns.mjs
│  ├─ fix-failed-stadiums.mjs
│  ├─ fix-final-5.mjs
│  ├─ fix-labels-sql.mjs
│  ├─ fix-labels.mjs
│  ├─ fix-locked-docs.mjs
│  ├─ fix-stadiums-nulls.mjs
│  ├─ fix-stadiums-rels.mjs
│  ├─ import-coaches.mjs
│  ├─ import-rugby-teams.mjs
│  ├─ import-teams.mjs
│  └─ list-stadiums.mjs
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
│  │  │  │  ├─ backfill-player-labels
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ backfill-teams
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ lineup-debug
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ lineup-split-gk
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
│  │  │  │  ├─ seed-injury-types
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ seed-quiz
│  │  │  │  │  └─ route.ts
│  │  │  │  ├─ set-team-sports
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
│  │  │  ├─ login
│  │  │  │  └─ page.tsx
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
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ positions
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
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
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
│  │  ├─ SponsorshipDeals.ts
│  │  ├─ Sports.ts
│  │  ├─ SquadPlayers.ts
│  │  ├─ Stadiums.ts
│  │  ├─ StartupNiches.ts
│  │  ├─ StartupRaises.ts
│  │  ├─ Startups.ts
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
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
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
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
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
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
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
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ supabase_csv_exports
│  ├─ ads.csv
│  ├─ analytics_settings.csv
│  ├─ articles.csv
│  ├─ articles_corrections.csv
│  ├─ articles_rels.csv
│  ├─ articles_slug_history.csv
│  ├─ articles_sources.csv
│  ├─ categories.csv
│  ├─ categories_rels.csv
│  ├─ comments.csv
│  ├─ competitions.csv
│  ├─ contact_messages.csv
│  ├─ events.csv
│  ├─ fetch_windows.csv
│  ├─ fetch_windows_days.csv
│  ├─ gate_reports.csv
│  ├─ jerseys.csv
│  ├─ jersey_brands.csv
│  ├─ jobs.csv
│  ├─ jobs_requirements.csv
│  ├─ jobs_responsibilities.csv
│  ├─ job_niches.csv
│  ├─ lineups.csv
│  ├─ lineups_starting.csv
│  ├─ lineups_substitutes.csv
│  ├─ livescore_settings.csv
│  ├─ live_entries.csv
│  ├─ matches.csv
│  ├─ matches_events.csv
│  ├─ matches_officials.csv
│  ├─ matches_tickets.csv
│  ├─ match_events.csv
│  ├─ newsletters.csv
│  ├─ newsletters_bottom_banners.csv
│  ├─ newsletters_events.csv
│  ├─ newsletters_jobs.csv
│  ├─ newsletters_rels.csv
│  ├─ notification_prefs.csv
│  ├─ offers.csv
│  ├─ page_views.csv
│  ├─ past_categories.csv
│  ├─ payload_locked_documents.csv
│  ├─ payload_locked_documents_rels.csv
│  ├─ payload_migrations.csv
│  ├─ payload_preferences.csv
│  ├─ payload_preferences_rels.csv
│  ├─ polls.csv
│  ├─ polls_questions.csv
│  ├─ polls_questions_options.csv
│  ├─ poll_votes.csv
│  ├─ quizzes.csv
│  ├─ quizzes_prizes.csv
│  ├─ quizzes_questions.csv
│  ├─ quizzes_questions_options.csv
│  ├─ quizzes_rels.csv
│  ├─ quiz_attempts.csv
│  ├─ quiz_attempts_answers.csv
│  ├─ quiz_challenges.csv
│  ├─ quiz_challenges_rels.csv
│  ├─ quiz_feedback.csv
│  ├─ quiz_groups.csv
│  ├─ quiz_groups_rels.csv
│  ├─ quiz_orgs.csv
│  ├─ quiz_orgs_rels.csv
│  ├─ quiz_payouts.csv
│  ├─ quiz_players.csv
│  ├─ quiz_questions.csv
│  ├─ quiz_questions_options.csv
│  ├─ quiz_questions_rels.csv
│  ├─ quiz_series.csv
│  ├─ quiz_series_prizes.csv
│  ├─ quiz_themes.csv
│  ├─ referees.csv
│  ├─ sports.csv
│  ├─ squad_players.csv
│  ├─ stadiums.csv
│  ├─ startup_niches.csv
│  ├─ startup_raises.csv
│  ├─ startup_raises_investors.csv
│  ├─ subscribers.csv
│  ├─ tags.csv
│  ├─ teams.csv
│  ├─ ticker_settings.csv
│  ├─ ticker_settings_items.csv
│  ├─ ticket_platforms.csv
│  ├─ users.csv
│  ├─ visuals.csv
│  ├─ visuals_points.csv
│  └─ visuals_timeline.csv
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
├─ export.txt
├─ export_supabase.py
├─ insights.patch
├─ migrate.log
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ patch.ps1
├─ playwright.config.ts
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ README.md
├─ scripts
│  ├─ add-caf-a.mjs
│  ├─ backfill-stadium-ownership.mjs
│  ├─ bulk-import-stadiums.mjs
│  ├─ check-db.mjs
│  ├─ clear-constituencies.mjs
│  ├─ export-stadiums.mjs
│  ├─ fix-all-locked-docs.mjs
│  ├─ fix-all-stadiums-columns.mjs
│  ├─ fix-failed-stadiums.mjs
│  ├─ fix-final-5.mjs
│  ├─ fix-labels-sql.mjs
│  ├─ fix-labels.mjs
│  ├─ fix-locked-docs.mjs
│  ├─ fix-police-matches.mjs
│  ├─ fix-police-sql.mjs
│  ├─ fix-stadiums-nulls.mjs
│  ├─ fix-stadiums-rels.mjs
│  ├─ import-coaches.mjs
│  ├─ import-rugby-teams.mjs
│  ├─ import-teams.mjs
│  └─ list-stadiums.mjs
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
│  │  │  │  ├─ newsletters
│  │  │  │  │  └─ route.ts
│  │  │  │  └─ notifications
│  │  │  │     ├─ actions.ts
│  │  │  │     ├─ page.tsx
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
│  │  │  │  ├─ national-teams
│  │  │  │  │  └─ callups
│  │  │  │  │     └─ page.tsx
│  │  │  │  ├─ page.tsx
│  │  │  │  ├─ pata-grao
│  │  │  │  │  └─ page.tsx
│  │  │  │  ├─ players
│  │  │  │  │  ├─ lineups
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ minutes
│  │  │  │  │  │  └─ page.tsx
│  │  │  │  │  ├─ page.tsx
│  │  │  │  │  └─ positions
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
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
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
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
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
│  │  ├─ DataStoryBlock.tsx
│  │  ├─ DataTable.tsx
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
│  │  ├─ minutes.ts
│  │  ├─ money.ts
│  │  ├─ newsletter.ts
│  │  ├─ newsletterTemplate.ts
│  │  ├─ notify.ts
│  │  ├─ ogImages.ts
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
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ supabase_csv_exports
│  ├─ ads.csv
│  ├─ analytics_settings.csv
│  ├─ articles.csv
│  ├─ articles_corrections.csv
│  ├─ articles_rels.csv
│  ├─ articles_slug_history.csv
│  ├─ articles_sources.csv
│  ├─ categories.csv
│  ├─ categories_rels.csv
│  ├─ comments.csv
│  ├─ competitions.csv
│  ├─ contact_messages.csv
│  ├─ events.csv
│  ├─ fetch_windows.csv
│  ├─ fetch_windows_days.csv
│  ├─ gate_reports.csv
│  ├─ jerseys.csv
│  ├─ jersey_brands.csv
│  ├─ jobs.csv
│  ├─ jobs_requirements.csv
│  ├─ jobs_responsibilities.csv
│  ├─ job_niches.csv
│  ├─ lineups.csv
│  ├─ lineups_starting.csv
│  ├─ lineups_substitutes.csv
│  ├─ livescore_settings.csv
│  ├─ live_entries.csv
│  ├─ matches.csv
│  ├─ matches_events.csv
│  ├─ matches_officials.csv
│  ├─ matches_tickets.csv
│  ├─ match_events.csv
│  ├─ newsletters.csv
│  ├─ newsletters_bottom_banners.csv
│  ├─ newsletters_events.csv
│  ├─ newsletters_jobs.csv
│  ├─ newsletters_rels.csv
│  ├─ notification_prefs.csv
│  ├─ offers.csv
│  ├─ page_views.csv
│  ├─ past_categories.csv
│  ├─ payload_locked_documents.csv
│  ├─ payload_locked_documents_rels.csv
│  ├─ payload_migrations.csv
│  ├─ payload_preferences.csv
│  ├─ payload_preferences_rels.csv
│  ├─ polls.csv
│  ├─ polls_questions.csv
│  ├─ polls_questions_options.csv
│  ├─ poll_votes.csv
│  ├─ quizzes.csv
│  ├─ quizzes_prizes.csv
│  ├─ quizzes_questions.csv
│  ├─ quizzes_questions_options.csv
│  ├─ quizzes_rels.csv
│  ├─ quiz_attempts.csv
│  ├─ quiz_attempts_answers.csv
│  ├─ quiz_challenges.csv
│  ├─ quiz_challenges_rels.csv
│  ├─ quiz_feedback.csv
│  ├─ quiz_groups.csv
│  ├─ quiz_groups_rels.csv
│  ├─ quiz_orgs.csv
│  ├─ quiz_orgs_rels.csv
│  ├─ quiz_payouts.csv
│  ├─ quiz_players.csv
│  ├─ quiz_questions.csv
│  ├─ quiz_questions_options.csv
│  ├─ quiz_questions_rels.csv
│  ├─ quiz_series.csv
│  ├─ quiz_series_prizes.csv
│  ├─ quiz_themes.csv
│  ├─ referees.csv
│  ├─ sports.csv
│  ├─ squad_players.csv
│  ├─ stadiums.csv
│  ├─ startup_niches.csv
│  ├─ startup_raises.csv
│  ├─ startup_raises_investors.csv
│  ├─ subscribers.csv
│  ├─ tags.csv
│  ├─ teams.csv
│  ├─ ticker_settings.csv
│  ├─ ticker_settings_items.csv
│  ├─ ticket_platforms.csv
│  ├─ users.csv
│  ├─ visuals.csv
│  ├─ visuals_points.csv
│  └─ visuals_timeline.csv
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
├─ export.txt
├─ export_supabase.py
├─ insights.patch
├─ kickoff-dump.txt
├─ migrate.log
├─ next.config.ts
├─ package-lock.json
├─ package.json
├─ patch.ps1
├─ playwright.config.ts
├─ postcss.config.mjs
├─ PROJECT_NOTES.md
├─ README.md
├─ scripts
│  ├─ add-caf-a.mjs
│  ├─ add-indexes.mjs
│  ├─ audit-kenya-cup.mjs
│  ├─ backfill-stadium-ownership.mjs
│  ├─ bulk-import-stadiums.mjs
│  ├─ check-db.mjs
│  ├─ cleanup-and-link.mjs
│  ├─ clear-constituencies.mjs
│  ├─ create-all-kenya-cups.mjs
│  ├─ create-blakblad-fixtures.mjs
│  ├─ create-missing-kenya-cup-men.mjs
│  ├─ export-stadiums.mjs
│  ├─ find-kickoff-files.mjs
│  ├─ fix-all-locked-docs.mjs
│  ├─ fix-all-stadiums-columns.mjs
│  ├─ fix-failed-stadiums.mjs
│  ├─ fix-final-5.mjs
│  ├─ fix-kenya-cup-kickoffs.mjs
│  ├─ fix-labels-sql.mjs
│  ├─ fix-labels.mjs
│  ├─ fix-locked-docs.mjs
│  ├─ fix-police-matches.mjs
│  ├─ fix-police-sql.mjs
│  ├─ fix-rugby-orphans.mjs
│  ├─ fix-stadiums-nulls.mjs
│  ├─ fix-stadiums-rels.mjs
│  ├─ fix-strathmore.mjs
│  ├─ import-coaches.mjs
│  ├─ import-rugby-stadiums.mjs
│  ├─ import-rugby-teams.mjs
│  ├─ import-teams.mjs
│  ├─ import-women-rugby.mjs
│  ├─ link-all-rugby-stadiums.mjs
│  ├─ list-rugby-teams.mjs
│  ├─ list-stadiums.mjs
│  └─ reconcile-kenya-cup-men.mjs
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
│  │  │  │  │  └─ positions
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
│  │  ├─ my-route
│  │  │  └─ route.ts
│  │  ├─ robots.ts
│  │  └─ sitemap.ts
│  ├─ blocks
│  │  └─ articleBlocks.ts
│  ├─ collections
│  │  ├─ Ads.ts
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
│  │  ├─ AdSlot.tsx
│  │  ├─ ArticleCard.tsx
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
│  │  └─ index.ts
│  ├─ payload-types.ts
│  └─ payload.config.ts
├─ supabase_csv_exports
│  ├─ ads.csv
│  ├─ analytics_settings.csv
│  ├─ articles.csv
│  ├─ articles_corrections.csv
│  ├─ articles_rels.csv
│  ├─ articles_slug_history.csv
│  ├─ articles_sources.csv
│  ├─ categories.csv
│  ├─ categories_rels.csv
│  ├─ comments.csv
│  ├─ competitions.csv
│  ├─ contact_messages.csv
│  ├─ events.csv
│  ├─ fetch_windows.csv
│  ├─ fetch_windows_days.csv
│  ├─ gate_reports.csv
│  ├─ jerseys.csv
│  ├─ jersey_brands.csv
│  ├─ jobs.csv
│  ├─ jobs_requirements.csv
│  ├─ jobs_responsibilities.csv
│  ├─ job_niches.csv
│  ├─ lineups.csv
│  ├─ lineups_starting.csv
│  ├─ lineups_substitutes.csv
│  ├─ livescore_settings.csv
│  ├─ live_entries.csv
│  ├─ matches.csv
│  ├─ matches_events.csv
│  ├─ matches_officials.csv
│  ├─ matches_tickets.csv
│  ├─ match_events.csv
│  ├─ newsletters.csv
│  ├─ newsletters_bottom_banners.csv
│  ├─ newsletters_events.csv
│  ├─ newsletters_jobs.csv
│  ├─ newsletters_rels.csv
│  ├─ notification_prefs.csv
│  ├─ offers.csv
│  ├─ page_views.csv
│  ├─ past_categories.csv
│  ├─ payload_locked_documents.csv
│  ├─ payload_locked_documents_rels.csv
│  ├─ payload_migrations.csv
│  ├─ payload_preferences.csv
│  ├─ payload_preferences_rels.csv
│  ├─ polls.csv
│  ├─ polls_questions.csv
│  ├─ polls_questions_options.csv
│  ├─ poll_votes.csv
│  ├─ quizzes.csv
│  ├─ quizzes_prizes.csv
│  ├─ quizzes_questions.csv
│  ├─ quizzes_questions_options.csv
│  ├─ quizzes_rels.csv
│  ├─ quiz_attempts.csv
│  ├─ quiz_attempts_answers.csv
│  ├─ quiz_challenges.csv
│  ├─ quiz_challenges_rels.csv
│  ├─ quiz_feedback.csv
│  ├─ quiz_groups.csv
│  ├─ quiz_groups_rels.csv
│  ├─ quiz_orgs.csv
│  ├─ quiz_orgs_rels.csv
│  ├─ quiz_payouts.csv
│  ├─ quiz_players.csv
│  ├─ quiz_questions.csv
│  ├─ quiz_questions_options.csv
│  ├─ quiz_questions_rels.csv
│  ├─ quiz_series.csv
│  ├─ quiz_series_prizes.csv
│  ├─ quiz_themes.csv
│  ├─ referees.csv
│  ├─ sports.csv
│  ├─ squad_players.csv
│  ├─ stadiums.csv
│  ├─ startup_niches.csv
│  ├─ startup_raises.csv
│  ├─ startup_raises_investors.csv
│  ├─ subscribers.csv
│  ├─ tags.csv
│  ├─ teams.csv
│  ├─ ticker_settings.csv
│  ├─ ticker_settings_items.csv
│  ├─ ticket_platforms.csv
│  ├─ users.csv
│  ├─ visuals.csv
│  ├─ visuals_points.csv
│  └─ visuals_timeline.csv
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