import { describe, expect, it } from 'vitest'
import { usersCreate, usersDelete, usersUnlock, usersUpdate } from '../../src/access/userAccess'

const admin = { id: 1, role: 'admin', roles: ['admin'] }
const reader = { id: 2, role: 'reader', roles: ['reader'] }
const run = (fn: unknown, user: unknown) =>
  (fn as (a: { req: { user: unknown } }) => unknown)({ req: { user } })

describe('Users collection access', () => {
  it('only admins create, delete and unlock accounts', () => {
    for (const fn of [usersCreate, usersDelete, usersUnlock]) {
      expect(run(fn, admin)).toBe(true)
      expect(run(fn, reader)).toBe(false)
      expect(run(fn, null)).toBe(false)
    }
  })

  it('a signed-in user can update only their own record, an admin anyone', () => {
    expect(run(usersUpdate, admin)).toBe(true)
    expect(run(usersUpdate, reader)).toEqual({ id: { equals: 2 } })
    expect(run(usersUpdate, null)).toBe(false)
  })

  it('accessLock: every collection and global defines explicit access operations (no Payload default)', async () => {
    const { default: configPromise } = await import('../../src/payload.config')
    const cfg = await configPromise
    const missing: string[] = []

    for (const c of cfg.collections ?? []) {
      const a = c.access as Record<string, unknown> | undefined
      for (const op of ['read', 'create', 'update', 'delete']) {
        if (typeof a?.[op] !== 'function') missing.push(`collection:${c.slug}.${op}`)
      }
    }
    for (const g of cfg.globals ?? []) {
      const a = g.access as Record<string, unknown> | undefined
      for (const op of ['read', 'update']) {
        if (typeof a?.[op] !== 'function') missing.push(`global:${g.slug}.${op}`)
      }
    }
    expect(missing).toEqual([])
  })
})
