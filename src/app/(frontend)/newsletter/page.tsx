import Link from 'next/link'
import { NewsletterForm } from '@/components/NewsletterForm'
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'

export default async function NewsletterPage() {
  const payload = await getPayloadClient()
  const sent = await payload.find({
    collection: 'newsletters',
    where: { status: { equals: 'sent' } },
    sort: '-sentAt',
    limit: 30,
    depth: 0,
    overrideAccess: true,
  })
  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="kicker">Newsletter</p>
      <h1 className="headline mb-4 text-6xl">The Kaskazini Intel Newsletter</h1>
      <p className="mb-6 text-lg text-neutral-700">
        Sports, tech and people stories, daily or weekly.
      </p>
      <NewsletterForm />
      <h2 className="kicker mt-12 mb-3 border-b border-ink pb-2">Past issues</h2>
      {sent.docs.map((n) => (
        <Link
          key={n.id}
          href={`/newsletter/${n.id}`}
          className="headline block border-b border-rule py-3 text-2xl hover:underline"
        >
          {n.subject}
        </Link>
      ))}
      {sent.docs.length === 0 && <p className="kicker">No issues yet.</p>}
    </div>
  )
}
