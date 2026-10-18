/**
 * not-found.tsx
 * The page shown when a page or story does not exist: a short message, a search box and links
 * to the home page and the main sections.
 */
import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="kicker">Error 404</p>
      <h1 className="headline mb-4 text-6xl">Page not found</h1>
      <p className="mb-6 text-neutral-700">
        The page may have moved or never existed. Try a search, or head to one of the sections.
      </p>
      <form action="/search" role="search" className="mb-6 flex gap-2">
        <input
          name="q"
          placeholder="Search stories"
          aria-label="Search stories"
          className="min-w-0 flex-1 border border-ink p-3"
        />
        <button className="kicker bg-ink px-6 text-white hover:bg-accent">Search</button>
      </form>
      <p className="kicker flex flex-wrap justify-center gap-4">
        <Link href="/" className="underline">
          Home
        </Link>
        <Link href="/sports" className="underline">
          Sports
        </Link>
        <Link href="/tech" className="underline">
          Tech
        </Link>
        <Link href="/our-stories" className="underline">
          Our Stories
        </Link>
      </p>
    </div>
  )
}
