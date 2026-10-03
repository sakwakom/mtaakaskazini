import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { CommentForm } from './CommentForm'

export async function CommentSection({ articleId }: { articleId: number }) {
  const payload = await getPayloadClient()
  const user = await getCurrentUser()
  const { docs } = await payload.find({
    collection: 'comments',
    where: { and: [{ article: { equals: articleId } }, { status: { equals: 'approved' } }] },
    sort: '-createdAt',
    limit: 50,
    depth: 1,
  })

  return (
    <section className="mt-12 border-t-4 border-ink pt-6">
      <h3 className="kicker mb-4">Comments ({docs.length})</h3>

      {user && user._verified ? (
        <CommentForm articleId={articleId} />
      ) : user ? (
        <p className="kicker mb-6">
          Please verify your email to join the conversation. Check your inbox.
        </p>
      ) : (
        <p className="mb-6">
          <Link href="/login" className="underline">
            Log in
          </Link>{' '}
          or{' '}
          <Link href="/signup" className="underline">
            create a free account
          </Link>{' '}
          to comment.
        </p>
      )}

      {docs.map((c) => (
        <div key={c.id} className="border-t border-rule py-4">
          <p className="kicker text-neutral-500">
            {typeof c.user === 'object' ? c.user.name : 'Reader'} ·{' '}
            {new Date(c.createdAt).toLocaleDateString('en-KE', { dateStyle: 'medium' })}
          </p>
          {/* rendered as plain text, so HTML or scripts in a comment can never run */}
          <p className="mt-1 whitespace-pre-wrap">{c.body}</p>
        </div>
      ))}
    </section>
  )
}
