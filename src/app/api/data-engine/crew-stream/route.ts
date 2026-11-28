/* eslint-disable @typescript-eslint/no-explicit-any */
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { subscribeDataEngineEvents, type DataEngineDomainEvent } from '@/lib/dataEngine/resilience'
import { getScopedMatchesWhere } from '@/lib/dataEngine/scope'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isAgent(user)) return jsonError('Agent role required.', 403)

  const admin = isEditorOrAdmin(user)
  let allowedIds: Set<string> | null = null
  if (!admin) {
    const where = await getScopedMatchesWhere(payload, user)
    const res = await payload
      .find({
        collection: 'agent-matches',
        where: where as any,
        limit: 200,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => ({ docs: [] }))
    allowedIds = new Set((res.docs as any[]).map((m) => String(m.id)))
  }

  const encoder = new TextEncoder()
  let cleanup: (() => void) | null = null

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (eventName: string, data: unknown) => {
        try {
          controller.enqueue(encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`))
        } catch {
          // stream closed
        }
      }

      send('ready', { connectedAt: new Date().toISOString() })

      const unsub = subscribeDataEngineEvents('*', (ev: DataEngineDomainEvent) => {
        if (allowedIds && !allowedIds.has(String(ev.matchId))) return
        send(ev.topic, ev)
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
}
