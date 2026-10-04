/**
 * Header.tsx
 * The site header: top strip, wordmark, category menu (read from the database), links to
 * Features, Our People, Data, Scores and Press, a mobile drop-down menu, and the
 * login / logout and newsletter links.
 */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { LogoutButton } from './LogoutButton'

const EXTRA = [
  { href: '/section/features', label: 'Features' },
  { href: '/section/our-people', label: 'Our People' },
  { href: '/data', label: 'Data' },
  { href: '/livescores', label: 'Scores' },
  { href: '/section/press-releases', label: 'Press' },
]

export async function Header() {
  const payload = await getPayloadClient()
  const user = await getCurrentUser()
  const { docs } = await payload.find({
    collection: 'categories',
    where: { and: [{ showInMenu: { equals: true } }, { parent: { exists: false } }] },
    sort: 'menuOrder',
    limit: 12,
  })

  const links = [...docs.map((c) => ({ href: `/category/${c.slug}`, label: c.title })), ...EXTRA]

  return (
    <header className="border-b border-ink">
      <div className="bg-ink py-2 text-center">
        <span className="kicker text-white">Sports · Tech · People</span>
      </div>

      <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-4 md:gap-8 md:px-8">
        <Link href="/" className="headline text-3xl md:text-4xl">
          MTAA<span className="text-accent">KASKAZINI</span>
        </Link>

        <nav className="hidden items-center gap-5 lg:flex">
          {docs.map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`} className="kicker hover:underline">
              {c.title}
            </Link>
          ))}
          <span className="text-neutral-300">|</span>
          {EXTRA.map((l) => (
            <Link key={l.href} href={l.href} className="kicker hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 md:gap-4">
          {user ? (
            <>
              <span className="kicker hidden sm:inline">Hi, {user.name?.split(' ')[0]}</span>
              <LogoutButton />
            </>
          ) : (
            <Link href="/login" className="kicker">
              Log in
            </Link>
          )}
          <Link href="/#newsletter" className="kicker hidden sm:inline">
            Newsletter
          </Link>
          <Link href="/subscribe" className="kicker text-accent">
            Subscribe
          </Link>

          {/* mobile menu: works without JavaScript */}
          <details className="relative lg:hidden">
            <summary className="kicker cursor-pointer list-none border border-ink px-3 py-2 [&::-webkit-details-marker]:hidden">
              Menu
            </summary>
            <ul className="absolute right-0 z-20 mt-2 w-52 border border-ink bg-white p-2 shadow-lg">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="kicker block px-2 py-2 hover:bg-neutral-100">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/#newsletter" className="kicker block px-2 py-2 hover:bg-neutral-100">
                  Newsletter
                </Link>
              </li>
            </ul>
          </details>
        </div>
      </div>
    </header>
  )
}
