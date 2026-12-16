import { describe, expect, it } from 'vitest'
import { isCrossSiteWrite } from '../../src/lib/csrf'

const h = (o: Record<string, string>) => new Headers(o)

describe('isCrossSiteWrite', () => {
  it('never blocks reads', () => {
    expect(isCrossSiteWrite('GET', '/api/users/me', h({ cookie: 'a=1', 'sec-fetch-site': 'cross-site' }))).toBe(false)
    expect(isCrossSiteWrite('OPTIONS', '/api/users/login', h({ cookie: 'a=1', 'sec-fetch-site': 'cross-site' }))).toBe(false)
  })

  it('blocks a cross-site write that carries cookies', () => {
    expect(isCrossSiteWrite('POST', '/api/users/1', h({ cookie: 'payload-token=x', 'sec-fetch-site': 'cross-site' }))).toBe(true)
    expect(isCrossSiteWrite('DELETE', '/api/data-engine/matches/1', h({ cookie: 'a=1', 'sec-fetch-site': 'cross-site' }))).toBe(true)
  })

  it('allows same-origin and same-site writes', () => {
    expect(isCrossSiteWrite('POST', '/api/auth/login', h({ cookie: 'a=1', 'sec-fetch-site': 'same-origin' }))).toBe(false)
    expect(isCrossSiteWrite('PATCH', '/api/users/1', h({ cookie: 'a=1', 'sec-fetch-site': 'same-site' }))).toBe(false)
    expect(isCrossSiteWrite('POST', '/api/users/1', h({ cookie: 'a=1', 'sec-fetch-site': 'none' }))).toBe(false)
  })

  it('allows cookie-less server-to-server calls (cron drain, CV webhook)', () => {
    expect(isCrossSiteWrite('POST', '/api/data-engine/outbox/drain', h({ authorization: 'Bearer s' }))).toBe(false)
    expect(isCrossSiteWrite('POST', '/api/data-engine/video/ai-ingest', h({ 'sec-fetch-site': 'cross-site' }))).toBe(false)
  })

  it('falls back to Origin vs Host when Sec-Fetch-Site is missing', () => {
    expect(isCrossSiteWrite('POST', '/api/users/1', h({ cookie: 'a=1', origin: 'https://evil.example', host: 'kaskazini.example' }))).toBe(true)
    expect(isCrossSiteWrite('POST', '/api/users/1', h({ cookie: 'a=1', origin: 'https://kaskazini.example', host: 'kaskazini.example' }))).toBe(false)
    expect(isCrossSiteWrite('POST', '/api/users/1', h({ cookie: 'a=1', origin: 'null', host: 'kaskazini.example' }))).toBe(true)
    expect(isCrossSiteWrite('POST', '/api/users/1', h({ cookie: 'a=1' }))).toBe(false)
  })

  it('only looks at /api paths', () => {
    expect(isCrossSiteWrite('POST', '/hit', h({ cookie: 'a=1', 'sec-fetch-site': 'cross-site' }))).toBe(false)
  })
})
