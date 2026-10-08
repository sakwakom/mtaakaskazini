/**
 * SectionSubNav.tsx (client component)
 * The second-layer menu. On Sports, Tech and Our Stories pages (and the pages that belong to
 * them: /livescores, /startups, the section quiz lists) it shows a title bar with the section
 * name and the sub-section links, highlighting the active one from the address (usePathname).
 * The links wrap onto extra lines on narrow screens, so every item is visible with no scroll
 * bar. Article pages render it with forceSection and the article's category as activeSlug.
 */
'use client'
import Link from 'next/link'
import { Suspense } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { SECTIONS, itemActive, sectionForPath, type SectionKey } from '@/lib/sections'

type Props = { forceSection?: SectionKey; activeSlug?: string }

function Bar({ forceSection, activeSlug }: Props) {
  const path = usePathname() ?? ''
  const cat = useSearchParams().get('category')
  const key = forceSection ?? sectionForPath(path, cat)
  if (!key) return null
  const s = SECTIONS[key]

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
            const on = itemActive(s, it, path, cat, activeSlug)
            return (
              <li key={it.label}>
                <Link
                  href={it.href}
                  aria-current={on ? 'page' : undefined}
                  className={`kicker block border-b-4 px-2 py-2 sm:px-3 sm:py-3 ${on ? 'border-accent font-bold' : 'border-transparent hover:border-rule'}`}
                >
                  {it.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

// useSearchParams needs a Suspense boundary
export function SectionSubNav(props: Props) {
  return (
    <Suspense fallback={null}>
      <Bar {...props} />
    </Suspense>
  )
}
