/**
 * Header.tsx
 * Layer 1 of the site menu. Pacer Dark Theme with Mega-Menu.
 */
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin, isStaff } from '@/access/roles'
import { SECTIONS, SECTION_KEYS } from '@/lib/sections'
import { LogoutButton } from './LogoutButton'
import { SectionSubNav } from './SectionSubNav'
import { Wordmark } from './Wordmark'

const EXTRA = [
  { href: '/features', label: 'Features', desktop: true },
  { href: '/livescores', label: 'Livescores', desktop: true },
  { href: '/quiz', label: 'Quiz', desktop: true },
  { href: '/polls', label: 'Polls', desktop: true },
  { href: '/jobs', label: 'Jobs', desktop: true },
  { href: '/events', label: 'Events', desktop: true },
  { href: '/section/press-releases', label: 'Press', desktop: false },
]

const menuLink =
  'block px-4 py-2.5 font-mono text-[11px] uppercase tracking-widest text-white/60 hover:text-[#83c68e] hover:bg-white/5 transition-colors'

export async function Header() {
  const user = await getCurrentUser()
  const mobile = [
    ...SECTION_KEYS.map((k) => ({ href: SECTIONS[k].base, label: SECTIONS[k].title })),
    ...EXTRA,
  ]

  return (
    <header className="border-b border-dotted border-white/15 bg-[#101a14] sticky top-0 z-50">
      {/* Top Utility Bar */}
      <div className="bg-[#0a0a0a] py-2 border-b border-dotted border-white/15">
        <ul className="font-mono text-[10px] flex justify-center gap-4 text-white/60 uppercase tracking-widest">
          {SECTION_KEYS.map((k, i) => (
            <li key={k} className="flex gap-4">
              {i > 0 && (
                <span aria-hidden="true" className="opacity-30">
                  |
                </span>
              )}
              <Link
                href={SECTIONS[k].base}
                prefetch={false}
                className="hover:text-[#83c68e] transition-colors"
              >
                {SECTIONS[k].title}
              </Link>
            </li>
          ))}
          {user && (
            <li className="flex gap-4">
              <span aria-hidden="true" className="opacity-30">
                |
              </span>
              <Link
                href="/collect"
                prefetch={false}
                className="hover:text-[#83c68e] transition-colors"
              >
                Agent
              </Link>
            </li>
          )}
        </ul>
      </div>

      {/* Main Nav Bar */}
      <div className="mx-auto flex max-w-[1400px] items-center gap-6 px-4 py-4 md:px-8">
        {/* Logo */}
        <Link href="/" aria-label="Kaskazini Intel home" className="hover:opacity-80 shrink-0">
          <Wordmark className="text-lg text-white" />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-2 xl:flex ml-6">
          {/* Pacer Mega-Menu Trigger */}
          <div className="group relative">
            <button
              type="button"
              className="flex items-center gap-1.5 px-3 py-2 font-mono text-[13px] uppercase tracking-widest text-white/60 hover:text-white transition-colors"
            >
              The Analyst
              <svg
                className="h-3 w-3 stroke-current stroke-2 fill-none transition-transform group-hover:rotate-180"
                viewBox="0 0 24 24"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {/* MEGA MENU DROPDOWN */}
            <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
              <div className="w-[1200px] -translate-x-1/4 border border-dotted border-white/20 bg-[#0a0f0c] shadow-2xl">
                <div className="grid grid-cols-[1fr_1fr_380px] gap-12 p-10">
                  {/* Column 1: Statistics */}
                  <div className="flex flex-col gap-2">
                    <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-white/40 mb-4">
                      Statistics
                    </h4>

                    <Link
                      href="/sports/teams"
                      className="group/item flex items-center gap-4 p-2 -m-2 hover:bg-white/5 transition-colors"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-dotted border-white/20 bg-white/5 group-hover/item:border-white/40">
                        <svg
                          className="h-5 w-5 stroke-white stroke-[1.5] fill-none opacity-80"
                          viewBox="0 0 24 24"
                        >
                          <path d="M18 20V10M12 20V4M6 20v-6" />
                        </svg>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-sans text-[16px] font-semibold text-white">
                          Team Performance
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-white/40 mt-1">
                          xG, possession & heatmaps
                        </span>
                      </div>
                      <span className="ml-auto text-[#83c68e] opacity-0 transition-transform -translate-x-2 group-hover/item:translate-x-0 group-hover/item:opacity-100">
                        →
                      </span>
                    </Link>

                    <Link
                      href="/sports/players"
                      className="group/item flex items-center gap-4 p-2 -m-2 hover:bg-white/5 transition-colors"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-dotted border-white/20 bg-white/5 group-hover/item:border-white/40">
                        <svg
                          className="h-5 w-5 stroke-white stroke-[1.5] fill-none opacity-80"
                          viewBox="0 0 24 24"
                        >
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-sans text-[16px] font-semibold text-white">
                          Player Stats
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-white/40 mt-1">
                          Goals, assists & minutes
                        </span>
                      </div>
                      <span className="ml-auto text-[#83c68e] opacity-0 transition-transform -translate-x-2 group-hover/item:translate-x-0 group-hover/item:opacity-100">
                        →
                      </span>
                    </Link>

                    <Link
                      href="/livescores"
                      className="group/item flex items-center gap-4 p-2 -m-2 hover:bg-white/5 transition-colors"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-dotted border-white/20 bg-white/5 group-hover/item:border-white/40">
                        <svg
                          className="h-5 w-5 stroke-white stroke-[1.5] fill-none opacity-80"
                          viewBox="0 0 24 24"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <path d="M9 3v18M15 3v18" />
                        </svg>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-sans text-[16px] font-semibold text-white">
                          League Tables
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-white/40 mt-1">
                          Standings & form guides
                        </span>
                      </div>
                      <span className="ml-auto text-[#83c68e] opacity-0 transition-transform -translate-x-2 group-hover/item:translate-x-0 group-hover/item:opacity-100">
                        →
                      </span>
                    </Link>
                  </div>

                  {/* Column 2: Tools & Trends */}
                  <div className="flex flex-col gap-2">
                    <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-white/40 mb-4">
                      Tools & Trends
                    </h4>

                    <Link
                      href="/sports/lineups"
                      className="group/item flex items-center gap-4 p-2 -m-2 hover:bg-white/5 transition-colors"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-dotted border-white/20 bg-white/5 group-hover/item:border-white/40">
                        <svg
                          className="h-5 w-5 stroke-white stroke-[1.5] fill-none opacity-80"
                          viewBox="0 0 24 24"
                        >
                          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                        </svg>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-sans text-[16px] font-semibold text-white">
                          Line-up Trends
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-white/40 mt-1">
                          Formations & tactical shifts
                        </span>
                      </div>
                      <span className="ml-auto text-[#83c68e] opacity-0 transition-transform -translate-x-2 group-hover/item:translate-x-0 group-hover/item:opacity-100">
                        →
                      </span>
                    </Link>

                    <Link
                      href="/sports/subs"
                      className="group/item flex items-center gap-4 p-2 -m-2 hover:bg-white/5 transition-colors"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-dotted border-white/20 bg-white/5 group-hover/item:border-white/40">
                        <svg
                          className="h-5 w-5 stroke-white stroke-[1.5] fill-none opacity-80"
                          viewBox="0 0 24 24"
                        >
                          <circle cx="12" cy="12" r="10" />
                          <path d="M12 6v6l4 2" />
                        </svg>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-sans text-[16px] font-semibold text-white">
                          Minutes & Subs
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-white/40 mt-1">
                          Substitution impact analysis
                        </span>
                      </div>
                      <span className="ml-auto text-[#83c68e] opacity-0 transition-transform -translate-x-2 group-hover/item:translate-x-0 group-hover/item:opacity-100">
                        →
                      </span>
                    </Link>

                    <Link
                      href="/gate-tracker"
                      className="group/item flex items-center gap-4 p-2 -m-2 hover:bg-white/5 transition-colors"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-dotted border-white/20 bg-white/5 group-hover/item:border-white/40">
                        <svg
                          className="h-5 w-5 stroke-white stroke-[1.5] fill-none opacity-80"
                          viewBox="0 0 24 24"
                        >
                          <rect x="2" y="6" width="20" height="12" rx="2" />
                          <path d="M12 12h.01M6 12h.01M18 12h.01" />
                        </svg>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-sans text-[16px] font-semibold text-white">
                          Gate Tracker
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-white/40 mt-1">
                          Club attendance & revenue
                        </span>
                      </div>
                      <span className="ml-auto text-[#83c68e] opacity-0 transition-transform -translate-x-2 group-hover/item:translate-x-0 group-hover/item:opacity-100">
                        →
                      </span>
                    </Link>
                  </div>

                  {/* Column 3: Featured */}
                  <div className="flex flex-col border border-dotted border-white/20 bg-white/5">
                    <div className="relative flex h-[160px] items-center justify-center border-b border-dotted border-white/20 bg-[#1a3322]">
                      <span className="font-mono text-[14px] uppercase tracking-[0.3em] text-white/10">
                        Data Story
                      </span>
                    </div>
                    <div className="flex flex-col gap-3 p-5">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-[#83c68e]">
                        Analysis
                      </span>
                      <span className="font-sans text-[18px] font-semibold leading-snug text-white">
                        The scrum is winning Kabras the title.
                      </span>
                      <Link
                        href="/data"
                        className="mt-2 font-mono text-[11px] uppercase tracking-widest text-[#83c68e] hover:underline"
                      >
                        Read the full story →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {EXTRA.filter((l) => l.desktop).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              prefetch={false}
              className="px-3 py-2 font-mono text-[13px] uppercase tracking-widest text-white/60 hover:text-white transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Right Side Actions */}
        <div className="ml-auto flex items-center gap-3 md:gap-4">
          <Link
            href="/#newsletter"
            prefetch={false}
            className="font-mono text-[11px] uppercase tracking-widest text-white/40 hover:text-[#83c68e] transition-colors hidden md:inline"
          >
            Newsletter
          </Link>
          <Link
            href="/subscribe"
            prefetch={false}
            className="font-mono text-[11px] uppercase tracking-widest text-[#101a14] bg-[#83c68e] hover:opacity-90 px-3 py-1.5 transition-colors hidden sm:inline"
          >
            Subscribe
          </Link>
          <Link
            href="/search"
            prefetch={false}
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

          {/* Account Dropdown */}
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
            <div className="absolute right-0 z-30 mt-2 w-56 border border-dotted border-white/30 bg-[#101a14] p-2 shadow-2xl">
              {user ? (
                <>
                  <p className="font-mono text-[11px] uppercase tracking-widest truncate border-b border-dotted border-white/15 px-3 py-2 text-white/60">
                    {user.name}
                  </p>
                  {isStaff(user) && (
                    <Link href="/admin" prefetch={false} className={menuLink}>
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
                  <Link href="/collect" prefetch={false} className={menuLink}>
                    Agent
                  </Link>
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
                  <Link href="/signup" prefetch={false} className={menuLink}>
                    Create an account
                  </Link>
                </>
              )}
            </div>
          </details>

          {/* Mobile Menu Trigger */}
          <details className="relative xl:hidden">
            <summary className="font-mono text-[11px] uppercase tracking-widest cursor-pointer list-none border border-dotted border-white/30 px-3 py-1.5 text-white/60 hover:text-white [&::-webkit-details-marker]:hidden">
              Menu
            </summary>
            <ul className="absolute right-0 z-20 mt-2 max-h-[70vh] w-52 overflow-y-auto border border-dotted border-white/30 bg-[#101a14] p-2 shadow-2xl">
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

      <SectionSubNav />
    </header>
  )
}
