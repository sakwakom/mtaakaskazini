'use client'
/**
 * StadiumMapCard.tsx
 * A small card for one stadium: a pin, the name, the area, a "Show map" button and a link that
 * opens the place in Google Maps. The Google map is only loaded when "Show map" is pressed, so a
 * page with many stadiums stays fast. The map is a plain Google Maps embed searched by name and
 * area (no API key). The server page builds `query` (what to search for) and `href` (the link to
 * open: the stadium's own Google Maps link when it has one, else a Google Maps search).
 */
import { useState } from 'react'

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
  const [open, setOpen] = useState(false)
  return (
    <div className="overflow-hidden rounded-xl border border-rule">
      {open && (
        <iframe
          title={`Map of ${name}`}
          src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`}
          className="h-48 w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      )}
      <div className="flex items-center gap-3 p-3">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5 shrink-0 text-red-600"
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
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="shrink-0 rounded-full bg-accent/10 px-3 py-1.5 text-sm font-bold text-accent hover:bg-accent/20"
        >
          {open ? 'Hide map' : 'Show map'}
        </button>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${name} in Google Maps`}
          className="shrink-0 rounded-full p-2 text-accent hover:bg-accent/10"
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
