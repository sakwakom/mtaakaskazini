import assert from 'node:assert/strict'
import test from 'node:test'
import {
  aggregateRowsToCounts,
  aggregateRowsToCsv,
  getTargetPagePath,
  isValidCustomChartPath,
  sanitizeFiltersRecord,
  validatePushChartInput,
} from './matrixCharts'

test('aggregateRowsToCounts groups by chosen field, resolves objects, and sorts descending', () => {
  const rows = [
    { status: 'finished', competition: { name: 'KPL' } },
    { status: 'scheduled', competition: { name: 'NSL' } },
    { status: 'finished', competition: { name: 'KPL' } },
    { status: 'in-progress', competition: { name: 'KPL' } },
    { status: '', competition: { name: 'FKF Cup' } },
  ]
  const byComp = aggregateRowsToCounts(rows, 'competition')
  assert.deepEqual(byComp, [
    { label: 'KPL', count: 3 },
    { label: 'FKF Cup', count: 1 },
    { label: 'NSL', count: 1 },
  ])

  const byStatus = aggregateRowsToCounts(rows, 'status')
  assert.equal(byStatus[0].label, 'finished')
  assert.equal(byStatus[0].count, 2)
})

test('aggregateRowsToCsv escapes CSV formula injection prefixes and quotes commas', () => {
  const csv = aggregateRowsToCsv(
    [
      { label: '=SUM(A1:A2)' },
      { label: '+cmd|calc' },
      { label: '-10' },
      { label: '@evil' },
      { label: 'Nairobi, Kenya' },
    ],
    { groupBy: 'label', categoryLabel: 'Label', valueLabel: 'Count' },
  )
  const lines = csv.split('\n')
  assert.equal(lines[0], 'Label,Count')
  assert.ok(lines.some((l) => l === "'=SUM(A1:A2),1"))
  assert.ok(lines.some((l) => l === "'+cmd|calc,1"))
  assert.ok(lines.some((l) => l === "'-10,1"))
  assert.ok(lines.some((l) => l === "'@evil,1"))
  assert.ok(lines.some((l) => l === '"Nairobi, Kenya",1'))
})

test('isValidCustomChartPath accepts safe public paths and blocks unsafe or internal prefixes', () => {
  assert.equal(isValidCustomChartPath('/sports/football'), true)
  assert.equal(isValidCustomChartPath('/data-trove/from-our-past'), true)
  assert.equal(isValidCustomChartPath('//evil.com/path'), false)
  assert.equal(isValidCustomChartPath('https://evil.com'), false)
  assert.equal(isValidCustomChartPath('/../secret'), false)
  assert.equal(isValidCustomChartPath('/Kaskazini/collections/users'), false)
  assert.equal(isValidCustomChartPath('/kaskazini'), false)
  assert.equal(isValidCustomChartPath('/admin-dashboard/matrix'), false)
  assert.equal(isValidCustomChartPath('/api/users'), false)
  assert.equal(isValidCustomChartPath('/agent/invite/123'), false)
  assert.equal(isValidCustomChartPath('/login'), false)
  assert.equal(isValidCustomChartPath('/cron/livescore'), false)
  assert.equal(isValidCustomChartPath('/sports bad path'), false)
})

test('getTargetPagePath resolves built-in routes and strips query strings from custom paths', () => {
  assert.equal(getTargetPagePath('home'), '/')
  assert.equal(getTargetPagePath('jobs-analysis'), '/jobs/analysis')
  assert.equal(getTargetPagePath('custom', '/features/2026?preview=1'), '/features/2026')
  assert.equal(getTargetPagePath('custom', ''), '/')
})

test('sanitizeFiltersRecord drops empty values and invalid keys', () => {
  assert.deepEqual(
    sanitizeFiltersRecord({
      status: ' finished ',
      'bad key!': 'x',
      empty: '   ',
      nonString: 42,
      'competition.slug': 'kpl',
    }),
    { status: 'finished', 'competition.slug': 'kpl' },
  )
})

test('validatePushChartInput blocks live mode on sensitive entities and validates required fields', () => {
  for (const sensitive of ['users', 'agent-invites', 'credit-seat-ledger', 'subscribers']) {
    const res = validatePushChartInput({
      title: 'Sensitive Live Chart',
      chartType: 'bar',
      targetPage: 'home',
      slotPosition: 'middle',
      dataMode: 'live',
      sourceEntity: sensitive,
      chartData: 'Label,Count\nA,1',
    })
    assert.equal(res.ok, false, `expected live mode to be blocked for ${sensitive}`)
  }

  const badCustom = validatePushChartInput({
    title: 'Bad Path Chart',
    chartType: 'bar',
    targetPage: 'custom',
    customPath: '/api/secret',
    dataMode: 'snapshot',
    sourceEntity: 'matches',
    chartData: 'Label,Count\nA,1',
  })
  assert.equal(badCustom.ok, false)

  const badCsv = validatePushChartInput({
    title: 'Single Line CSV',
    chartType: 'bar',
    targetPage: 'sports',
    dataMode: 'snapshot',
    sourceEntity: 'matches',
    chartData: 'Label,Count',
  })
  assert.equal(badCsv.ok, false)

  const ok = validatePushChartInput({
    title: 'Matches by Status',
    chartType: 'doughnut',
    targetPage: 'sports',
    slotPosition: 'top',
    sortOrder: 10,
    dataMode: 'live',
    sourceEntity: 'matches',
    groupBy: 'status',
    filters: { season: '2025' },
    chartData: 'Status,Count\nFinished,12\nScheduled,5',
  })
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.equal(ok.data.dataMode, 'live')
    assert.equal(ok.data.liveQueryConfig?.groupBy, 'status')
    assert.deepEqual(ok.data.liveQueryConfig?.filters, { season: '2025' })
    assert.equal(ok.data.sortOrder, 10)
    assert.equal(ok.data.isPublished, true)
  }
})
