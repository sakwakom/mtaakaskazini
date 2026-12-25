import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildHealthPayload,
  hashIp,
  isSlowRequest,
  redactSensitive,
  sanitizeClientErrorPayload,
  sanitizeRoutePath,
} from './observability'

test('redactSensitive masks secrets, PII keys, Bearer tokens, and DB passwords', () => {
  const input = {
    route: '/api/auth/login',
    password: 'super-secret-password',
    nested: {
      phone: '+254700000000',
      apiKey: 'sk-live-123',
      note: 'Authorization Bearer eyJhbGciOiJIUzI1NiJ9.abc.xyz',
      conn: 'postgresql://postgres:mysecret@db.example.com:5432/app',
    },
    okCount: 42,
  }
  const out = redactSensitive(input) as Record<string, any>
  assert.equal(out.password, '[REDACTED]')
  assert.equal(out.nested.phone, '[REDACTED]')
  assert.equal(out.nested.apiKey, '[REDACTED]')
  assert.equal(out.nested.note.includes('eyJhbGciOiJIUzI1NiJ9'), false)
  assert.equal(out.nested.note.includes('Bearer [REDACTED]'), true)
  assert.equal(out.nested.conn.includes('mysecret'), false)
  assert.equal(out.nested.conn.includes('[REDACTED]@'), true)
  assert.equal(out.okCount, 42)
})

test('hashIp produces stable 16-char salted SHA-256 hex digest without raw IP', () => {
  const h1 = hashIp('192.0.2.1', 'salt-a')
  const h2 = hashIp('192.0.2.1', 'salt-a')
  const h3 = hashIp('192.0.2.1', 'salt-b')
  assert.equal(h1, h2)
  assert.notEqual(h1, h3)
  assert.equal(h1.length, 16)
  assert.equal(h1.includes('192.0.2.1'), false)
})

test('sanitizeRoutePath strips query tokens and fragments', () => {
  assert.equal(sanitizeRoutePath('/agent/invite/abc?token=secret#frag'), '/agent/invite/abc')
  assert.equal(sanitizeRoutePath('quiz/create?x=1'), '/quiz/create')
  assert.equal(sanitizeRoutePath(''), '/')
})

test('sanitizeClientErrorPayload validates required fields, redacts context, bounds queue size', () => {
  assert.equal(sanitizeClientErrorPayload(null), null)
  assert.equal(sanitizeClientErrorPayload({ route: '/x' }), null)

  const out = sanitizeClientErrorPayload({
    route: '/agent/12?join=secret-token',
    workspace: 'pitch-collector',
    entityId: 'match-99',
    severity: 'warning',
    message: 'Cannot read property foo',
    componentStack: 'at PitchCollector',
    stackTrace: 'Error: boom Bearer secret-jwt',
    offlineQueueSize: 7.9,
    context: { email: 'user@example.com', safeKey: 'ok' },
  })
  assert.ok(out)
  assert.equal(out.layer, 'client-crash')
  assert.equal(out.severity, 'warning')
  assert.equal(out.route, '/agent/12')
  assert.equal(out.entityId, 'match-99')
  assert.equal(out.pendingQueueSize, 7)
  assert.equal(out.offlineQueueSize, 7)
  assert.equal(out.stackTrace.includes('secret-jwt'), false)
  assert.equal(out.stackTrace.includes('Bearer [REDACTED]'), true)
  assert.equal(out.context.email, '[REDACTED]')
  assert.equal(out.context.safeKey, 'ok')
})

test('buildHealthPayload returns exact spec schema and isSlowRequest enforces 250ms SLO', () => {
  const ok = buildHealthPayload({
    dbOk: true,
    latencyMs: 14.4,
    uptimeSeconds: 8420.9,
    nowIso: '2026-12-24T14:30:00.000Z',
  })
  assert.deepEqual(ok, {
    status: 'ok',
    db: 'connected',
    latencyMs: 14,
    uptimeSeconds: 8420,
    timestamp: '2026-12-24T14:30:00.000Z',
  })

  const bad = buildHealthPayload({ dbOk: false, latencyMs: 3001, uptimeSeconds: 10 })
  assert.equal(bad.status, 'degraded')
  assert.equal(bad.db, 'disconnected')

  assert.equal(isSlowRequest(250), false)
  assert.equal(isSlowRequest(251), true)
})
