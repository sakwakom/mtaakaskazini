
import { getPayload } from 'payload'
import type { Where } from 'payload'
import config from '@payload-config'

export const getPayloadClient = () => getPayload({ config })

// Only live articles: published, and the publish date has passed
export const publishedWhere = (extra: Where[] = []): Where => ({
  and: [
    { status: { equals: 'published' } },
    { publishedAt: { less_than_equal: new Date().toISOString() } },
    ...extra,
  ],
})