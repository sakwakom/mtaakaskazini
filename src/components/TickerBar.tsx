/**
 * TickerBar.tsx (client component)
 * The scrolling bar itself, brand green (#002D04) by default in both light and dark mode.
 * Items scroll right to left in a loop and pause on hover or keyboard focus. Readers can
 * close it with the X; that choice is remembered for the visit only (sessionStorage) and
 * resets when the items change. Readers who prefer reduced motion get a static bar they
 * can swipe. Links open in the same tab for pages on this site, and in a new tab for
 * other sites (offers are marked as sponsored).
 */
'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export type TickerItem = {
  id: string
  badge: string
  text: string
  href: string | null
  external: boolean
  sponsored: boolean
}

const COLORS: Record<string, string> = {
  brand: 'bg-brand text-white',
  orange: 'bg-orange-600 text-white',
  red: 'bg-red-600 text-white',
  black: 'bg-black text-white',
  blue: 'bg-accent text-white',
}

const KEY = 'mk_ticker_x'

// a short fingerprint of the content, so a new message shows again after a reader closed an old one
const fingerprint = (items: TickerItem[]) => {
  const s = items.map((i) => i.text + (i.href ?? '')).join('|')
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return String(h)
}

function Group({ items, hidden }: { items: TickerItem[]; hidden?: boolean }) {
  return (
    <ul
      className={`flex shrink-0 items-center ${hidden ? 'ticker-dup' : ''}`}
      aria-hidden={hidden || undefined}
    >
      {items.map((i) => {
        const inner = (
          <>
            {/* inline colours keep the badge white-on-green in dark mode too */}
            <span
              className="kicker mr-2 inline-block px-1.5 py-0.5"
              style={{ background: '#ffffff', color: '#002d04' }}
            >
              {i.badge}
            </span>
            <span className="font-bold">{i.text}</span>
          </>
        )
        const cls =
          'inline-flex items-center whitespace-nowrap text-sm hover:underline focus-visible:underline'
        return (
          <li key={i.id} className="pr-12">
            {!i.href ? (
              <span className={cls}>{inner}</span>
            ) : i.external ? (
              <a
                href={i.href}
                target="_blank"
                rel={`noopener noreferrer${i.sponsored ? ' sponsored' : ''}`}
                tabIndex={hidden ? -1 : undefined}
                className={cls}
              >
                {inner}
              </a>
            ) : (
              <Link href={i.href} tabIndex={hidden ? -1 : undefined} className={cls}>
                {inner}
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function TickerBar({
  items,
  style,
  duration,
  dismissible,
}: {
  items: TickerItem[]
  style: string
  duration: number
  dismissible: boolean
}) {
  const [closed, setClosed] = useState(false)
  const fp = fingerprint(items)

  useEffect(() => {
    try {
      setClosed(sessionStorage.getItem(KEY) === fp)
    } catch {}
  }, [fp])

  if (closed) return null

  return (
    <div
      role="region"
      aria-label="News ticker"
      className={`${COLORS[style] ?? COLORS.brand} flex items-center`}
    >
      <div className="ticker-viewport min-w-0 flex-1 overflow-hidden py-2 pl-4">
        <div className="ticker-track" style={{ ['--ticker-duration' as string]: `${duration}s` }}>
          <Group items={items} />
          <Group items={items} hidden />
        </div>
      </div>
      {dismissible && (
        <button
          aria-label="Close ticker"
          className="shrink-0 px-4 py-2 text-lg leading-none hover:opacity-70"
          onClick={() => {
            try {
              sessionStorage.setItem(KEY, fp)
            } catch {}
            setClosed(true)
          }}
        >
          ✕
        </button>
      )}
    </div>
  )
}
