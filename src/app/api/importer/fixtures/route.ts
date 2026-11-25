/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { isStaff } from '@/access/roles'
import { createFixtureWithChecks } from '@/lib/importer/fixtureService'
import { enforceRateLimit, RateLimitError } from '@/lib/importer/resilience'

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const clientIp = (req: NextRequest) =>
  req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
  req.headers.get('x-real-ip') ||
  'local'

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: req.headers })
    if (!user || !isStaff(user)) {
      return NextResponse.json({ error: 'Staff access required.' }, { status: 403 })
    }

    enforceRateLimit(`fixtures:${user.id}:${clientIp(req)}`, 20, 60_000)

    const body = await req.json()
    const competitionId = idOf(body?.competitionId)
    const round = String(body?.round ?? '').trim()
    const homeTeamId = idOf(body?.homeTeamId)
    const awayTeamId = idOf(body?.awayTeamId)
    const kickoff = String(body?.kickoff ?? '').trim()

    if (!competitionId || !homeTeamId || !awayTeamId || !kickoff) {
      return NextResponse.json(
        { error: 'competitionId, homeTeamId, awayTeamId, and kickoff are required.' },
        { status: 400 },
      )
    }

    const res = await createFixtureWithChecks({
      payload,
      user,
      competitionId,
      round,
      homeTeamId,
      awayTeamId,
      kickoff,
      stadiumId: body?.stadiumId ? idOf(body.stadiumId) : null,
      stadiumInput: body?.stadiumInput,
      ignoreDuplicateFixture: Boolean(body?.ignoreDuplicateFixture),
    })

    if (res.status === 'conflict') {
      return NextResponse.json({ conflict: res.conflict }, { status: 409 })
    }

    return NextResponse.json({ match: res.match }, { status: 201 })
  } catch (err: any) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: err.message },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    return NextResponse.json({ error: String(err?.message ?? err) }, { status: 400 })
  }
}
