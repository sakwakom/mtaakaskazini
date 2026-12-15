import { revalidatePath, revalidateTag } from 'next/cache'
import { logDataEngine } from './logger'

export function revalidateMatchCaches(opts: {
  agentMatchId: string | number
  promotedMatchId?: string | number | null
}): void {
  const paths = [`/agent/${opts.agentMatchId}`, '/livescores', '/livescores/calendar']
  const tags = [`agent-match-${opts.agentMatchId}`]
  if (opts.promotedMatchId != null) {
    paths.push(`/match/${opts.promotedMatchId}`)
    tags.push(`match-${opts.promotedMatchId}`)
  }

  for (const p of paths) {
    try {
      revalidatePath(p)
    } catch (err: any) {
      const msg = String(err?.message ?? '')
      if (!msg.includes('static generation store') && !msg.includes('revalidatePath')) {
        logDataEngine('warn', 'revalidatePath', { path: p, error: msg })
      }
    }
  }

  for (const t of tags) {
    try {
      revalidateTag(t)
    } catch (err: any) {
      const msg = String(err?.message ?? '')
      if (!msg.includes('static generation store') && !msg.includes('revalidateTag')) {
        logDataEngine('warn', 'revalidateTag', { tag: t, error: msg })
      }
    }
  }
}
