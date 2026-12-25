/**
 * GET /api/quiz/geo-hint
 * Returns a non-binding country/county suggestion derived from edge CDN geo headers.
 * Privacy safeguards:
 *  - Never reads, logs, stores, or returns client IP addresses.
 *  - Always returns `confirmed: false`; callers must require explicit user confirmation.
 *  - Cache-Control: no-store so suggestions are never shared across users.
 */
import { NextResponse } from 'next/server'
import { parseGeoHintFromHeaders } from '@/lib/quizGeoElo'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const hint = parseGeoHintFromHeaders(req.headers)
  return NextResponse.json(hint, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store, max-age=0',
      Vary: 'Accept-Language, CF-IPCountry, x-vercel-ip-country, x-vercel-ip-city',
    },
  })
}
