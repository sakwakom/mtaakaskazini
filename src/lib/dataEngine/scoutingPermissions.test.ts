import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canCommercialUserViewMinorStats,
  isValidBrandHttpsUrl,
  resolveScoutingCapabilities,
  sanitizeBrandHandle,
  validateBrandLogoMeta,
} from './scoutingPermissions'

test('resolveScoutingCapabilities enforces tier defaults and honors live global checkbox overrides', () => {
  const freeCaps = resolveScoutingCapabilities({ role: 'reader', roles: ['player-scout'], scoutingTier: 'free' })
  assert.equal(freeCaps.coBrandCards, false)
  assert.equal(freeCaps.sideBySideCompare, false)
  assert.equal(freeCaps.monthlyExportLimit, 5)

  const overridden = resolveScoutingCapabilities(
    { role: 'reader', roles: ['player-scout'], scoutingTier: 'free' },
    { free: { coBrandCards: true, monthlyExportLimit: 12 } },
  )
  assert.equal(overridden.coBrandCards, true)
  assert.equal(overridden.monthlyExportLimit, 12)

  const adminCaps = resolveScoutingCapabilities({ role: 'admin', scoutingTier: 'free' })
  assert.equal(adminCaps.whiteLabelMode, true)
  assert.equal(adminCaps.monthlyExportLimit, 0)
})

test('isValidBrandHttpsUrl and validateBrandLogoMeta reject insecure URLs and oversized/invalid logos', () => {
  assert.equal(isValidBrandHttpsUrl(''), true)
  assert.equal(isValidBrandHttpsUrl('https://acmescouts.co.ke'), true)
  assert.equal(isValidBrandHttpsUrl('http://acmescouts.co.ke'), false)
  assert.equal(isValidBrandHttpsUrl('https://localhost/logo'), false)
  assert.equal(isValidBrandHttpsUrl('javascript:alert(1)'), false)

  assert.equal(validateBrandLogoMeta({ mimeType: 'image/png', filesize: 500_000 }).ok, true)
  assert.equal(validateBrandLogoMeta({ mimeType: 'image/svg+xml', filesize: 1000 }).ok, false)
  assert.equal(validateBrandLogoMeta({ mimeType: 'image/webp', filesize: 2_000_000 }).ok, false)

  assert.equal(sanitizeBrandHandle('@Mwamba Scouts!'), '@MwambaScouts')
})

test('canCommercialUserViewMinorStats blocks unverified paid scouts from viewing protected minors', () => {
  const unverifiedPro = {
    role: 'reader',
    roles: ['player-scout'],
    scoutingTier: 'enterprise',
    verifiedPro: false,
    canViewMinors: true,
    authorizedMinorTeams: [7],
  }
  assert.equal(canCommercialUserViewMinorStats(unverifiedPro, { teamId: 7 }), false)

  const verifiedScoped = { ...unverifiedPro, verifiedPro: true }
  assert.equal(canCommercialUserViewMinorStats(verifiedScoped, { teamId: 7 }), true)
  assert.equal(canCommercialUserViewMinorStats(verifiedScoped, { teamId: 99 }), false)
})
