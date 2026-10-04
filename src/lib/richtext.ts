/**
 * richtext.ts
 * Helper for article bodies. collectBlockVisualIds() scans the rich text for
 * "Data visual" blocks and returns the ids of the visuals they use, so the page can
 * load them in one query before rendering.
 */
type LexNode = { type?: string; fields?: Record<string, unknown>; children?: LexNode[] }

export function collectBlockVisualIds(content: unknown): number[] {
  const ids = new Set<number>()

  const walk = (n?: LexNode) => {
    if (!n) return
    if (n.type === 'block' && n.fields?.blockType === 'visual') {
      const v = n.fields.visual
      const raw = typeof v === 'object' && v !== null ? (v as { id?: unknown }).id : v
      const id = Number(raw)
      if (!Number.isNaN(id)) ids.add(id)
    }
    n.children?.forEach(walk)
  }

  walk((content as { root?: LexNode } | null)?.root)
  return [...ids]
}
