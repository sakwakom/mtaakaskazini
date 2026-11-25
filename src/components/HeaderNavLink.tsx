'use client'
/**
 * HeaderNavLink.tsx
 * One top-menu label in the Header. Lime green (#83c68e) while the pointer is on the label or its
 * dropdown, and it STAYS lime (with an underline) while you are on any page that belongs to that menu.
 * `match` is the list of paths the menu owns, worked out in Header.tsx.
 */
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const hit = (pathname: string, p: string) =>
  p === '/' ? pathname === '/' : pathname === p || pathname.startsWith(`${p}/`)

export function HeaderNavLink({
  href,
  label,
  match,
}: {
  href: string
  label: string
  match: string[]
}) {
  const pathname = usePathname() ?? ''
  const active = match.some((p) => hit(pathname, p))
  return (
    <Link
      href={href}
      prefetch={false}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center gap-1.5 px-3 py-2 font-mono text-[13px] uppercase tracking-widest transition-colors ${
        active
          ? 'text-[#83c68e] bg-[#83c68e]/10 shadow-[inset_0_-2px_0_#83c68e]'
          : 'text-white/60 group-hover:text-[#83c68e] group-hover:bg-[#83c68e]/10'
      }`}
    >
      {label}
      <svg
        className="h-3 w-3 stroke-current stroke-2 fill-none transition-transform group-hover:rotate-180"
        viewBox="0 0 24 24"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </Link>
  )
}
