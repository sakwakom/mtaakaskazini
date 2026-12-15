import crypto from 'node:crypto'

export function isCronAuthorized(req: Pick<Request, 'headers'>): boolean {
  const secret = (process.env.CRON_SECRET || '').trim()
  if (!secret) return false

  const authHeader = req.headers.get('authorization')
  if (!authHeader) return false

  const expected = `Bearer ${secret}`
  const providedBuf = Buffer.from(authHeader)
  const expectedBuf = Buffer.from(expected)

  if (providedBuf.length !== expectedBuf.length) {
    return false
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf)
}
