
'use client'
import { useActionState } from 'react'
import { postComment } from '@/app/(frontend)/actions'
import { Turnstile } from './Turnstile'

export function CommentForm({ articleId }: { articleId: number }) {
  const [state, action, pending] = useActionState(postComment, {})
  return (
    <form action={action} className="mb-8">
      <input type="hidden" name="articleId" value={articleId} />
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <textarea
        name="body"
        required
        maxLength={1000}
        rows={4}
        placeholder="Add to the conversation. Be respectful."
        className="w-full border border-ink p-3"
      />
      <Turnstile resetKey={state} />
      <button disabled={pending} className="kicker bg-ink px-4 py-3 text-white hover:bg-accent disabled:opacity-50">
        {pending ? 'Posting...' : 'Post comment'}
      </button>
      {state.message && <p className="kicker mt-2">{state.message}</p>}
    </form>
  )
}