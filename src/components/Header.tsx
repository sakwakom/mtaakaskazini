/**
 * Header.tsx
 * Layer 1 of the site menu. Pacer Dark Theme with Mega-Menu.
 * Mega menus are progressively shifted left so they never overflow the viewport.
 */
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin, isStaff } from '@/access/roles'
import { SECTIONS, SECTION_KEYS } from '@/lib/sections'
import { getPayloadClient } from '@/lib/articles'
import { LogoutButton } from './LogoutButton'
import { SectionSubNav } from './SectionSubNav'
import { Wordmark } from './Wordmark'
import { HeaderNavLink } from './HeaderNavLink'
import {
  DEFAULT_SITE_CONTROLS,
  isNavEnabled,
  isPathEnabled,
  type NavControlKey,
  type SiteControlsState,
} from '@/lib/siteControls'

type MegaItem = {
  title: string
  desc: string
  href: string
  icon:
    | 'chart'
    | 'user'
    | 'table'
    | 'activity'
    | 'clock'
    | 'ticket'
    | 'file'
    | 'calendar'
    | 'play'
    | 'list'
    | 'briefcase'
    | 'star'
    | 'target'
    | 'grid'
}
type MegaColumn = { heading: string; items: MegaItem[] }

// Progressive left shift for each nav item so the mega menu never overflows the viewport.
// Index 0 (leftmost nav item) is not shifted; each subsequent item shifts more to the left.
const MEGA_SHIFTS = [0, 12, 22, 34, 44, 54, 64] // percentage of the 1100px menu width

const ICONS: Record<MegaItem['icon'], React.ReactNode> = {
  chart: <path d="M18 20V10M12 20V4M6 20v-6" />,
  user: (
    <>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  table: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18M15 3v18" />
    </>
  ),
  activity: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  ticket: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M12 12h.01M6 12h.01M18 12h.01" />
    </>
  ),
  file: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  play: <polygon points="5 3 19 12 5 21 5 3" />,
  list: (
    <>
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </>
  ),
  briefcase: (
    <>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </>
  ),
  star: (
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
    </>
  ),
}

const MEGA_MENUS: Record<string, MegaColumn[]> = {
  features: [
    {
      heading: 'Editorial',
      items: [
        { title: 'All Features', desc: 'Long-form reporting', href: '/features', icon: 'file' },
        {
          title: 'Our Stories',
          desc: 'People behind the data',
          href: '/our-stories',
          icon: 'user',
        },
        { title: 'Data Stories', desc: 'Numbers that explain Kenya', href: '/data', icon: 'chart' },
      ],
    },
    {
      heading: 'Explore',
      items: [
        { title: 'Data Trove', desc: 'Historical records', href: '/data-trove', icon: 'grid' },
        {
          title: 'Press Releases',
          desc: 'Official statements',
          href: '/section/press-releases',
          icon: 'file',
        },
        { title: 'Sponsored', desc: 'Partner content', href: '/section/sponsored', icon: 'star' },
      ],
    },
  ],
  livescores: [
    {
      heading: 'Live',
      items: [
        {
          title: 'All Matches',
          desc: 'Every fixture today',
          href: '/livescores',
          icon: 'activity',
        },
        {
          title: 'Calendar',
          desc: 'Fixtures by month',
          href: '/livescores/calendar',
          icon: 'calendar',
        },
        {
          title: 'Football',
          desc: 'KPL, WPL and more',
          href: '/livescores?sport=football',
          icon: 'target',
        },
      ],
    },
    {
      heading: 'By Sport',
      items: [
        {
          title: 'Rugby',
          desc: 'Kenya Cup and 7s',
          href: '/livescores?sport=rugby',
          icon: 'target',
        },
        {
          title: 'Basketball',
          desc: 'KBF leagues',
          href: '/livescores?sport=basketball',
          icon: 'target',
        },
        {
          title: 'All Sports',
          desc: 'Everything in view',
          href: '/livescores?sport=all',
          icon: 'list',
        },
      ],
    },
  ],
  quiz: [
    {
      heading: 'Play',
      items: [
        { title: 'All Quizzes', desc: 'Browse and play', href: '/quiz', icon: 'play' },
        { title: 'My Profile', desc: 'Your stats and rank', href: '/quiz/profile', icon: 'user' },
        { title: 'Groups', desc: 'Head-to-head quizzes', href: '/quiz/groups', icon: 'target' },
      ],
    },
    {
      heading: 'Build',
      items: [
        { title: 'Create Quiz', desc: 'Build your own', href: '/quiz/create', icon: 'file' },
        { title: 'Manage', desc: 'Edit your quizzes', href: '/quiz/manage', icon: 'list' },
        { title: 'Series', desc: 'Season-long contests', href: '/quiz/series', icon: 'star' },
      ],
    },
  ],
  polls: [
    {
      heading: 'Vote',
      items: [
        { title: 'All Polls', desc: 'Open polls now', href: '/polls', icon: 'list' },
        { title: 'Create', desc: 'Ask the community', href: '/polls/create', icon: 'file' },
        { title: 'Manage', desc: 'Your polls', href: '/polls/manage', icon: 'user' },
      ],
    },
    {
      heading: 'Insights',
      items: [
        {
          title: 'Latest Results',
          desc: 'What Kenya thinks',
          href: '/polls?filter=closed',
          icon: 'chart',
        },
        { title: 'Featured', desc: 'Pinned polls', href: '/polls?featured=true', icon: 'star' },
        {
          title: 'Trending',
          desc: 'Most voted today',
          href: '/polls?sort=votes',
          icon: 'activity',
        },
      ],
    },
  ],
  jobs: [
    {
      heading: 'Find',
      items: [
        { title: 'All Jobs', desc: 'Tech and sports roles', href: '/jobs', icon: 'briefcase' },
        {
          title: 'Analysis',
          desc: 'Salary and demand data',
          href: '/jobs/analysis',
          icon: 'chart',
        },
        { title: 'Post a Job', desc: 'Hire talent', href: '/jobs/post', icon: 'file' },
      ],
    },
    {
      heading: 'Learn',
      items: [
        { title: 'Job Niches', desc: 'Career paths', href: '/jobs?filter=niches', icon: 'target' },
        {
          title: 'Remote',
          desc: 'Work from anywhere',
          href: '/jobs?filter=remote',
          icon: 'activity',
        },
        { title: 'New Today', desc: 'Fresh listings', href: '/jobs?sort=new', icon: 'clock' },
      ],
    },
  ],
  events: [
    {
      heading: 'Attend',
      items: [
        { title: 'All Events', desc: 'Upcoming calendar', href: '/events', icon: 'calendar' },
        { title: 'Submit', desc: 'Add your event', href: '/events/submit', icon: 'file' },
        { title: 'This Week', desc: 'Happening soon', href: '/events?when=week', icon: 'clock' },
      ],
    },
    {
      heading: 'Explore',
      items: [
        {
          title: 'Conferences',
          desc: 'Industry summits',
          href: '/events?filter=conference',
          icon: 'target',
        },
        { title: 'Meetups', desc: 'Community events', href: '/events?filter=meetup', icon: 'user' },
        {
          title: 'Workshops',
          desc: 'Hands-on sessions',
          href: '/events?filter=workshop',
          icon: 'play',
        },
      ],
    },
  ],
  analyst: [
    {
      heading: 'Statistics',
      items: [
        {
          title: 'Team Performance',
          desc: 'xG, possession & heatmaps',
          href: '/sports/teams/performance',
          icon: 'chart',
        },
        {
          title: 'Player Stats',
          desc: 'Goals, assists & minutes',
          href: '/sports/players',
          icon: 'user',
        },
        {
          title: 'League Tables',
          desc: 'Standings & form guides',
          href: '/livescores',
          icon: 'table',
        },
      ],
    },
    {
      heading: 'Tools & Trends',
      items: [
        {
          title: 'Line-up Trends',
          desc: 'Formations & tactical shifts',
          href: '/sports/players/lineups',
          icon: 'activity',
        },
        {
          title: 'Minutes & Subs',
          desc: 'Substitution impact',
          href: '/sports/players/minutes',
          icon: 'clock',
        },
        {
          title: 'Gate Tracker',
          desc: 'Attendance & revenue',
          href: '/gate-tracker',
          icon: 'ticket',
        },
      ],
    },
  ],
}

async function getFeaturedStory() {
  try {
    const payload = await getPayloadClient()
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
    const override = await payload.find({
      collection: 'articles',
      where: { megaMenuFeatured: { equals: true } },
      sort: '-publishedAt',
      limit: 1,
      depth: 0,
    })
    if (override.docs[0]) return override.docs[0]
    const recent = await payload.find({
      collection: 'articles',
      where: { publishedAt: { greater_than: cutoff } },
      sort: '-views',
      limit: 1,
      depth: 0,
    })
    return recent.docs[0] || null
  } catch {
    return null
  }
}

const menuLink =
  'block px-4 py-2.5 font-mono text-[11px] uppercase tracking-widest text-white/60 hover:text-[#83c68e] hover:bg-white/5 transition-colors'

export async function Header({ controls }: { controls?: SiteControlsState } = {}) {
  const c = controls ?? DEFAULT_SITE_CONTROLS
  const user = await getCurrentUser()
  const featured = await getFeaturedStory()

  const allNavItems: {
    key: string
    navKey: NavControlKey
    label: string
    href: string
    mega: MegaColumn[]
  }[] = [
    {
      key: 'the-analyst',
      navKey: 'theAnalyst',
      label: 'The Analyst',
      href: '/sports/the-analyst',
      mega: MEGA_MENUS.analyst,
    },
    { key: 'features', navKey: 'features', label: 'Features', href: '/features', mega: MEGA_MENUS.features },
    { key: 'livescores', navKey: 'livescores', label: 'Livescores', href: '/livescores', mega: MEGA_MENUS.livescores },
    { key: 'quiz', navKey: 'quiz', label: 'Quiz', href: '/quiz', mega: MEGA_MENUS.quiz },
    { key: 'polls', navKey: 'polls', label: 'Polls', href: '/polls', mega: MEGA_MENUS.polls },
    { key: 'jobs', navKey: 'jobs', label: 'Jobs', href: '/jobs', mega: MEGA_MENUS.jobs },
    { key: 'events', navKey: 'events', label: 'Events', href: '/events', mega: MEGA_MENUS.events },
  ]

  const navItems = allNavItems
    .filter((n) => isNavEnabled(c, n.navKey) && isPathEnabled(c, n.href))
    .map((n) => ({
      ...n,
      mega: n.mega
        .map((col) => ({
          ...col,
          items: col.items.filter((item) => isPathEnabled(c, item.href)),
        }))
        .filter((col) => col.items.length > 0),
    }))

  const visibleSectionKeys = SECTION_KEYS.filter((k) => isPathEnabled(c, SECTIONS[k].base))

  const mobile = [
    ...visibleSectionKeys.map((k) => ({ href: SECTIONS[k].base, label: SECTIONS[k].title })),
    ...navItems.map((n) => ({ href: n.href, label: n.label })),
    ...(isNavEnabled(c, 'subscribe') ? [{ href: '/subscribe', label: 'Subscribe' }] : []),
    ...(isNavEnabled(c, 'newsletterLink') ? [{ href: '/#newsletter', label: 'Newsletter' }] : []),
  ]

  // pages that light up each menu: its own page, plus its dropdown pages that no other menu owns
  const pathOf = (h: string) => h.split(/[?#]/)[0]
  const underOwn = (p: string, o: string) => p === o || p.startsWith(`${o}/`)
  const matchFor = (n: (typeof navItems)[number]) => {
    const others = navItems.filter((x) => x.key !== n.key).map((x) => pathOf(x.href))
    const own = pathOf(n.href)
    const items = n.mega.flatMap((col) => col.items.map((i) => pathOf(i.href)))
    return [...new Set([own, ...items])].filter((p) => p === own || !others.some((o) => underOwn(p, o)))
  }

  return (
    <header className="sticky top-0 w-full z-50 bg-[#101a14]">
      {/* Top Utility Bar */}
      {isNavEnabled(c, 'topUtilityBar') && (
      <div className="bg-[#0a0a0a] py-2 border-b border-dotted border-white/15">
        <ul className="font-mono text-[10px] flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 px-3 text-white/60 uppercase tracking-widest sm:gap-x-3">
          {visibleSectionKeys.map((k, i) => (
            <li key={k} className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {i > 0 && (
                <span aria-hidden="true" className="opacity-30">
                  |
                </span>
              )}
              <Link
                href={SECTIONS[k].base}
                prefetch={false}
                className={`whitespace-nowrap transition-colors px-1.5 sm:px-2 py-0.5 ${
                  (k as string) === 'agent' && user
                    ? 'bg-[#83c68e] text-[#101a14] font-bold'
                    : 'hover:text-[#83c68e]'
                }`}
              >
                {SECTIONS[k].title}
              </Link>
            </li>
          ))}
          {user && (
            <li className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <span aria-hidden="true" className="opacity-30">
                |
              </span>
              <Link
                href="/agent"
                prefetch={false}
                className="whitespace-nowrap bg-[#83c68e] text-[#101a14] font-bold px-1.5 sm:px-2 py-0.5 transition-colors"
              >
                Agent
              </Link>
            </li>
          )}
        </ul>
      </div>
      )}

      {/* Fixed Full-Width Main Nav */}
      <div className="border-b border-dotted border-white/15">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-4 sm:py-4 md:px-8 lg:gap-6">
          <Link href="/" aria-label="Kaskazini Intel home" className="hover:opacity-80 min-w-0 shrink-0">
            <Wordmark className="text-base sm:text-lg text-white" />
          </Link>

          <nav className="hidden items-center gap-1 xl:flex ml-2">
            {navItems.map((n, idx) => {
              const shift = MEGA_SHIFTS[idx] ?? 0
              return (
                <div key={n.key} className="group relative">
                  <HeaderNavLink href={n.href} label={n.label} match={matchFor(n)} />

                  {/* Mega Menu — progressively shifted left so it never overflows the viewport */}
                  <div className="invisible absolute left-0 top-full z-50 pt-3 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
                    <div
                      className="w-[1100px] border border-dotted border-white/20 bg-[#0a0f0c] shadow-2xl"
                      style={{ transform: `translateX(-${shift}%)` }}
                    >
                      <div className="grid grid-cols-[1fr_1fr_360px] gap-10 p-10">
                        {n.mega.map((col, ci) => (
                          <div key={ci} className="flex flex-col gap-2">
                            <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-white/40 mb-4">
                              {col.heading}
                            </h4>
                            {col.items.map((item) => (
                              <Link
                                key={item.href}
                                href={item.href}
                                className="group/item flex items-center gap-4 p-2 -m-2 hover:bg-white/5 transition-colors"
                              >
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-dotted border-white/20 bg-white/5 group-hover/item:border-[#83c68e]/50">
                                  <svg
                                    className="h-5 w-5 stroke-white stroke-[1.5] fill-none opacity-80"
                                    viewBox="0 0 24 24"
                                  >
                                    {ICONS[item.icon]}
                                  </svg>
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-sans text-[15px] font-semibold text-white">
                                    {item.title}
                                  </span>
                                  <span className="font-mono text-[10px] uppercase tracking-widest text-white/40 mt-1">
                                    {item.desc}
                                  </span>
                                </div>
                                <span className="ml-auto text-[#83c68e] opacity-0 -translate-x-2 transition-all group-hover/item:translate-x-0 group-hover/item:opacity-100">
                                  →
                                </span>
                              </Link>
                            ))}
                          </div>
                        ))}
                        <div className="flex flex-col border border-dotted border-white/20 bg-white/5">
                          <div className="relative flex h-[150px] items-center justify-center border-b border-dotted border-white/20 bg-[#1a3322]">
                            <span className="font-mono text-[13px] uppercase tracking-[0.3em] text-white/10">
                              {n.label}
                            </span>
                          </div>
                          <div className="flex flex-col gap-3 p-5">
                            <span className="font-mono text-[10px] uppercase tracking-widest text-[#83c68e]">
                              Featured
                            </span>
                            <span className="font-sans text-[16px] font-semibold leading-snug text-white line-clamp-2">
                              {featured
                                ? (featured as any).title
                                : 'The latest analysis will appear here.'}
                            </span>
                            {featured && (
                              <Link
                                href={`/article/${(featured as any).slug}`}
                                className="mt-2 font-mono text-[11px] uppercase tracking-widest text-[#83c68e] hover:underline"
                              >
                                Read the story →
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            {isNavEnabled(c, 'newsletterLink') && (
              <Link
                href="/#newsletter"
                prefetch={false}
                className="font-mono text-[11px] uppercase tracking-widest text-white/40 hover:text-[#83c68e] transition-colors hidden md:inline"
              >
                Newsletter
              </Link>
            )}
            {isNavEnabled(c, 'subscribe') && (
              <Link href="/subscribe" prefetch={false} className="btn-cta hidden sm:inline-flex">
                Subscribe
              </Link>
            )}
            {isNavEnabled(c, 'search') && (
              <Link
                href="/search"
                aria-label="Search"
                className="flex h-8 w-8 items-center justify-center border border-dotted border-white/30 bg-transparent hover:border-[#83c68e] text-white/60 hover:text-[#83c68e] transition-all"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
              </Link>
            )}

            <details className="relative">
              <summary
                aria-label="Account"
                className="flex h-8 w-8 cursor-pointer list-none items-center justify-center border border-dotted border-white/30 bg-transparent hover:border-[#83c68e] text-white/60 hover:text-[#83c68e] transition-all [&::-webkit-details-marker]:hidden"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </summary>
              <div className="absolute right-0 z-30 mt-2 w-60 max-w-[calc(100vw-1.5rem)] border border-dotted border-white/30 bg-[#101a14] p-2 shadow-2xl">
                {user ? (
                  <>
                    <p className="font-mono text-[11px] uppercase tracking-widest truncate border-b border-dotted border-white/15 px-3 py-2 text-white/60">
                      {user.name}
                    </p>
                    <Link
                      href="/agent"
                      prefetch={false}
                      className="block bg-[#83c68e] text-[#101a14] font-bold px-3 py-2 mt-1 font-mono text-[11px] uppercase tracking-widest hover:opacity-90"
                    >
                      Agent
                    </Link>
                    {isStaff(user) && (
                      <Link href="/Kaskazini" prefetch={false} className={menuLink}>
                        Admin panel
                      </Link>
                    )}
                    {isEditorOrAdmin(user) && (
                      <>
                        <Link href="/stats" prefetch={false} className={menuLink}>
                          Site statistics
                        </Link>
                        <Link href="/gate-analysis" prefetch={false} className={menuLink}>
                          Gate analysis
                        </Link>
                        <Link href="/sports/teams-sync" prefetch={false} className={menuLink}>
                          Sync teams
                        </Link>
                        <Link href="/import-fixtures" prefetch={false} className={menuLink}>
                          Import fixtures
                        </Link>
                        <Link href="/import-raises" prefetch={false} className={menuLink}>
                          Import raises
                        </Link>
                      </>
                    )}
                    {isStaff(user) && (
                      <Link href="/match-desk" prefetch={false} className={menuLink}>
                        Match desk
                      </Link>
                    )}
                    <Link href="/quiz/profile" prefetch={false} className={menuLink}>
                      Quiz profile
                    </Link>
                    <div className="px-3 py-2 mt-2 border-t border-dotted border-white/15">
                      <LogoutButton />
                    </div>
                  </>
                ) : (
                  <>
                    <Link href="/login" prefetch={false} className={menuLink}>
                      Log in
                    </Link>
                    <Link
                      href="/signup"
                      prefetch={false}
                      className="btn-cta w-full justify-center mt-2"
                    >
                      Create account
                    </Link>
                  </>
                )}
              </div>
            </details>

            <details className="relative xl:hidden">
              <summary className="font-mono text-[11px] uppercase tracking-widest cursor-pointer list-none border border-dotted border-white/30 px-2.5 sm:px-3 py-1.5 text-white/60 hover:text-white [&::-webkit-details-marker]:hidden">
                Menu
              </summary>
              <ul className="absolute right-0 z-20 mt-2 max-h-[75vh] w-56 max-w-[calc(100vw-1.5rem)] overflow-y-auto border border-dotted border-white/30 bg-[#101a14] p-2 shadow-2xl">
                {mobile.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} prefetch={false} className={menuLink}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </div>
      </div>

      {isNavEnabled(c, 'sectionSubNav') && <SectionSubNav />}
    </header>
  )
}
