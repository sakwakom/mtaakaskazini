/**
 * EmbedFrame.tsx (client component)
 * Click-to-load wrapper for third-party embeds. The reader sees a placeholder with the
 * provider's name, and nothing is requested from the provider until they click "Load".
 * The address is re-checked against the allow-list before the frame is shown.
 */
'use client'
import { useState } from 'react'
import { isAllowedEmbed } from '@/lib/embeds'

type Props = { src: string; height: number; provider: string; href: string; title: string }

export function EmbedFrame({ src, height, provider, href, title }: Props) {
  const [on, setOn] = useState(false)
  if (!isAllowedEmbed(src)) return null

  if (!on) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 border border-rule bg-neutral-50 p-6 text-center"
        style={{ minHeight: Math.min(height, 260) }}
      >
        <p className="kicker">{provider} content</p>
        <p className="max-w-md text-sm text-neutral-700">
          This loads content from {provider}, which may set cookies and track visitors.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            onClick={() => setOn(true)}
            className="kicker bg-ink px-4 py-3 text-white hover:bg-accent"
          >
            Load content
          </button>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="kicker border border-ink px-4 py-3 hover:bg-neutral-100"
          >
            Open on {provider}
          </a>
        </div>
      </div>
    )
  }

  return (
    <iframe
      src={src}
      title={title}
      loading="lazy"
      className="w-full border border-rule"
      style={{ height }}
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  )
}
