/* eslint-disable @typescript-eslint/no-explicit-any */
import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { CreditSeatLedger } from '@/collections/CreditSeatLedger'
import { ClubObligations } from '@/collections/ClubObligations'
import {
  applyObligationEntry,
  getMemberDuesBadge,
  summarizeObligation,
  type ObligationEntry,
} from '@/lib/dataEngine/clubObligations'
import {
  buildPublicSquadPlayerWhere,
  canViewMinorData,
  getMinorCutoffIso,
  isMinorByDob,
  isMinorPlayer,
  redactMinorForPublic,
  shouldAnonymizeMatchMinors,
  squadPlayerReadAccess,
  validateMinorInviteRequirement,
} from '@/lib/dataEngine/minorSafeguarding'
import {
  computePopoverPosition,
  isTourBlockedHotkey,
  onboardingStorageKey,
} from '@/lib/dataEngine/onboarding'
import { buildFormationTokens } from '@/lib/dataEngine/pitchGeometry'
import { haversineDistanceKm, sortVenuesByDistance } from '@/lib/geoDistance'
import { FORMATS, resolveLineupFormat } from '@/lib/lineupFormats'
import { MATCH_STATUS_OPTIONS, normalizeGlobalMatchStatus } from '@/lib/matchLists'

describe('Architecture invariants & fast-check property suite', () => {
  it('locks down direct client writes on append-only ledgers', () => {
    const createCredit = CreditSeatLedger.access?.create as any
    const createObligation = ClubObligations.access?.create as any
    expect(createCredit({ req: { user: { id: 1, role: 'team-agent', roles: ['team-agent'] } } })).toBe(false)
    expect(createCredit({ req: { user: { id: 2, role: 'admin', roles: ['admin'] } } })).toBe(false)
    expect(createObligation({ req: { user: { id: 1, role: 'admin', roles: ['admin'] } } })).toBe(false)
  })

  it('property: computePopoverPosition always clamps inside viewport bounds', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 320, max: 2560 }),
        fc.integer({ min: 480, max: 1600 }),
        fc.integer({ min: 160, max: 300 }),
        fc.integer({ min: 80, max: 240 }),
        fc.integer({ min: 0, max: 2400 }),
        fc.integer({ min: 0, max: 1500 }),
        fc.integer({ min: 20, max: 600 }),
        fc.integer({ min: 20, max: 400 }),
        fc.constantFrom<'top' | 'bottom' | 'bottom-start' | 'left' | 'right'>(
          'top',
          'bottom',
          'bottom-start',
          'left',
          'right',
        ),
        (vw, vh, pw, ph, left, top, w, h, pref) => {
          const margin = 14
          const rect = {
            left,
            top,
            width: w,
            height: h,
            right: left + w,
            bottom: top + h,
          }
          const pos = computePopoverPosition(rect, { width: vw, height: vh }, { width: pw, height: ph }, pref, margin)
          expect(pos.left).toBeGreaterThanOrEqual(margin)
          expect(pos.top).toBeGreaterThanOrEqual(margin)
          expect(pos.left).toBeLessThanOrEqual(Math.max(margin, vw - pw - margin))
          expect(pos.top).toBeLessThanOrEqual(Math.max(margin, vh - ph - margin))
        },
      ),
      { numRuns: 100 },
    )
  })

  it('property: onboardingStorageKey isolates distinct user IDs cleanly', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-zA-Z0-9_-]{1,24}$/),
        fc.stringMatching(/^[a-zA-Z0-9_-]{1,24}$/),
        (u1, u2) => {
          fc.pre(u1 !== u2)
          expect(onboardingStorageKey(u1)).not.toBe(onboardingStorageKey(u2))
          expect(onboardingStorageKey(null)).toBe('ki-onboarding-v1:anon')
        },
      ),
      { numRuns: 60 },
    )
  })

  it('blocks live tagging hotkeys while onboarding tour is active', () => {
    for (const k of [' ', 'a', 'A', 's', 'S', 't', 'p', 'd', 'f', 'z', 'j', 'k', 'l', '?', '1', '5', '9']) {
      expect(isTourBlockedHotkey(k, k === ' ' ? 'Space' : undefined)).toBe(true)
    }
    expect(isTourBlockedHotkey('Escape')).toBe(false)
    expect(isTourBlockedHotkey('ArrowLeft')).toBe(false)
  })

  it('property: formation tokens stay strictly inside [0, 100] pitch bounds', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<'football' | 'rugby'>('football', 'rugby'),
        fc.boolean(),
        (sportKind, flipSides) => {
          const count = sportKind === 'rugby' ? 15 : 11
          const home = Array.from({ length: count }, (_, i) => ({ slotId: `h-${i}`, name: `H${i}` }))
          const away = Array.from({ length: count }, (_, i) => ({ slotId: `a-${i}`, name: `A${i}` }))
          const tokens = buildFormationTokens(sportKind, home, away, { flipSides })
          expect(tokens.length).toBe(count * 2)
          for (const t of tokens) {
            expect(t.x).toBeGreaterThanOrEqual(0)
            expect(t.x).toBeLessThanOrEqual(100)
            expect(t.y).toBeGreaterThanOrEqual(0)
            expect(t.y).toBeLessThanOrEqual(100)
          }
        },
      ),
      { numRuns: 20 },
    )
  })

  it('property: under-18 players are NEVER publicly readable or unredacted', () => {
    const now = new Date('2026-12-23T12:00:00Z')
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 17 }),
        fc.integer({ min: 1, max: 11 }),
        fc.integer({ min: 1, max: 28 }),
        (ageYears, month, day) => {
          const dob = new Date(Date.UTC(now.getUTCFullYear() - ageYears, month - 1, day))
          if (dob >= now) return
          expect(isMinorByDob(dob, now)).toBe(true)
          const player = { id: 10, name: 'Minor Player', dateOfBirth: dob.toISOString(), isMinor: false }
          expect(isMinorPlayer(player, now)).toBe(true)
          expect(redactMinorForPublic(player, now)).toBeNull()
          expect(canViewMinorData(null, { teamId: 1 })).toBe(false)
          expect(canViewMinorData({ id: 9, role: 'reader', roles: ['reader'] }, { teamId: 1 })).toBe(false)
        },
      ),
      { numRuns: 60 },
    )

    // Authorized via email-bound invite for team 7 only
    const authorized = { id: 50, role: 'reader', roles: ['reader'], canViewMinors: true, authorizedMinorTeams: [7] }
    expect(canViewMinorData(authorized, { teamId: 7 })).toBe(true)
    expect(canViewMinorData(authorized, { teamId: 8 })).toBe(false)
    expect(canViewMinorData({ id: 1, role: 'admin', roles: ['admin'] }, { teamId: 99 })).toBe(true)

    const pubWhere = buildPublicSquadPlayerWhere(now) as any
    expect(pubWhere.and[0]).toEqual({ isMinor: { not_equals: true } })
    expect(JSON.stringify(pubWhere)).toContain(getMinorCutoffIso(now))
    expect(squadPlayerReadAccess(null, now)).toEqual(pubWhere)
    expect(squadPlayerReadAccess({ id: 1, role: 'admin', roles: ['admin'] }, now)).toBe(true)
  })

  it('requires a valid email address when authorizing under-18 player access via invite', () => {
    expect(validateMinorInviteRequirement({ canViewMinors: true, invitedEmail: '' }).ok).toBe(false)
    expect(validateMinorInviteRequirement({ canViewMinors: true, invitedEmail: 'not-an-email' }).ok).toBe(false)
    expect(validateMinorInviteRequirement({ canViewMinors: true, invitedEmail: 'coach@school.ke' }).ok).toBe(true)
    expect(
      shouldAnonymizeMatchMinors({ homeTeam: { isYouth: true, ageGroup: 'u18' } }),
    ).toBe(true)
    expect(
      shouldAnonymizeMatchMinors({ competition: { ageGroup: 'school' } }),
    ).toBe(true)
    expect(
      shouldAnonymizeMatchMinors({ competition: { ageGroup: 'senior', anonymizeMinorsPublic: false } }),
    ).toBe(false)
  })

  it('property: internal club obligations ledger is exact integer, idempotent, reversible, and non-blocking', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100, max: 500_000 }),
        fc.integer({ min: 1, max: 500_000 }),
        (dues, payment) => {
          const history: ObligationEntry[] = []
          const assessed = applyObligationEntry(history, {
            idempotencyKey: 'obl-1:assess',
            obligationId: 'obl-1',
            teamId: 't-1',
            memberKey: 'm-1',
            entryType: 'dues_assessed',
            amountMinor: dues,
            currency: 'KES',
          })
          expect(assessed.ok && assessed.applied).toBe(true)
          if (assessed.ok && assessed.applied) history.push(assessed.entry)

          // Float rejected
          expect(
            applyObligationEntry(history, {
              idempotencyKey: 'obl-1:float',
              obligationId: 'obl-1',
              teamId: 't-1',
              memberKey: 'm-1',
              entryType: 'payment_recorded',
              amountMinor: -10.5,
              currency: 'KES',
            }).ok,
          ).toBe(false)

          // Replay is idempotent
          const replay = applyObligationEntry(history, {
            idempotencyKey: 'obl-1:assess',
            obligationId: 'obl-1',
            teamId: 't-1',
            memberKey: 'm-1',
            entryType: 'dues_assessed',
            amountMinor: dues,
            currency: 'KES',
          })
          expect(replay.ok && replay.applied === false).toBe(true)

          // Apply payment
          const cappedPay = Math.min(payment, dues)
          const paid = applyObligationEntry(history, {
            idempotencyKey: 'obl-1:pay',
            obligationId: 'obl-1',
            teamId: 't-1',
            memberKey: 'm-1',
            entryType: 'payment_recorded',
            amountMinor: -cappedPay,
            currency: 'KES',
          })
          expect(paid.ok && paid.applied).toBe(true)
          if (paid.ok && paid.applied) history.push(paid.entry)

          const summary = summarizeObligation('obl-1', history)
          expect(summary.balanceDueMinor).toBe(dues - cappedPay)

          // Soft badge only: never hard-blocks participation
          expect(getMemberDuesBadge(history, 't-1', 'm-1').canParticipate).toBe(true)

          // Compensating reversal restores exact pre-payment balance; double reversal fails
          const rev = applyObligationEntry(history, {
            idempotencyKey: 'obl-1:rev-pay',
            obligationId: 'obl-1',
            teamId: 't-1',
            memberKey: 'm-1',
            entryType: 'reversal',
            amountMinor: cappedPay,
            reversesKey: 'obl-1:pay',
            currency: 'KES',
          })
          expect(rev.ok && rev.applied).toBe(true)
          if (rev.ok && rev.applied) history.push(rev.entry)
          expect(summarizeObligation('obl-1', history).balanceDueMinor).toBe(dues)

          const doubleRev = applyObligationEntry(history, {
            idempotencyKey: 'obl-1:rev-pay-2',
            obligationId: 'obl-1',
            teamId: 't-1',
            memberKey: 'm-1',
            entryType: 'reversal',
            amountMinor: cappedPay,
            reversesKey: 'obl-1:pay',
            currency: 'KES',
          })
          expect(doubleRev.ok).toBe(false)
        },
      ),
      { numRuns: 80 },
    )
  })

  it('property: Haversine geo-distance satisfies symmetry, identity, and non-negativity without fabricating coords', () => {
    const latArb = fc.double({ min: -89, max: 89, noNaN: true })
    const lngArb = fc.double({ min: -179, max: 179, noNaN: true })
    fc.assert(
      fc.property(latArb, lngArb, latArb, lngArb, (lat1, lng1, lat2, lng2) => {
        const a = { lat: lat1, lng: lng1 }
        const b = { lat: lat2, lng: lng2 }
        const dAB = haversineDistanceKm(a, b)
        const dBA = haversineDistanceKm(b, a)
        const dAA = haversineDistanceKm(a, a)
        expect(dAB).not.toBeNull()
        expect(dAA).toBeCloseTo(0, 6)
        expect(dAB!).toBeGreaterThanOrEqual(0)
        expect(Math.abs(dAB! - dBA!)).toBeLessThan(1e-6)
      }),
      { numRuns: 80 },
    )

    const sorted = sortVenuesByDistance(
      [
        { name: 'NoCoords', lat: null, lng: null },
        { name: 'Mombasa', lat: -4.0435, lng: 39.6682 },
        { name: 'Kasarani', lat: -1.2286, lng: 36.8906 },
      ],
      { lat: -1.2921, lng: 36.8219 },
    )
    expect(sorted.map((s) => s.name)).toEqual(['Kasarani', 'Mombasa', 'NoCoords'])
    expect(sorted[2].distanceKm).toBeNull()
  })

  it('supports football 2..11 formats and canonical match statuses', () => {
    for (let n = 2; n <= 11; n++) {
      const fmt = resolveLineupFormat(`football-${n}`, 'football')
      expect(fmt.value).toBe(`football-${n}`)
      expect(fmt.starters).toBe(n)
    }
    expect(FORMATS.length).toBeGreaterThanOrEqual(14)
    expect(resolveLineupFormat('unknown', 'rugby').value).toBe('rugby-15')

    const validStatuses = new Set(MATCH_STATUS_OPTIONS.map((o) => o.value))
    expect(validStatuses.has(normalizeGlobalMatchStatus('cancelled'))).toBe(true)
    expect(validStatuses.has(normalizeGlobalMatchStatus('postponed'))).toBe(true)
    expect(normalizeGlobalMatchStatus('bogus')).toBe('scheduled')
  })

  it('enforces public-surface hardening, API field hiding, and SEO-safe admin hiding', async () => {
    const fs = await import('node:fs')
    const path = await import('node:path')
    const { default: robots } = await import('@/app/robots')
    const { QuizPlayers } = await import('@/collections/QuizPlayers')

    // 1. Custom admin URL must stay OUT of robots.txt (noindex header handles search hiding)
    const robotsOut = robots()
    const allDisallows = (Array.isArray(robotsOut.rules) ? robotsOut.rules : [robotsOut.rules]).flatMap(
      (r) => (Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : []),
    )
    expect(allDisallows.some((p) => p.toLowerCase().includes('kaskazini'))).toBe(false)
    expect(allDisallows.some((p) => p === '/_next/' || p === '/_next')).toBe(false)

    // 2. Sensitive QuizPlayers fields must be stripped via field-level access.read
    const fields = QuizPlayers.fields as any[]
    const phoneCodeHash = fields.find((f) => f.name === 'phoneCodeHash')
    const phoneCodeExpires = fields.find((f) => f.name === 'phoneCodeExpires')
    const birthYear = fields.find((f) => f.name === 'birthYear')
    expect(phoneCodeHash?.access?.read?.({ req: { user: null } })).toBe(false)
    expect(phoneCodeExpires?.access?.read?.({ req: { user: null } })).toBe(false)
    expect(birthYear?.access?.read?.({ req: { user: null } })).toBe(false)
    expect(birthYear?.access?.read?.({ req: { user: { id: 1, role: 'reader', roles: ['reader'] } } })).toBe(false)
    expect(birthYear?.access?.read?.({ req: { user: { id: 1, role: 'admin', roles: ['admin'] } } })).toBe(true)

    // 3. Static config assertions: no poweredByHeader, no browser source maps, GraphQL disabled
    const nextCfg = fs.readFileSync(path.resolve(process.cwd(), 'next.config.ts'), 'utf8')
    expect(nextCfg).toContain('poweredByHeader: false')
    expect(nextCfg).toContain('productionBrowserSourceMaps: false')

    const payloadCfg = fs.readFileSync(path.resolve(process.cwd(), 'src/payload.config.ts'), 'utf8')
    expect(payloadCfg).toMatch(/graphQL\s*:\s*\{[\s\S]*?disable\s*:\s*true/)

    // 4. Internal uploaded docs/screenshots must not sit inside public/assets/aistudio
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio'))).toBe(false)

    // 5. Next.js src/app/ requires src/middleware.ts (root middleware.ts is silently ignored)
    expect(fs.existsSync(path.resolve(process.cwd(), 'src/middleware.ts'))).toBe(true)
    expect(fs.existsSync(path.resolve(process.cwd(), 'middleware.ts'))).toBe(false)
  })
})

