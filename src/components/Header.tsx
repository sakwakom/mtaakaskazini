/**
 * Header.tsx
 * Layer 1 of the site menu. The green strip above the logo links to the three sections
 * (Sports, Tech, Our Stories). The main bar has the wordmark and Features, Our People, Data,
 * Scores, Quiz, Startups, Jobs and Events (Press is in the mobile menu and footer), the theme
 * toggle, an account icon drop-down, newsletter and subscribe links, and a mobile menu.
 * Layer 2 is the SectionSubNav bar, which shows itself only inside a section.
 */
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin, isStaff } from '@/access/roles'
import { SECTIONS, SECTION_KEYS } from '@/lib/sections'
import { LogoutButton } from './LogoutButton'
import { ThemeToggle } from './ThemeToggle'
import { SectionSubNav } from './SectionSubNav'
import { SITE_NAME } from '@/lib/site'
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

const menuLink = 'kicker block px-2 py-2 hover:bg-neutral-100'

export async function Header() {
  const user = await getCurrentUser()
  const mobile = [
    ...SECTION_KEYS.map((k) => ({ href: SECTIONS[k].base, label: SECTIONS[k].title })),
    ...EXTRA,
  ]

  return (
    <header className="border-b border-ink">
      <div className="bg-ink py-2 text-center">
        <ul className="kicker flex justify-center gap-4 text-white">
          {SECTION_KEYS.map((k, i) => (
            <li key={k} className="flex gap-4">
              {i > 0 && <span aria-hidden="true">·</span>}
              <Link href={SECTIONS[k].base} className="hover:underline">
                {SECTIONS[k].title}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-4 md:gap-6 md:px-8">
        <Link href="/" aria-label={`${SITE_NAME} home`}>
          <Wordmark className="text-3xl md:text-4xl" />
        </Link>

        <nav className="hidden items-center gap-4 xl:flex">
          {EXTRA.filter((l) => l.desktop).map((l) => (
            <Link key={l.href} href={l.href} className="kicker hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:gap-3">
          <Link href="/#newsletter" className="kicker hidden md:inline">
            Newsletter
          </Link>
          <Link href="/subscribe" className="kicker hidden text-accent sm:inline">
            Subscribe
          </Link>
          <Link
            href="/search"
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center border border-ink hover:bg-neutral-100"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
          </Link>

          <ThemeToggle />

          {/* account icon: works without JavaScript */}
          <details className="relative">
            <summary
              aria-label="Account"
              className="flex h-9 w-9 cursor-pointer list-none items-center justify-center border border-ink hover:bg-neutral-100 [&::-webkit-details-marker]:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </summary>
            <div className="absolute right-0 z-30 mt-2 w-56 border border-ink bg-white p-2 shadow-lg">
              {user ? (
                <>
                  <p className="kicker truncate border-b border-rule px-2 py-2 text-neutral-500">
                    {user.name}
                  </p>
                  {isStaff(user) && (
                    <Link href="/admin" className={menuLink}>
                      Admin panel
                    </Link>
                  )}
                  {isEditorOrAdmin(user) && (
                    <>
                      <Link href="/stats" className={menuLink}>
                        Site statistics
                      </Link>
                      <Link href="/gate-analysis" className={menuLink}>
                        Gate analysis
                      </Link>
                    </>
                  )}
                  {isEditorOrAdmin(user) && (
                    <Link href="/sports/teams-sync" className={menuLink}>
                      Sync teams
                    </Link>
                  )}
                  <Link href="/quiz/profile" className={menuLink}>
                    Quiz profile and payouts
                  </Link>
                  <div className="px-2 py-2">
                    <LogoutButton />
                  </div>
                </>
              ) : (
                <>
                  <Link href="/login" className={menuLink}>
                    Log in
                  </Link>
                  <Link href="/signup" className={menuLink}>
                    Create an account
                  </Link>
                </>
              )}
            </div>
          </details>

          {/* mobile and tablet menu */}
          <details className="relative xl:hidden">
            <summary className="kicker cursor-pointer list-none border border-ink px-3 py-2 [&::-webkit-details-marker]:hidden">
              Menu
            </summary>
            <ul className="absolute right-0 z-20 mt-2 max-h-[70vh] w-52 overflow-y-auto border border-ink bg-white p-2 shadow-lg">
              {mobile.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={menuLink}>
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/#newsletter" className={menuLink}>
                  Newsletter
                </Link>
              </li>
              <li>
                <Link href="/subscribe" className={`${menuLink} text-accent`}>
                  Subscribe
                </Link>
              </li>
            </ul>
          </details>
        </div>
      </div>

      {/* layer 2: shows only inside Sports, Tech or Our Stories */}
      <SectionSubNav />
    </header>
  )
}
