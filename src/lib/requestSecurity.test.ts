import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isAdminPanelPath, isHiddenDotfilePath } from './requestSecurity'

describe('requestSecurity', () => {
  it('blocks hidden dot-files and dot-directories while allowing /.well-known/', () => {
    assert.equal(isHiddenDotfilePath('/.env'), true)
    assert.equal(isHiddenDotfilePath('/.env.production'), true)
    assert.equal(isHiddenDotfilePath('/.git/config'), true)
    assert.equal(isHiddenDotfilePath('/.htaccess'), true)
    assert.equal(isHiddenDotfilePath('/api/.secret'), true)
    assert.equal(isHiddenDotfilePath('/%2eenv'), true)
    assert.equal(isHiddenDotfilePath('/%2egit/HEAD'), true)
    assert.equal(isHiddenDotfilePath('/.well-known/security.txt'), false)
    assert.equal(isHiddenDotfilePath('/.well-known/acme-challenge/abc'), false)
    assert.equal(isHiddenDotfilePath('/'), false)
    assert.equal(isHiddenDotfilePath('/article/kenya-cup-2026'), false)
    assert.equal(isHiddenDotfilePath('/favicon.ico'), false)
    assert.equal(isHiddenDotfilePath('/robots.txt'), false)
  })

  it('matches the custom admin panel route strictly', () => {
    assert.equal(isAdminPanelPath('/Kaskazini'), true)
    assert.equal(isAdminPanelPath('/Kaskazini/login'), true)
    assert.equal(isAdminPanelPath('/Kaskazini/collections/users'), true)
    assert.equal(isAdminPanelPath('/Kaskazini-news'), false)
    assert.equal(isAdminPanelPath('/kaskazini'), false)
    assert.equal(isAdminPanelPath('/livescores'), false)
  })
})
