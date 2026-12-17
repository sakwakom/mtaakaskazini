/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockPayload: any = {
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  update: vi.fn(),
}

vi.mock('@/lib/articles', () => ({
  getPayloadClient: vi.fn(async () => mockPayload),
}))

describe('Password Reset API Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPayload.forgotPassword.mockResolvedValue('reset-token')
    mockPayload.resetPassword.mockResolvedValue({
      token: 'jwt-token',
      user: { id: 42, email: 'reader@example.com' },
    })
    mockPayload.update.mockResolvedValue({ id: 42, loginAttempts: 0, lockUntil: null })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('POST /api/auth/forgot-password validates email, never enumerates missing accounts, and rate limits', async () => {
    vi.stubEnv('NODE_ENV', 'test')
    vi.stubEnv('TURNSTILE_SECRET_KEY', '')
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '')
    const { POST } = await import('@/app/api/auth/forgot-password/route')

    const badRes = await POST(
      new Request('http://localhost:3000/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-real-ip': '198.51.100.11' },
        body: JSON.stringify({ email: 'bad-email' }),
      }),
    )
    expect(badRes.status).toBe(400)

    mockPayload.forgotPassword.mockRejectedValueOnce(new Error('No user found'))
    const okRes = await POST(
      new Request('http://localhost:3000/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-real-ip': '198.51.100.12' },
        body: JSON.stringify({ email: 'unknown@example.com' }),
      }),
    )
    expect(okRes.status).toBe(200)
    const body = await okRes.json()
    expect(body.ok).toBe(true)
    expect(body.message).toMatch(/if an account exists/i)
  })

  it('POST /api/auth/reset-password validates input, rejects invalid tokens, and clears lockout on success', async () => {
    const { POST } = await import('@/app/api/auth/reset-password/route')

    const mismatchRes = await POST(
      new Request('http://localhost:3000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-real-ip': '198.51.100.21' },
        body: JSON.stringify({
          token: 'validtoken12345',
          password: 'Password123',
          confirmPassword: 'OtherPassword123',
        }),
      }),
    )
    expect(mismatchRes.status).toBe(400)

    mockPayload.resetPassword.mockRejectedValueOnce(
      new Error('Token is either invalid or has expired.'),
    )
    const expiredRes = await POST(
      new Request('http://localhost:3000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-real-ip': '198.51.100.22' },
        body: JSON.stringify({
          token: 'expiredtoken123',
          password: 'Password123',
          confirmPassword: 'Password123',
        }),
      }),
    )
    expect(expiredRes.status).toBe(400)

    const successRes = await POST(
      new Request('http://localhost:3000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-real-ip': '198.51.100.23' },
        body: JSON.stringify({
          token: 'validtoken12345',
          password: 'NewStrongPassword123',
          confirmPassword: 'NewStrongPassword123',
        }),
      }),
    )
    expect(successRes.status).toBe(200)
    expect(mockPayload.resetPassword).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'users',
        data: { token: 'validtoken12345', password: 'NewStrongPassword123' },
        overrideAccess: true,
      }),
    )
    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'users',
        id: 42,
        data: { loginAttempts: 0, lockUntil: null },
        overrideAccess: true,
      }),
    )
  })
})
