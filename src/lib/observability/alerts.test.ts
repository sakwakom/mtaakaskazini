import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAlertKey,
  checkAndRecordCooldown,
  escapeHtml,
  normalizeAlertSeverity,
  parseEnvAlertEmails,
  resolveAlertRecipients,
  resolveCooldownMs,
  severityRank,
} from './alerts'

test('severityRank and normalizeAlertSeverity map all severities consistently', () => {
  assert.equal(severityRank('info'), 0)
  assert.equal(severityRank('warning'), 1)
  assert.equal(severityRank('soft-warning'), 1)
  assert.equal(severityRank('error'), 2)
  assert.equal(severityRank('hard-refusal'), 2)
  assert.equal(severityRank('critical'), 3)

  assert.equal(normalizeAlertSeverity('critical'), 'critical')
  assert.equal(normalizeAlertSeverity('soft-warning'), 'warning')
  assert.equal(normalizeAlertSeverity('warning'), 'warning')
  assert.equal(normalizeAlertSeverity('hard-refusal'), 'error')
  assert.equal(normalizeAlertSeverity('error'), 'error')
})

test('parseEnvAlertEmails trims, lowercases, deduplicates, and skips invalid entries', () => {
  const parsed = parseEnvAlertEmails(' Admin@Example.com, invalid, ops@example.com, admin@example.com , ')
  assert.deepEqual(parsed, [
    { email: 'admin@example.com', minSeverity: 'error', active: true },
    { email: 'ops@example.com', minSeverity: 'error', active: true },
  ])
  assert.deepEqual(parseEnvAlertEmails(''), [])
  assert.deepEqual(parseEnvAlertEmails(undefined), [])
})

test('resolveAlertRecipients honors master toggle, active flag, minSeverity, and env fallback', () => {
  const envFallback = 'fallback@example.com, ops@example.com'

  // Empty settings falls back to ADMIN_ALERT_EMAILS with default minSeverity=error
  assert.deepEqual(resolveAlertRecipients(null, 'error', envFallback), [
    'fallback@example.com',
    'ops@example.com',
  ])
  assert.deepEqual(resolveAlertRecipients(null, 'warning', envFallback), [])

  // Master toggle mutes everyone even with valid recipients & env fallback
  assert.deepEqual(
    resolveAlertRecipients(
      {
        emailAlertsEnabled: false,
        alertRecipients: [{ email: 'lead@example.com', minSeverity: 'warning', active: true }],
      },
      'critical',
      envFallback,
    ),
    [],
  )

  // Configured list overrides env fallback and filters by active + minSeverity + dedupe
  const settings = {
    emailAlertsEnabled: true,
    alertRecipients: [
      { email: 'Crit@Example.com', minSeverity: 'critical', active: true },
      { email: 'err@example.com', minSeverity: 'error', active: true },
      { email: 'warn@example.com', minSeverity: 'warning', active: true },
      { email: 'paused@example.com', minSeverity: 'warning', active: false },
      { email: 'ERR@example.com', minSeverity: 'error', active: true },
      { email: 'not-an-email', minSeverity: 'warning', active: true },
    ],
  }

  assert.deepEqual(resolveAlertRecipients(settings, 'warning', envFallback), ['warn@example.com'])
  assert.deepEqual(resolveAlertRecipients(settings, 'error', envFallback), [
    'err@example.com',
    'warn@example.com',
  ])
  assert.deepEqual(resolveAlertRecipients(settings, 'critical', envFallback), [
    'crit@example.com',
    'err@example.com',
    'warn@example.com',
  ])
})

test('resolveCooldownMs defaults to 15 minutes and clamps between 1 and 1440', () => {
  assert.equal(resolveCooldownMs(undefined), 15 * 60_000)
  assert.equal(resolveCooldownMs(0), 15 * 60_000)
  assert.equal(resolveCooldownMs(-5), 15 * 60_000)
  assert.equal(resolveCooldownMs(0.4), 1 * 60_000)
  assert.equal(resolveCooldownMs(30), 30 * 60_000)
  assert.equal(resolveCooldownMs(9999), 1440 * 60_000)
})

test('buildAlertKey strips query strings and caps message length', () => {
  const key = buildAlertKey('sync-worker', '/api/events?token=secret', 'a'.repeat(200))
  assert.equal(key.includes('token='), false)
  assert.equal(key.startsWith('sync-worker|/api/events|'), true)
  assert.equal(key.split('|')[2].length, 120)
})

test('checkAndRecordCooldown deduplicates within window, allows after window, and evicts oldest', () => {
  const map = new Map<string, number>()
  assert.equal(checkAndRecordCooldown(map, 'k1', 1000, 100, 2), true)
  assert.equal(checkAndRecordCooldown(map, 'k1', 1000, 500, 2), false)
  assert.equal(checkAndRecordCooldown(map, 'k1', 1000, 1100, 2), true)

  // Evicts oldest active entry once maxEntries reached
  assert.equal(checkAndRecordCooldown(map, 'k2', 1000, 1200, 2), true)
  assert.equal(checkAndRecordCooldown(map, 'k3', 1000, 1300, 2), true)
  assert.equal(map.size, 2)
  assert.equal(map.has('k1'), false)
  assert.equal(map.has('k2'), true)
  assert.equal(map.has('k3'), true)
})

test('escapeHtml neutralizes HTML special characters in alert email bodies', () => {
  assert.equal(
    escapeHtml(`<script>alert("x'&")</script>`),
    '&lt;script&gt;alert(&quot;x&#39;&amp;&quot;)&lt;/script&gt;',
  )
})
