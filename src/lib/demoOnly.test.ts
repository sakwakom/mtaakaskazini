import test from 'node:test'
import assert from 'node:assert/strict'
import { getDemoOnlyAction, isAllowedDemoPath, isDemoOnlyMode } from './demoOnly'

test('isDemoOnlyMode is strictly opt-in', () => {
  assert.equal(isDemoOnlyMode({}), false)
  assert.equal(isDemoOnlyMode({ DEMO_ONLY_MODE: 'false' }), false)
  assert.equal(isDemoOnlyMode({ DEMO_ONLY_MODE: '1' }), false)
  assert.equal(isDemoOnlyMode({ DEMO_ONLY_MODE: 'true' }), true)
  assert.equal(isDemoOnlyMode({ DEMO_ONLY_MODE: ' TRUE ' }), true)
})

test('demo-only routing allows only /demo routes, redirects /, and blocks everything else', () => {
  assert.equal(getDemoOnlyAction('/'), 'redirect-demo')
  assert.equal(getDemoOnlyAction('/demo'), 'allow')
  assert.equal(getDemoOnlyAction('/demo/football-lineup'), 'allow')
  assert.equal(getDemoOnlyAction('/demo/rugby-pitch'), 'allow')
  assert.equal(getDemoOnlyAction('/demo/rugby-lineup'), 'allow')

  assert.equal(isAllowedDemoPath('/demo2'), false)
  for (const blocked of [
    '/admin',
    '/admin/login',
    '/api/users',
    '/api/media/file/test.png',
    '/agent',
    '/livescores',
    '/articles',
    '/login',
    '/subscribe',
    '/feed.xml',
    '/sitemap.xml',
  ]) {
    assert.equal(getDemoOnlyAction(blocked), 'not-found', `Expected ${blocked} to be blocked`)
  }
})
