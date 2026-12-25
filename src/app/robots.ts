/**
 * robots.ts
 * /robots.txt: lets search engines crawl the public site (including JS/CSS), blocks aggressive
 * AI/scraper bots, and keeps crawlers out of API, scheduled jobs, internal Data Engine/demo surfaces,
 * and account/form pages. Uploaded media (/api/media/) stays open for article images.
 * The custom admin route is intentionally omitted here and marked noindex via middleware headers.
 */
import type { MetadataRoute } from 'next'
import { absUrl } from '@/lib/site'

const AI_SCRAPER_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'anthropic-ai',
  'Bytespider',
  'CCBot',
  'Google-Extended',
  'PerplexityBot',
  'Meta-ExternalAgent',
  'Amazonbot',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      ...AI_SCRAPER_BOTS.map((userAgent) => ({
        userAgent,
        disallow: ['/'],
      })),
      {
        userAgent: '*',
        allow: ['/', '/api/media/'],
        disallow: [
          '/agent/',
          '/admin-dashboard/',
          '/demo/',
          '/data-trove/',
          '/api/',
          '/cron/',
          '/go/',
          '/hit',
          '/stats',
          '/search',
          '/gate-report',
          '/import-fixtures',
          '/import-raises',
          '/match-desk',
          '/login',
          '/signup',
          '/verify-email',
          '/unsubscribe',
          '/polls/manage',
          '/polls/create',
          '/quiz/manage',
          '/quiz/create',
          '/quiz/profile',
          '/jobs/post',
          '/events/submit',
          '/gate-analysis',
          '/sports/teams-sync',
        ],
      },
    ],
    sitemap: absUrl('/sitemap.xml'),
  }
}
