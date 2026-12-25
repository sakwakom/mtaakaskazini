/**
 * ShareBar.tsx (client component)
 * Reusable social sharing bar for quizzes, results, groups, challenges, leagues, tournaments,
 * series, and the sitewide leaderboard. Supports Copy Link, native Web Share API, WhatsApp, and X.
 */
'use client'
import { useState } from 'react'

type ShareBarProps = {
  /** Relative path (e.g. "/quiz/my-quiz") or full URL. */
  path: string
  /** Title or short headline to share. */
  title: string
  /** Optional custom message text placed before the link. */
  text?: string
  /** Compact inline layout label. */
  label?: string
}

export function ShareBar({ path, title, text, label = 'Share' }: ShareBarProps) {
  const [copied, setCopied] = useState(false)

  function getUrl(): string {
    if (/^https?:\/\//i.test(path)) return path
    if (typeof window !== 'undefined') {
      const origin = window.location.origin
      return `${origin}${path.startsWith('/') ? path : `/${path}`}`
    }
    return path
  }

  function getMessage(): string {
    return (text || title).trim()
  }

  async function onCopy() {
    const url = getUrl()
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      const input = document.createElement('input')
      input.value = url
      document.body.appendChild(input)
      input.select()
      try {
        document.execCommand('copy')
        setCopied(true)
        setTimeout(() => setCopied(false), 2200)
      } finally {
        document.body.removeChild(input)
      }
    }
  }

  async function onNativeShare() {
    const url = getUrl()
    const msg = getMessage()
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text: msg, url })
        return
      } catch {
        // User cancelled or browser rejected share sheet; ignore cleanly
      }
    }
    await onCopy()
  }

  function onOpenWhatsApp() {
    const url = getUrl()
    const msg = `${getMessage()} ${url}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  function onOpenX() {
    const url = getUrl()
    const q = new URLSearchParams({ text: getMessage(), url })
    window.open(`https://twitter.com/intent/tweet?${q.toString()}`, '_blank', 'noopener,noreferrer')
  }

  const btnCls =
    'kicker border border-ink px-3 py-2 text-[11px] hover:bg-ink hover:text-white transition-colors'

  return (
    <div className="my-4 flex flex-wrap items-center gap-2" aria-label={label}>
      <span className="kicker mr-1 text-neutral-500">{label}</span>
      <button type="button" onClick={onCopy} className={btnCls}>
        {copied ? 'Copied!' : 'Copy link'}
      </button>
      <button type="button" onClick={onNativeShare} className={btnCls}>
        Share…
      </button>
      <button type="button" onClick={onOpenWhatsApp} className={btnCls}>
        WhatsApp
      </button>
      <button type="button" onClick={onOpenX} className={btnCls}>
        X
      </button>
    </div>
  )
}
