/**
 * SectionSubNav.tsx (client component)
 * Pacer Dark Theme.
 */
'use client'
import Link from 'next/link'
import { Suspense } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { ANALYST, ANALYST_BASE, analystGroup, childActive, inAnalyst } from '@/lib/analystMenu'
import { SECTIONS, itemActive, sectionForPath, type SectionKey } from '@/lib/sections'

type Props = { forceSection?: SectionKey; activeSlug?: string }
type Drop = { label: string; href: string }[]

const sportDrop = (slug: string, name: string): Drop => [
  { label: `Latest ${name} stories`, href: `/sports/${slug}` },
  { label: 'Livescores', href: `/livescores?sport=${slug}` },
  { label: 'Calendar', href: '/livescores/calendar' },
]
const DROPS: Record<string, Drop> = {
  'All sports': [
    { label: 'Latest sports stories', href: '/sports' },
    { label: 'Livescores', href: '/livescores?sport=all' },
    { label: 'Calendar', href: '/livescores/calendar' },
  ],
  Football: sportDrop('football', 'football'),
  Rugby: sportDrop('rugby', 'rugby'),
  Basketball: sportDrop('basketball', 'basketball'),
  'The Analyst': [
    { label: 'Analyst home', href: ANALYST_BASE },
    ...ANALYST.map((g) => ({ label: g.label, href: g.href })),
  ],
  Quizzes: [{ label: 'Sports quizzes', href: '/quiz?category=sports' }],
  'The Sports Feature': [{ label: 'Latest features', href: '/sports/the-sports-feature' }],
}

// Tighter spacing, no scrollbars
const tab = (on: boolean, small = false) =>
  `font-mono uppercase tracking-widest whitespace-nowrap relative flex items-center transition-colors border-b-2 ${
    small ? 'text-[10px] px-3 py-2.5' : 'text-[12px] px-4 py-3'
  } ${on ? 'text-[#83c68e] border-[#83c68e]' : 'text-white/50 border-transparent hover:text-white hover:border-white/20'}`

function Bar({ forceSection, activeSlug }: Props) {
  const path = usePathname() ?? ''
  const params = useSearchParams()
  const cat = params.get('category')
  const view = params.get('view')
  const key = forceSection ?? sectionForPath(path, cat)
  if (!key) return null
  const s = SECTIONS[key]
  const group = key === 'sports' ? analystGroup(path) : null
  const analyst = key === 'sports' && (inAnalyst(path) || group !== null)

  return (
    <div>
      {/* Title Bar */}
      <div className="border-b border-dotted border-white/15">
        <div className="mx-auto max-w-[1400px] px-8 py-8 md:py-10">
          <Link
            href={s.base}
            className="font-display text-[42px] uppercase text-white leading-none"
          >
            {s.title}
          </Link>
        </div>
      </div>

      {/* Level 1 Nav - flex-wrap instead of overflow-x-auto */}
      <nav aria-label={`${s.title} sections`} className="border-b border-dotted border-white/15">
        <ul className="mx-auto flex max-w-[1400px] flex-wrap gap-x-2 px-6 md:px-8">
          {s.items.map((it) => {
            const on = analyst
              ? it.slug === 'the-analyst'
              : itemActive(s, it, path, cat, activeSlug)
            const drop = key === 'sports' ? DROPS[it.label] : undefined
            return (
              <li key={it.label} className="group relative">
                <Link href={it.href} aria-current={on ? 'page' : undefined} className={tab(on)}>
                  {it.label}
                </Link>
                {drop && (
                  <ul className="invisible absolute left-0 top-full z-40 min-w-[16rem] border border-dotted border-white/30 bg-[#101a14] py-2 opacity-0 shadow-2xl transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    {drop.map((d) => (
                      <li key={d.href + d.label}>
                        <Link
                          href={d.href}
                          className="block px-4 py-2.5 font-mono text-[11px] uppercase tracking-widest text-white/60 hover:text-[#83c68e] hover:bg-white/5 transition-colors"
                        >
                          {d.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Level 2 Nav (The Analyst) */}
      {analyst && (
        <nav aria-label="The Analyst" className="border-b border-dotted border-white/15 bg-white/5">
          <ul className="mx-auto flex max-w-[1400px] flex-wrap gap-x-2 px-6 md:px-8">
            <li>
              <Link
                href={ANALYST_BASE}
                aria-current={path === ANALYST_BASE ? 'page' : undefined}
                className={tab(path === ANALYST_BASE, true)}
              >
                Analyst home
              </Link>
            </li>
            {ANALYST.map((g) => (
              <li key={g.key}>
                <Link
                  href={g.href}
                  aria-current={group?.key === g.key ? 'page' : undefined}
                  className={tab(group?.key === g.key, true)}
                >
                  {g.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* Level 3 Nav (Analyst sub-pages) */}
      {analyst && group && (
        <nav aria-label={`${group.label} pages`} className="border-b border-dotted border-white/15">
          <ul className="mx-auto flex max-w-[1400px] flex-wrap gap-x-1 px-6 md:px-8">
            {group.children.map((c) => {
              const on = childActive(c, path, view)
              return (
                <li key={c.href}>
                  <Link
                    href={c.href}
                    aria-current={on ? 'page' : undefined}
                    className={tab(on, true)}
                  >
                    {c.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </div>
  )
}

export function SectionSubNav(props: Props) {
  return (
    <Suspense fallback={null}>
      <Bar {...props} />
    </Suspense>
  )
}
