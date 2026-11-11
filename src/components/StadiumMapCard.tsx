'use client'
/**
 * StadiumMapCard.tsx
 * A small card for one stadium: a pin, the name, the area, a "Show map" button and a link that
 * opens the place in Google Maps. The Google map is only loaded when "Show map" is pressed, so a
 * page with many stadiums stays fast. The map is a plain Google Maps embed searched by name and
 * area (no API key). The server page builds `query` (what to search for) and `href` (the link to
 * open: the stadium's own Google Maps link when it has one, else a Google Maps search).
 */
import { useEffect, useRef, useState } from 'react'

export function StadiumMapCard({
  name,
  place,
  query,
  href,
}: {
  name: string
  place: string
  query: string
  href: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const touched = useRef(false)
  const [near, setNear] = useState(false)
  const [open, setOpen] = useState(false)
  // mount the (collapsed) map only when the card is within about one screen of the viewport
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: '600px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  // open it 5 seconds after it came near, unless the visitor already chose
  useEffect(() => {
    if (!near) return
    const t = setTimeout(() => {
      if (!touched.current) setOpen(true)
    }, 5000)
    return () => clearTimeout(t)
  }, [near])
  return (
    <div ref={ref} className="group overflow-hidden rounded-sm border border-rule">
      <div
        className={`overflow-hidden transition-[height] duration-500 ease-out motion-reduce:transition-none ${open ? 'h-48' : 'h-0'}`}
        aria-hidden={!open}
      >
        {near && (
          <iframe
            title={`Map of ${name}`}
            src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`}
            className="h-48 w-full border-0 transition-transform duration-300 ease-out hover:scale-[1.03] motion-reduce:transition-none"
            loading="eager"
            tabIndex={open ? 0 : -1}
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        )}
      </div>
      <div className="flex items-center gap-3 p-3">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5 shrink-0 text-red-600 transition-transform duration-300 group-hover:scale-125 motion-reduce:transition-none"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{name}</p>
          <p className="kicker truncate text-neutral-500">{place}</p>
        </div>
        <button
          type="button"
          onClick={() => { touched.current = true; setNear(true); setOpen((o) => !o) }}
          aria-expanded={open}
          className="shrink-0 rounded-sm bg-accent/10 px-3 py-1.5 text-sm font-bold text-accent transition-colors hover:bg-accent/20"
        >
          {open ? 'Hide map' : 'Show map'}
        </button>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${name} in Google Maps`}
          className="shrink-0 rounded-sm p-2 text-accent transition-colors hover:bg-accent/10"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
        </a>
      </div>
    </div>
  )
}
