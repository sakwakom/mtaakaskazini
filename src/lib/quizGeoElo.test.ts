import assert from 'node:assert/strict'
import test from 'node:test'
import {
  aggregateCountyLeaderboard,
  computeCountry1v1Lead,
  computeEloDelta,
  computeQuestProgress,
  formatEloDisplay,
  isEloActive,
  parseGeoHintFromHeaders,
} from './quizGeoElo'

test('parseGeoHintFromHeaders detects Kenya county from edge headers without confirming or leaking IP', () => {
  const headers = new Headers({
    'x-vercel-ip-country': 'KE',
    'x-vercel-ip-city': 'Kisumu',
    'x-forwarded-for': '102.0.0.99',
  })
  const hint = parseGeoHintFromHeaders(headers)
  assert.equal(hint.suggestedCountry, 'Kenya')
  assert.equal(hint.suggestedCounty, 'Kisumu')
  assert.equal(hint.source, 'edge-header')
  assert.equal(hint.confirmed, false)
  assert.equal('ip' in hint, false)
})

test('parseGeoHintFromHeaders maps Kenyan city alias Eldoret -> Uasin Gishu', () => {
  const hint = parseGeoHintFromHeaders({ 'cf-ipcountry': 'KE', 'cf-ipcity': 'Eldoret' })
  assert.equal(hint.suggestedCountry, 'Kenya')
  assert.equal(hint.suggestedCounty, 'Uasin Gishu')
})

test('parseGeoHintFromHeaders ignores unknown XX country and falls back to accept-language', () => {
  const hint = parseGeoHintFromHeaders({
    'cf-ipcountry': 'XX',
    'accept-language': 'en-UG,en;q=0.9',
  })
  assert.equal(hint.suggestedCountry, 'Uganda')
  assert.equal(hint.suggestedCounty, null)
  assert.equal(hint.source, 'accept-language')
  assert.equal(hint.confirmed, false)
})

test('computeEloDelta updates ratings symmetrically for win, loss, and draw', () => {
  const win = computeEloDelta(1200, 1200, 1, 32)
  assert.equal(win.deltaA, 16)
  assert.equal(win.deltaB, -16)
  assert.equal(win.ratingA, 1216)
  assert.equal(win.ratingB, 1184)

  const upset = computeEloDelta(1100, 1300, 1, 32)
  assert.ok(upset.deltaA > 20)
  assert.ok(upset.deltaB < -20)

  const draw = computeEloDelta(1200, 1200, 0.5, 32)
  assert.equal(draw.deltaA, 0)
  assert.equal(draw.deltaB, 0)
})

test('isEloActive and formatEloDisplay respect daily active threshold and provisional status', () => {
  assert.equal(isEloActive(19, 20), false)
  assert.equal(isEloActive(20, 20), true)
  assert.equal(isEloActive(3, 20, true), true)

  const inactive = formatEloDisplay(1250, 2, false)
  assert.equal(inactive.active, false)
  assert.match(inactive.label, /20 daily players/)

  const prov = formatEloDisplay(1240, 3, true)
  assert.equal(prov.active, true)
  assert.equal(prov.provisional, true)
  assert.equal(prov.label, '1240 (prov.)')

  const settled = formatEloDisplay(1320, 12, true)
  assert.equal(settled.provisional, false)
  assert.equal(settled.label, '1320')
})

test('computeCountry1v1Lead determines leading country and detects ties', () => {
  const lead = computeCountry1v1Lead([
    { country: 'Kenya', done: true, score: 80, ms: 12000 },
    { country: 'Uganda', done: true, score: 65, ms: 9000 },
  ])
  assert.equal(lead.leadingCountry, 'Kenya')
  assert.equal(lead.isTie, false)
  assert.equal(lead.distinctCountries, 2)

  const tie = computeCountry1v1Lead([
    { country: 'Kenya', done: true, score: 70, ms: 10000 },
    { country: 'Tanzania', done: true, score: 70, ms: 10000 },
  ])
  assert.equal(tie.leadingCountry, null)
  assert.equal(tie.isTie, true)
})

test('aggregateCountyLeaderboard rolls up strictly by county without exposing individual keys', () => {
  const rows = aggregateCountyLeaderboard([
    { county: 'nairobi county', playerKey: 'p1', score: 80, ms: 10000 },
    { county: 'Nairobi', playerKey: 'p2', score: 60, ms: 12000 },
    { county: 'Kisumu', playerKey: 'p3', score: 90, ms: 8000 },
    { county: 'NotACounty', playerKey: 'p4', score: 999, ms: 1000 },
  ])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].county, 'Nairobi')
  assert.equal(rows[0].totalScore, 140)
  assert.equal(rows[0].avgScore, 70)
  assert.equal(rows[0].playerCount, 2)
  assert.equal(rows[1].county, 'Kisumu')
  assert.equal('playerKey' in rows[0], false)

  const filtered = aggregateCountyLeaderboard(
    [
      { county: 'Nairobi', playerKey: 'p1', score: 80, ms: 10000 },
      { county: 'Nairobi', playerKey: 'p2', score: 60, ms: 12000 },
      { county: 'Kisumu', playerKey: 'p3', score: 90, ms: 8000 },
    ],
    { minPlayersPerCounty: 2 },
  )
  assert.equal(filtered.length, 1)
  assert.equal(filtered[0].county, 'Nairobi')
})

test('computeQuestProgress computes deduplicated completion percentage', () => {
  const p = computeQuestProgress([1, 2, 3, 3, 4], [2, 4, 99])
  assert.deepEqual(p, { completed: 2, total: 4, pct: 50, done: false })

  const done = computeQuestProgress(['a', 'b'], ['a', 'b', 'c'])
  assert.deepEqual(done, { completed: 2, total: 2, pct: 100, done: true })

  const empty = computeQuestProgress([], ['a'])
  assert.deepEqual(empty, { completed: 0, total: 0, pct: 0, done: false })
})
