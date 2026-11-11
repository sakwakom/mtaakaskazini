/**
 * Header.tsx
 * Layer 1 of the site menu. Works in light and dark mode.
 */
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin, isStaff } from '@/access/roles'
import { SECTIONS, SECTION_KEYS } from '@/lib/sections'
import { LogoutButton } from './LogoutButton'
import { ThemeToggle } from './ThemeToggle'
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
  'block px-3 py-2 text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-sm transition-colors'

export async function Header() {
  const user = await getCurrentUser()
  const mobile = [
    ...SECTION_KEYS.map((k) => ({ href: SECTIONS[k].base, label: SECTIONS[k].title })),
    ...EXTRA,
  ]

  return (
    <header className="border-b border-rule bg-paper sticky top-0 z-50 transition-colors duration-300">
      <div className="bg-ink py-2 border-b border-rule">
        <ul className="font-mono text-xs flex justify-center gap-4 text-white uppercase tracking-widest">
          {SECTION_KEYS.map((k, i) => (
            <li key={k} className="flex gap-4">
              {i > 0 && (
                <span aria-hidden="true" className="opacity-50">
                  |
                </span>
              )}
              <Link
                href={SECTIONS[k].base}
                prefetch={false}
                className="hover:text-accent transition-colors"
              >
                {SECTIONS[k].title}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3 md:gap-6 md:px-8">
        {/* Logo and Brand Name */}
        <Link href="/" aria-label="Kaskazini Intel home" className="hover:opacity-80">
          <Wordmark className="text-lg" />
        </Link>

        <nav className="hidden items-center gap-1 xl:flex ml-4">
          {EXTRA.filter((l) => l.desktop).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              prefetch={false}
              className="px-3 py-1.5 text-sm font-bold text-neutral-700 dark:text-neutral-300 hover:text-text hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition-all"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:gap-4">
          <Link
            href="/#newsletter"
            prefetch={false}
            className="font-mono text-xs uppercase text-neutral-500 hover:text-accent transition-colors hidden md:inline"
          >
            Newsletter
          </Link>
          <Link
            href="/subscribe"
            prefetch={false}
            className="font-mono text-xs uppercase text-white bg-accent hover:opacity-90 px-3 py-1.5 rounded transition-colors hidden sm:inline"
          >
            Subscribe
          </Link>
          <Link
            href="/search"
            prefetch={false}
            aria-label="Search"
            className="flex h-8 w-8 items-center justify-center border border-rule bg-paper rounded hover:border-accent text-neutral-500 hover:text-accent transition-all"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
          </Link>

          <ThemeToggle />

          <details className="relative">
            <summary
              aria-label="Account"
              className="flex h-8 w-8 cursor-pointer list-none items-center justify-center border border-rule bg-paper rounded hover:border-accent text-neutral-500 hover:text-accent transition-all [&::-webkit-details-marker]:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </summary>
            <div className="absolute right-0 z-30 mt-2 w-56 border border-rule bg-paper p-2 shadow-xl rounded-md">
              {user ? (
                <>
                  <p className="font-mono text-xs truncate border-b border-rule px-2 py-2 text-neutral-500">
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
                    </>
                  )}
                  {isEditorOrAdmin(user) && (
                    <Link href="/sports/teams-sync" prefetch={false} className={menuLink}>
                      Sync teams
                    </Link>
                  )}
                  {isStaff(user) && (
                    <>
                      <Link href="/match-desk" prefetch={false} className={menuLink}>
                        Match desk
                      </Link>
                    </>
                  )}
                  {isEditorOrAdmin(user) && (
                    <>
                      <Link href="/import-fixtures" prefetch={false} className={menuLink}>
                        Import fixtures
                      </Link>
                      <Link href="/import-raises" prefetch={false} className={menuLink}>
                        Import raises
                      </Link>
                    </>
                  )}
                  <Link href="/quiz/profile" prefetch={false} className={menuLink}>
                    Quiz profile
                  </Link>
                  <div className="px-2 py-2">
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

          <details className="relative xl:hidden">
            <summary className="font-mono text-xs cursor-pointer list-none border border-rule px-3 py-1.5 rounded text-neutral-700 dark:text-neutral-300 hover:text-text [&::-webkit-details-marker]:hidden">
              Menu
            </summary>
            <ul className="absolute right-0 z-20 mt-2 max-h-[70vh] w-52 overflow-y-auto border border-rule bg-paper p-2 shadow-xl rounded-md">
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
