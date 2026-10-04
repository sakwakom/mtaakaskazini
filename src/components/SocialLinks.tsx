/**
 * SocialLinks.tsx
 * Row of clickable social badges (X, LinkedIn, Facebook, Bluesky) for a user. Shows only
 * the accounts the user has filled in. Used in the author box and on author pages.
 */
import { socialLinks, type SocialUser } from '@/lib/social'

export function SocialLinks({ user }: { user: SocialUser }) {
  const links = socialLinks(user)
  if (links.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-2">
      {links.map((l) => (
        <li key={l.key}>
          <a
            href={l.href}
            target="_blank"
            rel="noopener noreferrer me"
            aria-label={l.label}
            title={l.label}
            className="kicker flex h-9 min-w-9 items-center justify-center border border-ink px-2 hover:bg-ink hover:text-white"
          >
            {l.short}
          </a>
        </li>
      ))}
    </ul>
  )
}
