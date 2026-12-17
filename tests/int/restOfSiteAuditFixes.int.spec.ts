/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ROOT = process.cwd()

const mockPayload: any = {
  find: vi.fn(),
  findByID: vi.fn(),
  findGlobal: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  login: vi.fn(),
  sendEmail: vi.fn(),
  db: { pool: { query: vi.fn() } },
  config: { cookiePrefix: 'payload' },
}

const mockGetCurrentUser = vi.fn()
const mockSendNewsletter = vi.fn()

vi.mock('@/lib/articles', () => ({
  getPayloadClient: vi.fn(async () => mockPayload),
  publishedWhere: vi.fn((extra: any[]) => ({ and: extra })),
}))

vi.mock('@/lib/auth', () => ({
  getCurrentUser: (...args: any[]) => mockGetCurrentUser(...args),
}))

vi.mock('@/lib/newsletter', () => ({
  sendNewsletter: (...args: any[]) => mockSendNewsletter(...args),
}))

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
}))

describe('Rest-of-Site Audit Remediation Regression Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetCurrentUser.mockResolvedValue(null)
    mockPayload.find.mockResolvedValue({ docs: [], totalDocs: 0, hasNextPage: false })
    mockPayload.count.mockResolvedValue({ totalDocs: 0 })
    mockPayload.findGlobal.mockResolvedValue(null)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('RS-01: payload.config rejects missing or short PAYLOAD_SECRET in production runtime and uses strong ephemeral secret in dev', async () => {
    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PHASE', '')
    vi.stubEnv('PAYLOAD_SECRET', 'short-secret')
    await expect(import('@/payload.config')).rejects.toThrow(/PAYLOAD_SECRET must be set/i)

    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'test')
    vi.stubEnv('PAYLOAD_SECRET', '')
    const devMod = await import('@/payload.config')
    const cfg = await devMod.default
    expect(typeof cfg.secret).toBe('string')
    expect(cfg.secret.length).toBeGreaterThanOrEqual(32)
  })

  it('RS-02 & RS-09: next.config sets standalone output and full security headers (with production frame/HSTS protection)', async () => {
    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'production')
    const prodConfigMod = await import('../../next.config')
    const prodCfg: any = prodConfigMod.default
    expect(prodCfg.output).toBe('standalone')

    const headerRules = await prodCfg.headers()
    expect(headerRules.length).toBeGreaterThan(0)
    const map = new Map<string, string>(
      headerRules[0].headers.map((h: { key: string; value: string }) => [h.key, h.value]),
    )
    expect(map.get('X-Content-Type-Options')).toBe('nosniff')
    expect(map.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
    expect(map.get('Permissions-Policy')).toContain('camera=()')
    expect(map.get('X-Frame-Options')).toBe('DENY')
    expect(map.get('Strict-Transport-Security')).toContain('max-age=')
    // the CSP is report-only until CSP_ENFORCE=true is set at build time, so accept either header name
    const csp = map.get('Content-Security-Policy') ?? map.get('Content-Security-Policy-Report-Only')
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("object-src 'none'")

    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
    expect(pkg.scripts?.migrate).toContain('payload migrate')
    const dockerfile = fs.readFileSync(path.join(ROOT, 'Dockerfile'), 'utf8')
    expect(dockerfile).toContain('payload migrate')
  })

  it('RS-03, RS-13 & RS-24: Users configures maxLoginAttempts=5, lockTime=15m, login rate limit, and unified isAdmin() check', async () => {
    const { Users } = await import('@/collections/Users')
    expect((Users.auth as any).maxLoginAttempts).toBe(5)
    expect((Users.auth as any).lockTime).toBe(15 * 60 * 1000)

    const adminCheck = Users.access?.admin
    expect(adminCheck).toBeDefined()
    expect(adminCheck!({ req: { user: { role: 'reader', roles: ['reader', 'admin'] } } } as any)).toBe(true)
    expect(adminCheck!({ req: { user: { role: 'admin', roles: ['admin'] } } } as any)).toBe(true)
    expect(adminCheck!({ req: { user: { role: 'editor', roles: ['editor'] } } } as any)).toBe(false)

    // Rate limit enforcement via POST /api/auth/login
    const { POST: loginPost } = await import('@/app/api/auth/login/route')
    vi.stubEnv('TURNSTILE_SECRET_KEY', '')
    vi.stubEnv('NODE_ENV', 'test')
    mockPayload.login.mockRejectedValue(Object.assign(new Error('Invalid credentials'), { status: 401 }))

    const testIp = `203.0.113.${Math.floor(Math.random() * 200) + 1}`
    for (let i = 0; i < 5; i++) {
      const res = await loginPost(
        new Request('http://localhost:3000/api/auth/login', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-real-ip': testIp },
          body: JSON.stringify({ email: 'reader@example.com', password: 'wrong-password' }),
        }),
      )
      expect(res.status).toBe(401)
    }

    const blocked = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-real-ip': testIp },
        body: JSON.stringify({ email: 'reader@example.com', password: 'wrong-password' }),
      }),
    )
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('Retry-After')).toBeTruthy()
  })

  it('RS-04 & RS-17: unsubscribeByToken unsubscribes valid tokens cleanly, and addSubscriber uses overrideAccess & handles unique collisions', async () => {
    const { addSubscriber, unsubscribeByToken } = await import('@/app/(frontend)/actions')

    // Missing token / invalid token
    expect(await unsubscribeByToken('')).toEqual({ ok: false, status: 'invalid' })

    // Active subscriber found by token
    mockPayload.find.mockResolvedValueOnce({
      docs: [{ id: 12, status: 'active' }],
    })
    mockPayload.update.mockResolvedValueOnce({ id: 12, status: 'unsubscribed' })
    expect(await unsubscribeByToken('valid-token-abc123456')).toEqual({
      ok: true,
      status: 'unsubscribed',
    })
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'subscribers',
        id: 12,
        overrideAccess: true,
        data: expect.objectContaining({ status: 'unsubscribed' }),
      }),
    )

    // addSubscriber finds existing with overrideAccess: true
    mockPayload.find.mockResolvedValueOnce({ docs: [{ id: 1, email: 'dup@example.com' }] })
    expect(await addSubscriber('dup@example.com', 'weekly', 'form')).toBe('exists')
    expect(mockPayload.find).toHaveBeenLastCalledWith(
      expect.objectContaining({ collection: 'subscribers', overrideAccess: true }),
    )

    // addSubscriber gracefully handles unique constraint race (code 23505)
    mockPayload.find.mockResolvedValueOnce({ docs: [] })
    mockPayload.create.mockRejectedValueOnce(Object.assign(new Error('duplicate key'), { code: '23505' }))
    expect(await addSubscriber('race@example.com', 'daily', 'signup')).toBe('exists')

    // Verify /unsubscribe no longer calls verifyEmail
    const unsubSrc = fs.readFileSync(
      path.join(ROOT, 'src/app/(frontend)/unsubscribe/page.tsx'),
      'utf8',
    )
    expect(unsubSrc).not.toContain('verifyEmail')
    // a GET with ?token= must not unsubscribe anyone (mail scanners fetch links): the page only shows the
    // confirm button, which posts to the unsubscribe server action
    expect(unsubSrc).not.toContain('unsubscribeByToken')
    expect(unsubSrc).toContain('action={unsubscribe}')
  })

  it('RS-05, RS-06, RS-16 & RS-23: admin-dashboard lookups, team-stats & matrix reject unprivileged callers, unallowlisted collections/filters/sorts, and avoid Math.random()', async () => {
    const { resolveLookupCollection, parseMatrixFilters, validateMatrixSort } = await import(
      '@/lib/adminDashboardSecurity'
    )

    expect(resolveLookupCollection('teams', null)).toEqual({
      ok: false,
      status: 401,
      error: 'Unauthorized',
    })
    expect(resolveLookupCollection('teams', { id: 1, role: 'reader' } as any)).toEqual({
      ok: false,
      status: 403,
      error: 'Forbidden',
    })
    expect(resolveLookupCollection('users', { id: 1, role: 'admin' } as any)).toEqual({
      ok: false,
      status: 400,
      error: 'Unknown or disallowed collection',
    })
    expect(resolveLookupCollection('subscribers', { id: 1, role: 'admin' } as any)).toEqual({
      ok: false,
      status: 400,
      error: 'Unknown or disallowed collection',
    })
    expect(resolveLookupCollection('newsletters', { id: 1, role: 'author' } as any)).toEqual({
      ok: false,
      status: 403,
      error: 'Forbidden',
    })
    expect(resolveLookupCollection('teams', { id: 1, role: 'author' } as any)).toEqual({
      ok: true,
      collection: 'teams',
      sortField: 'name',
    })

    // team-stats auth gates
    const { GET: getTeamStats } = await import('@/app/api/admin-dashboard/team-stats/route')
    mockGetCurrentUser.mockResolvedValueOnce(null)
    const r401 = await getTeamStats(
      new Request('http://localhost:3000/api/admin-dashboard/team-stats?competitionId=1&teamId=2'),
    )
    expect(r401.status).toBe(401)

    mockGetCurrentUser.mockResolvedValueOnce({ id: 5, role: 'reader' })
    const r403 = await getTeamStats(
      new Request('http://localhost:3000/api/admin-dashboard/team-stats?competitionId=1&teamId=2'),
    )
    expect(r403.status).toBe(403)

    // matrix filter & sort allow-list
    const badFilter = parseMatrixFilters(new URLSearchParams('f_passwordHash=1'), {
      filters: [{ field: 'status', label: 'Status', type: 'text' }],
    })
    expect(badFilter).toEqual({ ok: false, invalidField: 'passwordHash' })

    const goodFilter = parseMatrixFilters(new URLSearchParams('f_status=finished'), {
      filters: [{ field: 'status', label: 'Status', type: 'text' }],
    })
    expect(goodFilter).toEqual({
      ok: true,
      filters: { status: 'finished' },
      where: { status: { equals: 'finished' } },
    })

    expect(validateMatrixSort('-secretField', { defaultColumns: ['name', 'status'] })).toBeNull()
    expect(validateMatrixSort('-name', { defaultColumns: ['name', 'status'] })).toBe('-name')

    const matrixSrc = fs.readFileSync(
      path.join(ROOT, 'src/app/api/admin-dashboard/matrix/[slug]/route.ts'),
      'utf8',
    )
    expect(matrixSrc).not.toContain('Math.random')
    expect(matrixSrc).toContain('overrideAccess: false')
  })

  it('RS-07: Media collection restricts create/update/delete and blocks oversized or forged magic bytes', async () => {
    const { Media } = await import('@/collections/Media')
    expect(Media.access?.create?.({ req: { user: null } } as any)).toBe(false)
    expect(Media.access?.create?.({ req: { user: { role: 'reader' } } } as any)).toBe(false)
    expect(Media.access?.create?.({ req: { user: { role: 'author' } } } as any)).toBe(true)
    expect(Media.access?.delete?.({ req: { user: { role: 'author' } } } as any)).toBe(false)
    expect(Media.access?.delete?.({ req: { user: { role: 'editor' } } } as any)).toBe(true)

    const beforeOp = Media.hooks?.beforeOperation?.[0]
    expect(beforeOp).toBeDefined()
    expect(() =>
      beforeOp!({
        operation: 'create',
        req: {
          file: {
            mimetype: 'image/png',
            size: 16,
            data: Buffer.from('<script>alert(1)</script>'),
          },
        },
      } as any),
    ).toThrow(/Unsupported or invalid image format/i)

    expect(() =>
      beforeOp!({
        operation: 'create',
        req: {
          file: {
            mimetype: 'image/png',
            size: 16,
            data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          },
        },
      } as any),
    ).not.toThrow()
  })

  it('RS-08, RS-27 & RS-28: retired routes (/track-view, /my-route, misplaced /cron/notifications/page.tsx) are removed and /account/notifications exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'src/app/(frontend)/track-view/route.ts'))).toBe(false)
    expect(fs.existsSync(path.join(ROOT, 'src/app/my-route/route.ts'))).toBe(false)
    expect(fs.existsSync(path.join(ROOT, 'src/app/(frontend)/cron/notifications/page.tsx'))).toBe(
      false,
    )
    expect(
      fs.existsSync(path.join(ROOT, 'src/app/(frontend)/account/notifications/page.tsx')),
    ).toBe(true)
    expect(
      fs.existsSync(path.join(ROOT, 'src/app/(frontend)/cron/notifications/api/route.ts')),
    ).toBe(true)
  })

  it('RS-10, RS-29, RS-30 & S-2: trusted IP extraction ignores leftmost spoofs, rate limiter sweeps by TTL, signed session cookie rejects tampering, and /hit returns 400 on invalid JSON', async () => {
    const { getClientIp } = await import('@/lib/requestIp')
    vi.stubEnv('TRUSTED_PROXY_COUNT', '1')
    expect(
      getClientIp(
        new Headers({
          'x-forwarded-for': '198.51.100.99, 203.0.113.42',
        }),
      ),
    ).toBe('203.0.113.42')
    expect(getClientIp(null)).toBe('local')

    const { rateLimited } = await import('@/lib/analytics')
    const key = `test-rl-${crypto.randomUUID()}`
    expect(rateLimited(key, 2, 60_000)).toBe(false)
    expect(rateLimited(key, 2, 60_000)).toBe(false)
    expect(rateLimited(key, 2, 60_000)).toBe(true)

    const { signSessionValue, verifySignedSessionValue } = await import('@/lib/signedCookie')
    const sid = crypto.randomUUID()
    const signed = signSessionValue(sid)
    expect(verifySignedSessionValue(signed)).toBe(sid)
    expect(verifySignedSessionValue(`${sid}.tamperedSig`)).toBeNull()
    expect(verifySignedSessionValue(sid)).toBeNull()

    const { POST: hitPost } = await import('@/app/(frontend)/hit/route')
    const badJsonRes = await hitPost(
      new Request('http://localhost:3000/hit', {
        method: 'POST',
        headers: { 'user-agent': 'Mozilla/5.0', 'content-type': 'application/json' },
        body: '{invalid-json',
      }),
    )
    expect(badJsonRes.status).toBe(400)
  })

  it('RS-11: newsletter HTML sanitizer strips scripts, event handlers, and javascript: URIs while esc() escapes single quotes', async () => {
    const { sanitizeNewsletterHtml } = await import('@/lib/htmlSanitizer')
    const dirty = `<p onclick="alert(1)">Hello <script>evil()</script><a href="javascript:alert(2)">click</a></p>`
    const clean = sanitizeNewsletterHtml(dirty)
    expect(clean).not.toContain('<script')
    expect(clean).not.toContain('onclick')
    expect(clean).not.toContain('javascript:')

    const { renderBody } = await import('@/lib/newsletterTemplate')
    const html = renderBody(
      { id: 1, subject: "Editor's 'Pick'", intro: "It's live" } as any,
      "https://example.com/unsubscribe?t='x'",
    )
    expect(html).toContain('&#39;')
  })

  it('RS-12: isCronAuthorized enforces timing-safe Bearer comparison across all cron endpoints', async () => {
    const { isCronAuthorized } = await import('@/lib/cronAuth')
    vi.stubEnv('CRON_SECRET', '')
    expect(
      isCronAuthorized(new Request('http://localhost:3000/cron/newsletters', { headers: { authorization: 'Bearer ' } })),
    ).toBe(false)

    vi.stubEnv('CRON_SECRET', 'super-secret-cron-token-123456')
    expect(
      isCronAuthorized(
        new Request('http://localhost:3000/cron/newsletters', {
          headers: { authorization: 'Bearer wrong' },
        }),
      ),
    ).toBe(false)
    expect(
      isCronAuthorized(
        new Request('http://localhost:3000/cron/newsletters', {
          headers: { authorization: 'Bearer super-secret-cron-token-123456' },
        }),
      ),
    ).toBe(true)

    for (const rel of [
      'src/app/(frontend)/cron/newsletters/route.ts',
      'src/app/(frontend)/cron/livescore/route.ts',
      'src/app/(frontend)/cron/analytics-cleanup/route.ts',
      'src/app/(frontend)/cron/notifications/api/route.ts',
    ]) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8')
      expect(src).toContain('isCronAuthorized')
    }
  })

  it('RS-14 & RS-26: Turnstile throws in unconfigured production runtime; /healthz returns 200 and /readyz fails closed cleanly', async () => {
    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PHASE', '')
    vi.stubEnv('TURNSTILE_SECRET_KEY', '')
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '')
    const { verifyTurnstile } = await import('@/lib/turnstile')
    await expect(verifyTurnstile('tok')).rejects.toThrow(/TURNSTILE_SECRET_KEY/i)

    const { GET: getHealthz } = await import('@/app/healthz/route')
    const hRes = await getHealthz()
    expect(hRes.status).toBe(200)
    expect((await hRes.json()).ok).toBe(true)

    const { GET: getReadyz } = await import('@/app/readyz/route')
    mockPayload.db.pool.query.mockRejectedValueOnce(new Error('conn refused'))
    const rRes = await getReadyz()
    expect(rRes.status).toBe(503)
  })

  it('RS-18: cron/newsletters isolates per-newsletter failures and reverts status cleanly for retry / failed after max attempts', async () => {
    vi.stubEnv('CRON_SECRET', 'cron-token-abcdef-1234567890')
    const { GET: runNewslettersCron } = await import('@/app/(frontend)/cron/newsletters/route')

    mockPayload.find.mockResolvedValueOnce({
      totalDocs: 2,
      docs: [{ id: 101 }, { id: 102 }],
    })
    mockPayload.update.mockResolvedValue({})
    mockSendNewsletter
      .mockRejectedValueOnce(new Error('Resend 502'))
      .mockResolvedValueOnce({ sent: 5, failed: 0 })

    const res = await runNewslettersCron(
      new Request('http://localhost:3000/cron/newsletters', {
        headers: { authorization: 'Bearer cron-token-abcdef-1234567890' },
      }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.results).toHaveLength(2)
    expect(body.results[0]).toMatchObject({ id: 101, ok: false, status: 'scheduled' })
    expect(body.results[1]).toMatchObject({ id: 102, ok: true, sent: 5 })
  })

  it('RS-19, RS-20, RS-21 & RS-31: poll ballots reconcile from distinct voters, SMS errors mask recipient and expose requestId, account action hides subscriber absence, and /live/[id] rate limits', async () => {
    // RS-20
    const { maskPhoneNumber, sendSmsDetailed } = await import('@/lib/sms')
    expect(maskPhoneNumber('+254712345678')).toBe('+25***678')
    vi.stubEnv('SMS_ENABLED', 'false')
    const smsRes = await sendSmsDetailed('+254712345678', 'Code 123456')
    expect(smsRes.ok).toBe(false)
    expect(smsRes.requestId).toBeTruthy()

    // RS-21
    const { updateNewsletter } = await import('@/app/(frontend)/account/actions')
    mockGetCurrentUser.mockResolvedValueOnce({ id: 1, email: 'reader@example.com' })
    mockPayload.find.mockResolvedValueOnce({ docs: [] })
    const fd = new FormData()
    fd.set('action', 'update')
    fd.set('frequency', 'weekly')
    await expect(updateNewsletter(fd)).resolves.toBeUndefined()

    // RS-31
    const { GET: getLive } = await import('@/app/(frontend)/live/[id]/route')
    mockPayload.find.mockResolvedValue({ docs: [] })
    const liveIp = `198.51.100.${Math.floor(Math.random() * 200) + 1}`
    for (let i = 0; i < 60; i++) {
      const okRes = await getLive(
        new Request('http://localhost:3000/live/1', { headers: { 'x-real-ip': liveIp } }),
        { params: Promise.resolve({ id: '1' }) },
      )
      expect(okRes.status).toBe(200)
    }
    const throttled = await getLive(
      new Request('http://localhost:3000/live/1', { headers: { 'x-real-ip': liveIp } }),
      { params: Promise.resolve({ id: '1' }) },
    )
    expect(throttled.status).toBe(429)

    // RS-19: verify distinct voter reconciliation in polls/actions.ts
    const pollsSrc = fs.readFileSync(
      path.join(ROOT, 'src/app/(frontend)/polls/actions.ts'),
      'utf8',
    )
    expect(pollsSrc).toContain('distinctVoters')
    expect(pollsSrc).toContain('if (written === 0)')
  })

  it('RS-15, RS-22, S-3 & S-12: redirect sanitization blocks backslash/protocol vectors, site fallback is centralized, .env files use postgres, and CI runs migration-guard', async () => {
    const { sanitizeRedirectPath } = await import('@/lib/safeRedirect')
    expect(sanitizeRedirectPath('/admin-dashboard?tab=1')).toBe('/admin-dashboard?tab=1')
    expect(sanitizeRedirectPath('/\\evil.com')).toBe('/')
    expect(sanitizeRedirectPath('/%5cevil.com')).toBe('/')
    expect(sanitizeRedirectPath('//evil.com')).toBe('/')
    expect(sanitizeRedirectPath('https://evil.com')).toBe('/')

    const articleSrc = fs.readFileSync(
      path.join(ROOT, 'src/app/(frontend)/article/[slug]/page.tsx'),
      'utf8',
    )
    expect(articleSrc).not.toContain('kaskazini.co.ke')

    const envEx = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8')
    expect(envEx).toContain('postgresql://')
    expect(envEx).not.toContain('mongodb://')
    expect(fs.existsSync(path.join(ROOT, '.env.production.example'))).toBe(true)
    expect(fs.existsSync(path.join(ROOT, 'DEPLOY.md'))).toBe(true)

    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
    expect(pkg.dependencies?.tsx).toBeTruthy()
    const dockerfile = fs.readFileSync(path.join(ROOT, 'Dockerfile'), 'utf8')
    expect(dockerfile).toContain('payload migrate')
    expect(dockerfile).toContain('/app/src ./src')
    expect(dockerfile).toContain('/app/node_modules ./node_modules')

    const envProdEx = fs.readFileSync(path.join(ROOT, '.env.production.example'), 'utf8')
    expect(envProdEx).toContain('CSP_ENFORCE=false')

    for (const rel of [
      'src/app/api/importer/fixtures/route.ts',
      'src/app/api/importer/extract/route.ts',
      'src/app/api/importer/preview/route.ts',
      'src/app/api/importer/apply/route.ts',
      'src/app/api/importer/events/route.ts',
    ]) {
      const src = fs.readFileSync(path.join(ROOT, rel), 'utf8')
      expect(src).toContain('getClientIp')
      expect(src).not.toContain("headers.get('x-forwarded-for')")
    }

    const ci = fs.readFileSync(path.join(ROOT, '.github/workflows/ci-data-engine.yml'), 'utf8')
    expect(ci).toContain('node scripts/migration-guard.mjs')
  })
})
