/**
 * robots.ts
 * /robots.txt: lets search engines crawl the public site and keeps them out of the admin, API,
 * scheduled jobs, staff pages, the Buy ticket redirect and account or form pages. Uploaded images
 * (/api/media/) stay open so article images can be found. Points to the sitemap.
 */
import type { MetadataRoute } from 'next'
import { absUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/media/'],
        disallow: [
          '/Kaskazini',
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
