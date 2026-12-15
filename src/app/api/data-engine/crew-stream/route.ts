/* eslint-disable @typescript-eslint/no-explicit-any */
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { subscribeDataEngineEvents, type DataEngineDomainEvent } from '@/lib/dataEngine/resilience'
import { getScopedMatchesWhere } from '@/lib/dataEngine/scope'

export const dynamic = 'force-dynamic'

const SCOPE_REFRESH_COOLDOWN_MS = 2_000

export async function GET(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isAgent(user)) return jsonError('Agent role required.', 403)

    const admin = isEditorOrAdmin(user)

    const loadAllowedMatchIds = async (): Promise<Set<string>> => {
      const where = await getScopedMatchesWhere(payload, user)
      const res = await payload
        .find({
          collection: 'agent-matches',
          where: where as any,
          limit: 500,
          depth: 0,
          overrideAccess: true,
        })
        .catch(() => ({ docs: [] }))
      return new Set((res.docs as any[]).map((m) => String(m.id)))
    }

    let allowedIds: Set<string> | null = admin ? null : await loadAllowedMatchIds()
    let lastRefreshAt = Date.now()
    let refreshing: Promise<void> | null = null

    const encoder = new TextEncoder()
    let cleanup: (() => void) | null = null

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const send = (eventName: string, data: unknown) => {
          try {
            controller.enqueue(
              encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`),
            )
          } catch {
            // stream closed
          }
        }

        send('ready', { connectedAt: new Date().toISOString() })

        const unsub = subscribeDataEngineEvents('*', (ev: DataEngineDomainEvent) => {
          const mid = String(ev.matchId)
          if (!allowedIds || allowedIds.has(mid)) {
            send(ev.topic, ev)
            return
          }
          // Dynamically re-check newly created/assigned matches without forcing SSE reconnect
          const now = Date.now()
          if (now - lastRefreshAt < SCOPE_REFRESH_COOLDOWN_MS) return
          if (!refreshing) {
            lastRefreshAt = now
            refreshing = loadAllowedMatchIds()
              .then((nextSet) => {
                allowedIds = nextSet
                if (nextSet.has(mid)) send(ev.topic, ev)
              })
              .catch(() => undefined)
              .finally(() => {
                refreshing = null
              })
          }
        })

        const heartbeat = setInterval(() => {
          send('ping', { ts: Date.now() })
        }, 20_000)

        cleanup = () => {
          clearInterval(heartbeat)
          unsub()
        }

        req.signal.addEventListener('abort', () => {
          cleanup?.()
          try {
            controller.close()
          } catch {
            // ignore
          }
        })
      },
      cancel() {
        cleanup?.()
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to open crew stream.'
    logDataEngine('error', 'crew_stream.failed', { requestId, error: message })
    return jsonError(message, 500)
  }
}
