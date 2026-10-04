/**
 * AuthorBox.tsx
 * The "About the author" box under an article: photo, name (links to the author's page
 * with all their stories), bio and clickable social badges.
 */
import Link from 'next/link'
import type { User } from '@/payload-types'
import { SocialLinks } from './SocialLinks'

export function AuthorBox({ author }: { author: User }) {
  const avatar = typeof author.avatar === 'object' && author.avatar ? author.avatar.url : null
  return (
    <section className="mt-10 border-t-4 border-ink pt-5" aria-label="About the author">
      <p className="kicker mb-3 text-neutral-500">About the author</p>
      <div className="flex flex-col gap-4 sm:flex-row">
        {avatar && (
          <img src={avatar} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover" />
        )}
        <div>
          <Link href={`/author/${author.id}`} className="headline text-2xl hover:underline">
            {author.name}
          </Link>
          {author.bio && <p className="mt-2 max-w-2xl text-neutral-700">{author.bio}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <SocialLinks user={author} />
            <Link href={`/author/${author.id}`} className="kicker underline">
              All stories by {author.name}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
