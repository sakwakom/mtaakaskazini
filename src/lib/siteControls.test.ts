import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_SITE_CONTROLS,
  NAV_CONTROLS,
  PAGE_CONTROLS,
  SECTION_CONTROLS,
  getPageRevalidatePaths,
  isNavEnabled,
  isPageEnabled,
  isPathEnabled,
  isProtectedPath,
  isSectionEnabled,
  normalizeSiteControls,
  sanitizeSiteControlsPayload,
} from './siteControls'

test('defaults enable every page, nav item, and section with banner off', () => {
  const s = normalizeSiteControls(null)
  for (const p of PAGE_CONTROLS) assert.equal(isPageEnabled(s, p.key), true)
  for (const n of NAV_CONTROLS) assert.equal(isNavEnabled(s, n.key), true)
  for (const sec of SECTION_CONTROLS) assert.equal(isSectionEnabled(s, sec.key), true)
  assert.equal(s.maintenanceBannerEnabled, false)
  assert.equal(s.maintenanceBannerText, '')
})

test('protected admin, auth, API, health, and cron routes cannot be disabled', () => {
  const protectedSamples = [
    '/Kaskazini',
    '/Kaskazini/collections/articles',
    '/kaskazini/login',
    '/admin-dashboard',
    '/admin-dashboard/site-controls',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/readyz',
    '/healthz',
    '/api/admin-dashboard/site-controls',
    '/agent/invite/abc',
    '/cron/livescore',
  ]
  for (const p of protectedSamples) {
    assert.equal(isProtectedPath(p), true, `expected ${p} to be protected`)
  }
  const allOff = normalizeSiteControls({
    pages: Object.fromEntries(PAGE_CONTROLS.map((p) => [p.key, false])),
  })
  for (const p of protectedSamples) {
    assert.equal(isPathEnabled(allOff, p), true, `protected path ${p} must stay enabled`)
  }
  assert.equal(isPathEnabled(allOff, '/quiz'), false)
  assert.equal(isPathEnabled(allOff, '/quiz/create?tab=data'), false)
  assert.equal(isPathEnabled(allOff, '/sports/pata-grao/venues'), false)
  assert.equal(isPathEnabled(allOff, '/sports'), true)
})

test('normalizeSiteControls ignores non-boolean values and keeps defaults', () => {
  const s = normalizeSiteControls({
    pages: { quiz: false, polls: 'yes' },
    nav: { search: false, topUtilityBar: 0 },
    sections: { globalChartsEnabled: false, tickerTape: 'false' },
    maintenanceBannerEnabled: true,
    maintenanceBannerText: 'Scheduled maintenance',
    updatedByName: 'Editor One',
  })
  assert.equal(isPageEnabled(s, 'quiz'), false)
  assert.equal(isPageEnabled(s, 'polls'), true)
  assert.equal(isNavEnabled(s, 'search'), false)
  assert.equal(isNavEnabled(s, 'topUtilityBar'), true)
  assert.equal(isSectionEnabled(s, 'globalChartsEnabled'), false)
  assert.equal(isSectionEnabled(s, 'tickerTape'), true)
  assert.equal(s.maintenanceBannerEnabled, true)
  assert.equal(s.maintenanceBannerText, 'Scheduled maintenance')
  assert.equal(s.updatedByName, 'Editor One')
})

test('sanitizeSiteControlsPayload trims and caps banner text and rejects invalid bodies', () => {
  assert.equal(sanitizeSiteControlsPayload(null).ok, false)
  assert.equal(sanitizeSiteControlsPayload('bad').ok, false)

  const longBanner = `  ${'A'.repeat(300)}  `
  const res = sanitizeSiteControlsPayload({
    pages: { jobs: false },
    nav: { subscribe: false },
    sections: { adHomeTop: false },
    maintenanceBannerEnabled: true,
    maintenanceBannerText: longBanner,
  })
  assert.equal(res.ok, true)
  if (res.ok) {
    assert.equal(res.data.pages.jobs, false)
    assert.equal(res.data.pages.quiz, true)
    assert.equal(res.data.nav.subscribe, false)
    assert.equal(res.data.sections.adHomeTop, false)
    assert.equal(res.data.maintenanceBannerEnabled, true)
    assert.equal(res.data.maintenanceBannerText.length, 240)
  }
})

test('getPageRevalidatePaths includes home and every controlled page route', () => {
  const paths = getPageRevalidatePaths()
  assert.equal(paths[0], '/')
  assert.equal(paths.length, DEFAULT_SITE_CONTROLS ? PAGE_CONTROLS.length + 1 : 0)
  assert.ok(paths.includes('/quiz'))
  assert.ok(paths.includes('/gate-tracker'))
  assert.ok(paths.includes('/sports/pata-grao'))
})
