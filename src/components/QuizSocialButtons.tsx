/**
 * QuizSocialButtons.tsx (client component)
 * Interactive Kudos toggle, one-way Follow button, and Embed snippet copy control.
 */
'use client'
import { useState, useTransition } from 'react'
import { toggleFollowPlayer, toggleQuizKudos } from '@/app/(frontend)/quiz/actions-social'

export function KudosButton({
  quizId,
  initialCount,
  initialLiked,
}: {
  quizId: number
  initialCount: number
  initialLiked: boolean
}) {
  const [count, setCount] = useState(initialCount)
  const [liked, setLiked] = useState(initialLiked)
  const [msg, setMsg] = useState('')
  const [pending, start] = useTransition()

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pending}
        aria-pressed={liked}
        onClick={() =>
          start(async () => {
            setMsg('')
            const res = await toggleQuizKudos(quizId)
            if (!res.ok) {
              setMsg(res.message)
              return
            }
            setLiked(res.liked)
            setCount(res.count)
          })
        }
        className={`kicker border border-ink px-4 py-2 transition-colors disabled:opacity-50 ${
          liked ? 'bg-ink text-white' : 'hover:bg-neutral-100'
        }`}
      >
        {liked ? 'Kudos given' : 'Give kudos'} ({count})
      </button>
      {msg && <span className="text-xs text-red-700">{msg}</span>}
    </span>
  )
}

export function FollowButton({
  username,
  initialCount,
  initialFollowing,
}: {
  username: string
  initialCount: number
  initialFollowing: boolean
}) {
  const [count, setCount] = useState(initialCount)
  const [following, setFollowing] = useState(initialFollowing)
  const [msg, setMsg] = useState('')
  const [pending, start] = useTransition()

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        aria-pressed={following}
        onClick={() =>
          start(async () => {
            setMsg('')
            const res = await toggleFollowPlayer(username)
            if (!res.ok) {
              setMsg(res.message)
              return
            }
            setFollowing(res.following)
            setCount(res.count)
          })
        }
        className={`kicker border border-ink px-4 py-2 disabled:opacity-50 ${
          following ? 'bg-neutral-100 text-ink hover:bg-neutral-200' : 'bg-ink text-white hover:bg-accent'
        }`}
      >
        {following ? 'Following' : 'Follow'}
      </button>
      <span className="kicker text-neutral-600 tabular-nums">
        {count} follower{count === 1 ? '' : 's'}
      </span>
      {msg && <span className="text-xs text-red-700">{msg}</span>}
    </div>
  )
}

export function EmbedSnippetButton({ slug, title }: { slug: string; title: string }) {
  const [copied, setCopied] = useState(false)

  async function copyEmbed() {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const safeTitle = title.replace(/"/g, '&quot;')
    const code = `<iframe src="${origin}/quiz/embed/${slug}" title="${safeTitle}" width="100%" height="520" style="border:1px solid #111;max-width:680px;" loading="lazy"></iframe>`
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button
      type="button"
      onClick={copyEmbed}
      className="kicker border border-ink px-4 py-2 hover:bg-neutral-100"
    >
      {copied ? 'Embed code copied' : 'Copy embed code'}
    </button>
  )
}
