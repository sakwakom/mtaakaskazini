import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { renderBody } from '@/lib/newsletterTemplate'
import { sanitizeNewsletterHtml } from '@/lib/htmlSanitizer'

export const dynamic = 'force-dynamic'

export default async function NewsletterView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const numId = Number(id)
  if (Number.isNaN(numId)) notFound()

  const payload = await getPayloadClient()
  const n = await payload
    .findByID({ collection: 'newsletters', id: numId, depth: 2, overrideAccess: true })
    .catch(() => null)
  const user = await getCurrentUser()

  // the public sees sent issues only; editors can preview drafts
  if (!n || (n.status !== 'sent' && !isEditorOrAdmin(user))) notFound()

  const safeHtml = sanitizeNewsletterHtml(renderBody(n, null))
  return <div dangerouslySetInnerHTML={{ __html: safeHtml }} />
}
