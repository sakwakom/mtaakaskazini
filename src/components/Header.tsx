
import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth'
import { LogoutButton } from './LogoutButton'

export async function Header() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'categories',
    where: {
      and: [{ showInMenu: { equals: true } }, { parent: { exists: false } }],
    },
    sort: 'menuOrder',
    limit: 12,
  })
    const user = await getCurrentUser()
  return (
    <header className="border-b border-ink">
      <div className="bg-ink py-2 text-center">
        <span className="kicker text-white">Sports · Tech · People</span>
      </div>
      <div className="mx-auto flex max-w-[1400px] items-center gap-8 px-4 py-4 md:px-8">
        <Link href="/" className="headline text-3xl md:text-4xl">
          MTAA<span className="text-accent">KASKAZINI</span>
        </Link>
        <nav className="hidden gap-6 md:flex">
          {docs.map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`} className="kicker hover:underline">
              {c.title}
            </Link>
          ))}

                  <span className="text-neutral-300">|</span>
          <Link href="/section/features" className="kicker hover:underline">Features</Link>
          <Link href="/section/our-people" className="kicker hover:underline">Our People</Link>
          <Link href="/section/press-releases" className="kicker hover:underline">Press</Link>
        </nav>
        <div className="ml-auto flex items-center gap-4">
            {user ? (
                <>
                <span className="kicker">Hi, {user.name?.split(' ')[0]}</span>
                <LogoutButton />
                </>
            ) : (
        <Link href="/login" className="kicker">Log in</Link>
            )}
        <Link href="/#newsletter" className="kicker">Newsletter</Link>
        <Link href="/subscribe" className="kicker text-accent">Subscribe</Link>
</div>
      </div>
    </header>
  )
}