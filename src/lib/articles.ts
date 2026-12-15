/* eslint-disable @typescript-eslint/no-explicit-any */
import fs from 'node:fs'
import net from 'node:net'
import { getPayload } from 'payload'
import type { Payload, Where } from 'payload'
import config from '@payload-config'

const globalForMock = globalThis as unknown as {
  __aiStudioMockPayload?: Promise<Payload>
  __aiStudioMockWarned?: boolean
  __aiStudioRealPayload?: Promise<Payload>
}

async function isDatabaseReachable(dbUrl: string): Promise<boolean> {
  const trimmed = dbUrl.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    const socketDir = parsed.searchParams.get('host')
    if (socketDir && socketDir.startsWith('/')) {
      const port = parsed.port || '5432'
      const socketPath = `${socketDir.replace(/\/$/, '')}/.s.PGSQL.${port}`
      if (!fs.existsSync(socketPath) && !fs.existsSync(socketDir)) return false
      return await new Promise<boolean>((resolve) => {
        const sock = net.createConnection({ path: fs.existsSync(socketPath) ? socketPath : socketDir })
        const timer = setTimeout(() => {
          sock.destroy()
          resolve(false)
        }, 1500)
        sock.once('connect', () => {
          clearTimeout(timer)
          sock.destroy()
          resolve(true)
        })
        sock.once('error', () => {
          clearTimeout(timer)
          sock.destroy()
          resolve(false)
        })
      })
    }

    const host = parsed.hostname || '127.0.0.1'
    const port = Number(parsed.port) || 5432
    return await new Promise<boolean>((resolve) => {
      const sock = net.createConnection({ host, port })
      const timer = setTimeout(() => {
        sock.destroy()
        resolve(false)
      }, 1500)
      sock.once('connect', () => {
        clearTimeout(timer)
        sock.destroy()
        resolve(true)
      })
      sock.once('error', () => {
        clearTimeout(timer)
        sock.destroy()
        resolve(false)
      })
    })
  } catch {
    return false
  }
}

function getNestedValue(obj: any, path: string): any {
  if (!obj || typeof obj !== 'object') return undefined
  if (path in obj) return obj[path]
  return path.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj)
}

function matchesCondition(doc: any, where?: Where): boolean {
  if (!where || typeof where !== 'object') return true
  if (Array.isArray((where as any).and)) {
    return (where as any).and.every((sub: Where) => matchesCondition(doc, sub))
  }
  if (Array.isArray((where as any).or)) {
    return (where as any).or.some((sub: Where) => matchesCondition(doc, sub))
  }
  for (const [field, expr] of Object.entries(where)) {
    if (field === 'and' || field === 'or') continue
    if (!expr || typeof expr !== 'object') continue
    const val = getNestedValue(doc, field)
    const op = expr as Record<string, any>
    if ('equals' in op && String(val ?? '') !== String(op.equals ?? '')) return false
    if ('not_equals' in op && String(val ?? '') === String(op.not_equals ?? '')) return false
    if ('exists' in op) {
      const exists = val !== undefined && val !== null
      if (Boolean(op.exists) !== exists) return false
    }
    if ('in' in op && Array.isArray(op.in)) {
      if (!op.in.map(String).includes(String(val ?? ''))) return false
    }
    if ('not_in' in op && Array.isArray(op.not_in)) {
      if (op.not_in.map(String).includes(String(val ?? ''))) return false
    }
    if ('contains' in op) {
      if (!String(val ?? '').toLowerCase().includes(String(op.contains ?? '').toLowerCase())) return false
    }
    if ('like' in op) {
      if (!String(val ?? '').toLowerCase().includes(String(op.like ?? '').toLowerCase())) return false
    }
    if ('greater_than' in op && !(val > op.greater_than)) return false
    if ('greater_than_equal' in op && !(val >= op.greater_than_equal)) return false
    if ('less_than' in op && !(val < op.less_than)) return false
    if ('less_than_equal' in op && !(val <= op.less_than_equal)) return false
  }
  return true
}

function sortDocs(docs: any[], sort?: string | string[]): any[] {
  if (!sort) return docs
  const fields = Array.isArray(sort) ? sort : [sort]
  return [...docs].sort((a, b) => {
    for (const raw of fields) {
      const desc = raw.startsWith('-')
      const key = desc ? raw.slice(1) : raw
      const av = getNestedValue(a, key)
      const bv = getNestedValue(b, key)
      if (av === bv) continue
      if (av == null) return desc ? 1 : -1
      if (bv == null) return desc ? -1 : 1
      if (av < bv) return desc ? 1 : -1
      return desc ? -1 : 1
    }
    return 0
  })
}

async function createMockPayload(): Promise<Payload> {
  if (!globalForMock.__aiStudioMockWarned) {
    globalForMock.__aiStudioMockWarned = true
    console.warn('[AI Studio] Database not connected — using in-memory Payload mock')
  }

  const resolvedConfig = await config
  const collectionsStore = new Map<string, any[]>()
  const globalsStore = new Map<string, any>()
  let seqId = 1
  let txSeq = 1

  const getStore = (slug: string): any[] => {
    let list = collectionsStore.get(slug)
    if (!list) {
      list = []
      collectionsStore.set(slug, list)
    }
    return list
  }

  const mock: any = {
    config: resolvedConfig,
    collections: {},
    db: {
      beginTransaction: async () => `mock-tx-${txSeq++}`,
      commitTransaction: async () => {},
      rollbackTransaction: async () => {},
    },
    auth: async () => ({ user: null, permissions: {} }),
    verifyEmail: async () => false,
    login: async () => {
      throw new Error('Authentication requires a connected database.')
    },
    forgotPassword: async () => '',
    resetPassword: async () => {
      throw new Error('Password reset requires a connected database.')
    },
    sendEmail: async () => ({}),
    find: async ({ collection, where, sort, limit = 10, page = 1, pagination = true }: any) => {
      const all = sortDocs(
        getStore(String(collection)).filter((doc) => matchesCondition(doc, where)),
        sort,
      )
      const totalDocs = all.length
      if (pagination === false || limit === 0) {
        return {
          docs: all,
          totalDocs,
          limit: totalDocs || 10,
          totalPages: 1,
          page: 1,
          pagingCounter: 1,
          hasPrevPage: false,
          hasNextPage: false,
          prevPage: null,
          nextPage: null,
        }
      }
      const safeLimit = Math.max(1, Number(limit) || 10)
      const safePage = Math.max(1, Number(page) || 1)
      const start = (safePage - 1) * safeLimit
      const docs = all.slice(start, start + safeLimit)
      const totalPages = Math.max(1, Math.ceil(totalDocs / safeLimit))
      return {
        docs,
        totalDocs,
        limit: safeLimit,
        totalPages,
        page: safePage,
        pagingCounter: start + 1,
        hasPrevPage: safePage > 1,
        hasNextPage: safePage < totalPages,
        prevPage: safePage > 1 ? safePage - 1 : null,
        nextPage: safePage < totalPages ? safePage + 1 : null,
      }
    },
    findByID: async ({ collection, id }: any) => {
      const list = getStore(String(collection))
      return list.find((d) => String(d.id) === String(id)) ?? null
    },
    count: async ({ collection, where }: any) => {
      const list = getStore(String(collection)).filter((doc) => matchesCondition(doc, where))
      return { totalDocs: list.length }
    },
    create: async ({ collection, data }: any) => {
      const list = getStore(String(collection))
      const now = new Date().toISOString()
      const doc = {
        id: seqId++,
        ...data,
        createdAt: data?.createdAt ?? now,
        updatedAt: data?.updatedAt ?? now,
      }
      list.push(doc)
      return doc
    },
    update: async ({ collection, id, where, data }: any) => {
      const list = getStore(String(collection))
      const now = new Date().toISOString()
      if (id !== undefined) {
        const idx = list.findIndex((d) => String(d.id) === String(id))
        if (idx === -1) return null
        list[idx] = { ...list[idx], ...data, updatedAt: now }
        return list[idx]
      }
      const updated: any[] = []
      for (let i = 0; i < list.length; i++) {
        if (matchesCondition(list[i], where)) {
          list[i] = { ...list[i], ...data, updatedAt: now }
          updated.push(list[i])
        }
      }
      return { docs: updated, errors: [] }
    },
    delete: async ({ collection, id, where }: any) => {
      const list = getStore(String(collection))
      if (id !== undefined) {
        const idx = list.findIndex((d) => String(d.id) === String(id))
        if (idx === -1) return null
        const [removed] = list.splice(idx, 1)
        return removed
      }
      const removed: any[] = []
      for (let i = list.length - 1; i >= 0; i--) {
        if (matchesCondition(list[i], where)) {
          removed.push(list[i])
          list.splice(i, 1)
        }
      }
      return { docs: removed, errors: [] }
    },
    findGlobal: async ({ slug }: any) => {
      return globalsStore.get(String(slug)) ?? {}
    },
    updateGlobal: async ({ slug, data }: any) => {
      const next = { ...(globalsStore.get(String(slug)) ?? {}), ...data, updatedAt: new Date().toISOString() }
      globalsStore.set(String(slug), next)
      return next
    },
  }

  return mock as Payload
}

export const getPayloadClient = async (): Promise<Payload> => {
  const dbUrl = (process.env.DATABASE_URL || '').trim()
  if (!dbUrl) {
    if (!globalForMock.__aiStudioMockPayload) {
      globalForMock.__aiStudioMockPayload = createMockPayload()
    }
    return globalForMock.__aiStudioMockPayload
  }

  if (globalForMock.__aiStudioRealPayload) {
    return globalForMock.__aiStudioRealPayload
  }

  const reachable = await isDatabaseReachable(dbUrl)
  if (!reachable) {
    if (!globalForMock.__aiStudioMockPayload) {
      globalForMock.__aiStudioMockPayload = createMockPayload()
    }
    return globalForMock.__aiStudioMockPayload
  }

  try {
    globalForMock.__aiStudioRealPayload = getPayload({ config })
    return await globalForMock.__aiStudioRealPayload
  } catch (err) {
    globalForMock.__aiStudioRealPayload = undefined
    console.warn('[AI Studio] Database connection failed — falling back to in-memory Payload mock:', err)
    if (!globalForMock.__aiStudioMockPayload) {
      globalForMock.__aiStudioMockPayload = createMockPayload()
    }
    return globalForMock.__aiStudioMockPayload
  }
}

// Only live articles: published, and the publish date has passed
export const publishedWhere = (extra: Where[] = []): Where => ({
  and: [
    { status: { equals: 'published' } },
    { publishedAt: { less_than_equal: new Date().toISOString() } },
    ...extra,
  ],
})