/**
 * ClubKit.tsx
 * Small building blocks for the club profile, all server components. Design rules used everywhere here:
 *   TYPE     four sizes only, the app's own classes: type-display 38, type-title 18, type-body 14,
 *            type-mono 11. No other font size is used on the club page.
 *   RADIUS   one rule for nested corners: inner radius = outer radius - padding. A panel is 12px with
 *            8px padding, so anything with its own background inside it is 4px. Rows that run edge to
 *            edge are clipped by the panel, and chips inside a tile are square (4 - 8 is below zero).
 *   SHADOW   two levels: shadow-card for panels, shadow-float for anything that floats (none on this page).
 *   COLOUR   the live palette: bg #101a14, text white (60% for secondary, never less), lime #83c68e for
 *            accents. Lime fills always carry dark text (#101a14); win/draw/loss use lime, grey, #ff6b61.
 */
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element */
import Link from 'next/link'
import type { ReactNode } from 'react'
import { flagFor } from '@/lib/flags'

export const PANEL = 'rounded-[12px] border border-white/[0.13] bg-white/[0.03] p-[8px] shadow-card'
export const TILE = 'rounded-[4px] bg-white/[0.06] p-[8px]'
export const ROW_HOVER = 'transition-colors hover:bg-accent/10 motion-reduce:transition-none'
export const TH = 'type-mono px-[8px] py-[8px] text-right font-normal text-white/60 whitespace-nowrap'
export const TD = 'type-body px-[8px] py-[8px] text-right tabular-nums whitespace-nowrap'

export const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' })
export const dayYear = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' })
export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })
export const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10] || 'th'}`

export function Crest({ src, name, size = 24 }: { src?: string | null; name: string; size?: number }) {
  const box = { width: size, height: size }
  return src ? (
    <img src={src} alt="" style={box} className="shrink-0 object-contain" loading="lazy" />
  ) : (
    <span
      aria-hidden="true"
      style={box}
      className="type-mono grid shrink-0 place-items-center rounded-[4px] bg-white/10 text-white/60"
    >
      {name.slice(0, 1)}
    </span>
  )
}

export function Flag({ nationality, withName = false }: { nationality?: string | null; withName?: boolean }) {
  const f = flagFor(nationality)
  if (!f) return withName && nationality ? <span>{nationality}</span> : null
  return (
    <span className="inline-flex items-center gap-[4px]">
      <img
        src={f.url}
        alt={f.country}
        title={f.country}
        width={16}
        height={12}
        loading="lazy"
        className="h-[12px] w-[16px] border border-white/20 object-cover"
      />
      {withName && <span>{f.country}</span>}
    </span>
  )
}

export function PanelHead({ title, sub, href, label }: { title: string; sub?: string; href?: string; label?: string }) {
  return (
    <div className="flex items-start justify-between gap-[8px] px-[8px] pb-[8px] pt-[8px]">
      <div className="min-w-0">
        <h2 className="type-title text-white">{title}</h2>
        {sub && <p className="type-mono text-white/60">{sub}</p>}
      </div>
      {href && (
        <Link
          href={href}
          aria-label={label ?? title}
          className="type-body grid h-[32px] w-[32px] shrink-0 place-items-center rounded-[4px] bg-white/[0.06] text-white transition-colors hover:bg-accent/10 hover:text-accent motion-reduce:transition-none"
        >
          &rarr;
        </Link>
      )}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="type-body px-[8px] py-[16px] text-white/60">{children}</p>
}

export function Tile({ label, value, sub, href }: { label: string; value: ReactNode; sub?: ReactNode; href?: string }) {
  return (
    <div className={`${TILE} ki-card ${href ? ROW_HOVER : ''}`}>
      <p className="type-mono text-accent">{label}</p>
      <p className="type-title text-white">
        {href ? (
          <Link href={href} className="ki-card-main">
            {value}
          </Link>
        ) : (
          value
        )}
      </p>
      {sub && <p className="type-mono text-white/60">{sub}</p>}
    </div>
  )
}

/** One match row: date and status, home side, score, away side. The whole row opens the match. */
export function MatchRow({ m, club, crests }: { m: any; club: { id: any; name: string }; crests: Record<string, string | null> }) {
  const mine = String(m.homeTeam?.id ?? m.homeTeam) === String(club.id) ? 'home' : String(m.awayTeam?.id ?? m.awayTeam) === String(club.id) ? 'away' : null
  const res =
    m.status === 'finished' && m.homeScore != null
      ? (() => {
          const f = Number(mine === 'away' ? m.awayScore : m.homeScore)
          const a = Number(mine === 'away' ? m.homeScore : m.awayScore)
          return f > a ? 'W' : f === a ? 'D' : 'L'
        })()
      : null
  const bar = res === 'W' ? 'border-l-accent' : res === 'D' ? 'border-l-white/40' : res === 'L' ? 'border-l-[#ff6b61]' : 'border-l-transparent'
  const status =
    m.status === 'finished' ? 'FT' : m.status === 'live' ? (m.minute ? `${m.minute}` : 'Live') : m.status === 'halftime' ? 'HT' : m.status === 'postponed' ? 'PP' : clock(m.kickoff)
  const live = m.status === 'live' || m.status === 'halftime'
  const showScore = m.homeScore != null && m.awayScore != null && m.status !== 'scheduled'
  const hid = String(m.homeTeam?.id ?? m.homeTeam ?? '')
  const aid = String(m.awayTeam?.id ?? m.awayTeam ?? '')
  return (
    <li className={`ki-card rounded-[4px] border-l-4 ${bar} bg-white/[0.03] ${ROW_HOVER}`}>
      <Link
        href={`/match/${m.id}`}
        className="ki-card-main grid grid-cols-[42px_minmax(0,1fr)_20px_44px_20px_minmax(0,1fr)] items-center gap-[4px] px-[6px] py-[12px] sm:grid-cols-[52px_minmax(0,1fr)_24px_56px_24px_minmax(0,1fr)] sm:gap-[8px] sm:px-[8px]"
      >
        <span className="type-mono text-white/60">
          {day(m.kickoff)}
          <br />
          <span className={live ? 'text-[#ff6b61]' : 'text-white'}>{status}</span>
        </span>
        <span className={`type-body truncate text-right ${mine === 'home' ? 'font-bold text-white' : 'text-white/80'}`}>{m.home}</span>
        <Crest src={crests[hid]} name={String(m.home)} />
        <span className="type-title text-center tabular-nums text-white">{showScore ? `${m.homeScore} - ${m.awayScore}` : 'v'}</span>
        <Crest src={crests[aid]} name={String(m.away)} />
        <span className={`type-body truncate ${mine === 'away' ? 'font-bold text-white' : 'text-white/80'}`}>{m.away}</span>
      </Link>
    </li>
  )
}

export function FormChips({ form }: { form: string }) {
  if (!form) return null
  const cls: Record<string, string> = {
    W: 'bg-accent text-[#101a14]',
    D: 'bg-white/20 text-white',
    L: 'bg-[#ff6b61] text-[#101a14]',
  }
  return (
    <span className="inline-flex gap-[4px]" aria-label={`Last ${form.length}: ${form}`}>
      {form.split('').map((c, i) => (
        <span key={i} className={`type-mono grid h-[20px] w-[20px] place-items-center ${cls[c] ?? ''}`}>
          {c}
        </span>
      ))}
    </span>
  )
}

export function StoryCard({ a }: { a: any }) {
  const img = typeof a.heroImage === 'object' && a.heroImage ? (a.heroImage.url ?? null) : null
  const cat = typeof a.category === 'object' && a.category ? a.category.title : ''
  return (
    <article className={`${PANEL} ki-card ${ROW_HOVER}`}>
      {img && <img src={img} alt="" loading="lazy" className="mb-[8px] aspect-[16/9] w-full rounded-[4px] object-cover" />}
      <div className="px-[8px] pb-[8px]">
        {cat && <p className="type-mono text-accent">{cat}</p>}
        <h3 className="type-title text-white">
          <Link href={`/article/${a.slug}`} className="ki-card-main hover:underline">
            {a.title}
          </Link>
        </h3>
        {a.excerpt && <p className="type-body mt-[4px] line-clamp-2 text-white/60">{a.excerpt}</p>}
        {a.publishedAt && <p className="type-mono mt-[8px] text-white/60">{dayYear(a.publishedAt)}</p>}
      </div>
    </article>
  )
}
