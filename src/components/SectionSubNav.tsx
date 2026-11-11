/**
 * SectionSubNav.tsx (client component)
 * The second-layer menu. On Sports, Tech and Our Stories pages (and the pages that belong to them) it
 * shows a title bar and the sub-section links. On Sports, hovering (or keyboard focus on) an item opens
 * a dropdown of its pages, and The Analyst opens two more rows: its groups and the sub tabs of the
 * current group. Active tabs are green with white text and a blue underline.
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

const tab = (on: boolean, small = false) =>
  `kicker block border-b-4 ${small ? 'px-2 py-1.5 text-[11px] sm:px-3' : 'px-2 py-2 sm:px-3 sm:py-3'} ${on ? 'ki-tab-on border-accent font-bold' : 'border-transparent hover:border-rule'}`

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
      <div className="bg-brand">
        <div className="mx-auto max-w-[1400px] px-4 py-2 md:px-8">
          <Link href={s.base} className="headline text-3xl text-white md:text-4xl">
            {s.title}
          </Link>
        </div>
      </div>
      <nav aria-label={`${s.title} sections`} className="border-b border-rule bg-neutral-50">
        <ul className="mx-auto flex max-w-[1400px] flex-wrap px-2 md:px-8">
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
                  <ul className="invisible absolute left-0 top-full z-40 min-w-[14rem] rounded-sm border border-rule bg-ink py-1 opacity-0 shadow-sm transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    {drop.map((d) => (
                      <li key={d.href + d.label}>
                        <Link
                          href={d.href}
                          className="kicker block border-b border-white/10 px-3 py-2 text-white transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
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
      {analyst && (
        <nav aria-label="The Analyst" className="border-b border-rule bg-neutral-100">
          <ul className="mx-auto flex max-w-[1400px] flex-wrap px-2 md:px-8">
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
      {analyst && group && (
        <nav aria-label={`${group.label} pages`} className="border-b border-rule bg-neutral-50">
          <ul className="mx-auto flex max-w-[1400px] flex-wrap px-2 md:px-8">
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
