/**
 * sections.ts
 * The one place that defines the four site sections (Sports, Tech, Our Stories, Data Trove):
 * their base address, the items of their second-layer menu (category sub-pages and links to
 * other pages such as /startups or the quiz filter), and which pages belong to the section.
 * Sports, Tech and Our Stories are backed by a root category; Data Trove is not. Pure data and
 * helpers (no imports), so both server and client code can use it.
 */
export type SectionKey = 'sports' | 'tech' | 'our-stories' | 'data-trove'
export type CategorySectionKey = Exclude<SectionKey, 'data-trove'>
export type SubItem = {
  label: string
  href: string
  slug?: string // category slug, used to highlight the item on article pages
  quiz?: boolean // the "quizzes of this section" link
  exact?: boolean // highlight only on this exact address
}
export type Section = {
  key: SectionKey
  title: string
  base: string
  root: string // slug of the root category (unused by Data Trove)
  aliases: string[] // quiz topics that count as this section (e.g. API topic names)
  extraPaths: string[] // other pages that show this section's menu
  items: SubItem[]
}

export const SECTIONS: Record<SectionKey, Section> = {
  sports: {
    key: 'sports',
    title: 'Sports',
    base: '/sports',
    root: 'sports',
    aliases: ['Sports'],
    extraPaths: ['/livescores', '/gate-tracker'],
    items: [
      { label: 'All sports', href: '/sports', exact: true },
      { label: 'Football', href: '/sports/football', slug: 'football' },
      { label: 'Rugby', href: '/sports/rugby', slug: 'rugby' },
      { label: 'Basketball', href: '/sports/basketball', slug: 'basketball' },
      { label: 'The Analyst', href: '/sports/the-analyst', slug: 'the-analyst' },
      { label: 'Football Gate Collection', href: '/gate-tracker' },
      { label: 'Stadiums', href: '/sports/stadiums' },
      { label: 'Jerseys', href: '/sports/jerseys' },
      { label: 'Players', href: '/sports/players' },
      { label: 'Referees', href: '/sports/referees' },
      { label: 'Quizzes', href: '/quiz?category=sports', quiz: true },
      {
        label: 'The Sports Feature',
        href: '/sports/the-sports-feature',
        slug: 'the-sports-feature',
      },
    ],
  },
  tech: {
    key: 'tech',
    title: 'Tech',
    base: '/tech',
    root: 'tech',
    aliases: ['Computers and tech', 'Technology', 'Tech'],
    extraPaths: ['/startups'],
    items: [
      { label: 'Latest', href: '/tech', exact: true },
      { label: 'Startup News', href: '/tech/startup-news', slug: 'startup-news' },
      { label: 'Startup Raises', href: '/startups' },
      { label: 'Tech Policy', href: '/tech/tech-policy', slug: 'tech-policy' },
      { label: 'The Tech Story', href: '/tech/the-tech-story', slug: 'the-tech-story' },
      { label: 'Tech Analyst', href: '/tech/tech-analyst', slug: 'tech-analyst' },
      { label: 'Reviews', href: '/tech/reviews', slug: 'reviews' },
      { label: 'Tech Quiz', href: '/quiz?category=tech', quiz: true },
    ],
  },
  'our-stories': {
    key: 'our-stories',
    title: 'Our Stories',
    base: '/our-stories',
    root: 'our-stories',
    aliases: [],
    extraPaths: [],
    items: [
      { label: 'All stories', href: '/our-stories', exact: true },
      { label: 'Story za Mtaa', href: '/our-stories/story-za-mtaa', slug: 'story-za-mtaa' },
      { label: 'The Tech Story', href: '/tech/the-tech-story' },
      { label: 'The Sports Feature', href: '/sports/the-sports-feature' },
      { label: 'Juu ya Mawe', href: '/our-stories/juu-ya-mawe', slug: 'juu-ya-mawe' },
    ],
  },
  'data-trove': {
    key: 'data-trove',
    title: 'Data Trove',
    base: '/data-trove',
    root: 'data-trove',
    aliases: [],
    extraPaths: ['/data'],
    items: [
      { label: 'Latest', href: '/data-trove', exact: true },
      { label: 'Startup Raises', href: '/startups' },
      { label: 'Data Stories', href: '/data' },
      { label: 'From Our Past', href: '/data-trove/from-our-past' },
    ],
  },
}

export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[]
/** Sections that have a root category and a quiz filter (?category=...). */
export const isSectionKey = (v: unknown): v is CategorySectionKey =>
  typeof v === 'string' && v !== 'data-trove' && (SECTION_KEYS as string[]).includes(v)

/** Which section does an article belong to, from its category slug and its parent's slug? */
export const sectionOf = (slugs: (string | null | undefined)[]): SectionKey | null =>
  SECTION_KEYS.find((k) => slugs.includes(SECTIONS[k].root)) ?? null

/** Which section's menu shows on this address? */
export function sectionForPath(path: string, categoryParam?: string | null): SectionKey | null {
  for (const k of SECTION_KEYS) {
    const s = SECTIONS[k]
    if (path === s.base || path.startsWith(`${s.base}/`)) return k
    if (s.extraPaths.some((p) => path === p || path.startsWith(`${p}/`))) return k
    if (path === '/quiz' && categoryParam === k) return k
  }
  return null
}

export function itemActive(
  s: Section,
  it: SubItem,
  path: string,
  categoryParam: string | null,
  activeSlug?: string,
): boolean {
  if (it.quiz) return path === '/quiz' && categoryParam === s.key
  if (activeSlug && it.slug === activeSlug) return true
  return it.exact ? path === it.href : path === it.href || path.startsWith(`${it.href}/`)
}

export const sectionHrefFor = (rootKey: SectionKey, categorySlug: string) =>
  categorySlug === SECTIONS[rootKey].root
    ? SECTIONS[rootKey].base
    : `${SECTIONS[rootKey].base}/${categorySlug}`
