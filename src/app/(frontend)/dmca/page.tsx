/**
 * dmca/page.tsx
 * Copyright / DMCA takedown procedure for submitted media, logos, or editorial assets.
 */
import Link from 'next/link'

export const metadata = {
  title: 'DMCA & Copyright Takedowns',
  description: 'How to submit a copyright or media takedown notice to Kaskazini Intel.',
}

const H = 'headline mb-2 mt-8 text-2xl leading-tight text-balance'

export default function DmcaPage() {
  return (
    <div className="mx-auto max-w-3xl py-8">
      <p className="kicker text-neutral-600 dark:text-neutral-300">Last updated 25 December 2026</p>
      <h1 className="headline mb-4 text-5xl leading-[0.95] text-balance">
        DMCA &amp; Takedown Policy
      </h1>
      <p className="mb-4">
        Kaskazini Intel respects intellectual property rights and promptly reviews claims regarding
        uploaded logos, photos, embeds, or user-submitted content.
      </p>

      <h2 className={H}>How to submit a takedown request</h2>
      <p className="mb-3">
        Send a written notice through our{' '}
        <Link href="/contact" className="text-accent hover:underline">
          contact form
        </Link>{' '}
        with the subject line <strong>&ldquo;Copyright / DMCA Notice&rdquo;</strong> containing:
      </p>
      <ul className="mb-3 list-disc space-y-2 pl-6">
        <li>Identification of the copyrighted work claimed to be infringed.</li>
        <li>The exact URL on Kaskazini Intel where the material appears.</li>
        <li>Your name, organisation (if applicable), and return email address.</li>
        <li>
          A good-faith statement that the contested use is not authorised by the rights holder,
          its agent, or applicable law.
        </li>
      </ul>

      <h2 className={H}>Review &amp; response</h2>
      <p className="mb-3">
        Valid notices are reviewed by our editorial desk and removed or replaced promptly when
        warranted. Counter-notices with supporting documentation may be sent through the same
        channel.
      </p>
    </div>
  )
}
