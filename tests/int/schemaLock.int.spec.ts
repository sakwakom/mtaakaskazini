/**
 * Fails when a field or collection that existed when the lock was written is gone from the code.
 * Regenerate on purpose (after you really removed something):
 *   $env:UPDATE_SCHEMA_LOCK = '1' ; npx vitest run tests/int/schemaLock.int.spec.ts ; Remove-Item Env:UPDATE_SCHEMA_LOCK
 */
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import config from '../../src/payload.config'
import { snapshot, diffLock, type Lock } from '../../src/lib/schemaLock'

const LOCK = join(process.cwd(), 'schema.lock.json')

describe('schema lock', () => {
  it('no locked field or collection has disappeared from the code', async () => {
    const current = snapshot(await config)
    if (process.env.UPDATE_SCHEMA_LOCK === '1') {
      writeFileSync(LOCK, JSON.stringify(current, null, 2) + '\n')
      console.log('schema.lock.json written')
      return
    }
    if (!existsSync(LOCK)) {
      console.warn('schema.lock.json is missing: generate it now (see the comment at the top of this file).')
      return
    }
    const { missing, added } = diffLock(JSON.parse(readFileSync(LOCK, 'utf8')) as Lock, current)
    if (added.length) console.warn(`${added.length} new field(s) not in the lock yet (fine, regenerate when convenient)`)
    expect(missing).toEqual([])
  })
})
