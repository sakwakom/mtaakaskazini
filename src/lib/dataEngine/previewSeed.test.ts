import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PREVIEW_AGENT_USER,
  isMockPreviewActive,
  seedMockDataEngine,
} from './previewSeed'

test('isMockPreviewActive returns true only for __isAiStudioMock outside production', () => {
  const env = process.env as Record<string, string | undefined>
  const prevEnv = env.NODE_ENV
  try {
    env.NODE_ENV = 'development'
    assert.equal(isMockPreviewActive({ __isAiStudioMock: true }), true)
    assert.equal(isMockPreviewActive({ __isAiStudioMock: false }), false)
    assert.equal(isMockPreviewActive({}), false)
    assert.equal(isMockPreviewActive(null), false)

    env.NODE_ENV = 'production'
    assert.equal(isMockPreviewActive({ __isAiStudioMock: true }), false)
  } finally {
    env.NODE_ENV = prevEnv
  }
})

test('seedMockDataEngine seeds football and rugby fixtures and ledger idempotently', () => {
  const stores = new Map<string, Record<string, unknown>[]>()
  let seq = 1
  const getStore = (slug: string) => {
    let arr = stores.get(slug)
    if (!arr) {
      arr = []
      stores.set(slug, arr)
    }
    return arr
  }

  seedMockDataEngine(getStore, () => seq++)

  const matches = getStore('agent-matches')
  const ledger = getStore('match-event-ledger')
  const sports = getStore('sports')

  assert.equal(sports.length, 2)
  assert.equal(matches.length, 2)
  assert.equal(matches[0].id, 1)
  assert.equal(matches[0].sportKind, 'football')
  assert.equal((matches[0].homeRoster as unknown[]).length, 14)
  assert.equal(matches[1].id, 2)
  assert.equal(matches[1].sportKind, 'rugby')
  assert.equal((matches[1].homeRoster as unknown[]).length, 17)
  assert.equal(matches[0].createdBy, PREVIEW_AGENT_USER.id)
  assert.ok(ledger.length >= 10)
  assert.ok(
    ledger.some((r) => r.agentMatch === matches[0].id && !r.playerName),
    'football seed includes an unassigned event for Pass-2 naming filter',
  )

  // Calling again does not duplicate
  const prevLedgerLen = ledger.length
  seedMockDataEngine(getStore, () => seq++)
  assert.equal(getStore('agent-matches').length, 2)
  assert.equal(getStore('match-event-ledger').length, prevLedgerLen)
})
