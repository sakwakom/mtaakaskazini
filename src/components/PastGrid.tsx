/**
 * PastGrid.tsx (client component)
 * The From Our Past grid. Each card shows a preview, the title, category and source. Clicking a
 * card opens the full interactive chart in a pop-up; Escape, the Close button or a click outside
 * closes it. The previews and full charts are drawn on the server and passed in.
 */
'use client'
import { useEffect, useState, type ReactNode } from 'react'

export type PastItem = {
  id: number
  title: string
  category: string
  source: string | null
  thumb: ReactNode
  full: ReactNode
}

export function PastGrid({ items }: { items: PastItem[] }) {
  const [open, setOpen] = useState<number | null>(null)

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  const current = items.find((i) => i.id === open)

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <button
            key={i.id}
            onClick={() => setOpen(i.id)}
            aria-haspopup="dialog"
            className="border border-transparent p-2 text-left hover:border-ink"
          >
            {i.thumb}
            <p className="kicker mt-2 text-neutral-500">{i.category}</p>
            <p className="headline text-xl">{i.title}</p>
            {i.source && <p className="kicker text-neutral-500">Source: {i.source}</p>}
          </button>
        ))}
      </div>

      {current && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-4"
          onClick={() => setOpen(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={current.title}
            className="mx-auto max-w-4xl bg-white p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              autoFocus
              onClick={() => setOpen(null)}
              className="kicker mb-2 ml-auto block border border-ink px-3 py-2 hover:bg-ink hover:text-white"
            >
              Close
            </button>
            {current.full}
          </div>
        </div>
      )}
    </>
  )
}
