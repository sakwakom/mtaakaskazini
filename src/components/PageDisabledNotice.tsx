import Link from 'next/link'

export function PageDisabledNotice({
  title = 'Section temporarily unavailable',
  message = 'This page has been paused by the editorial team. Please check back soon.',
}: {
  title?: string
  message?: string
}) {
  return (
    <section className="mx-auto max-w-xl py-16 text-center">
      <p className="kicker mb-3 text-accent">Temporarily Offline</p>
      <h1 className="headline mb-4 text-4xl sm:text-5xl">{title}</h1>
      <p className="mx-auto mb-8 max-w-md font-sans text-base text-neutral-600 dark:text-neutral-300">
        {message}
      </p>
      <Link href="/" className="btn-cta inline-flex">
        Back to homepage
      </Link>
    </section>
  )
}
