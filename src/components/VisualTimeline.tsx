/**
 * VisualTimeline.tsx (client component)
 * A vertical timeline. Readers tap an event to expand its text and image.
 */
'use client'
import { useState } from 'react'

export type TimelineEvent = {
  date: string
  title: string
  body?: string | null
  image?: string | null
}

export function VisualTimeline({ events }: { events: TimelineEvent[] }) {
  const [open, setOpen] = useState(0)

  return (
    <ol className="border-l-2 border-ink pl-6">
      {events.map((e, i) => (
        <li key={i} className="relative mb-5">
          <span
            aria-hidden="true"
            className={`absolute top-1.5 -left-[33px] h-4 w-4 rounded-full border-2 border-ink ${open === i ? 'bg-accent' : 'bg-white'}`}
          />
          <button
            onClick={() => setOpen(open === i ? -1 : i)}
            aria-expanded={open === i}
            className="w-full text-left"
          >
            <span className="kicker block text-neutral-500">{e.date}</span>
            <span className="headline block text-xl">{e.title}</span>
          </button>
          {open === i && (
            <div className="mt-2">
              {e.body && <p className="whitespace-pre-wrap text-neutral-800">{e.body}</p>}
              {e.image && (
                <img src={e.image} alt="" className="mt-3 max-h-80 w-full object-cover" />
              )}
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}
