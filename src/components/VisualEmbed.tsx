/**
 * VisualEmbed.tsx
 * Shows an external embed (Datawrapper, Flourish, Tableau, YouTube...) in a sandboxed
 * frame. The address is re-checked against the allow-list at render time, so a bad
 * address can never reach the page, even if it was saved some other way.
 */
import { isAllowedEmbed } from '@/lib/embeds'

export function VisualEmbed({
  url,
  height = 450,
  title,
}: {
  url: string
  height?: number | null
  title: string
}) {
  if (!isAllowedEmbed(url)) return null
  const h = Math.min(Math.max(height ?? 450, 200), 1200)
  return (
    <iframe
      src={url}
      title={title}
      loading="lazy"
      className="w-full border border-rule"
      style={{ height: h }}
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  )
}
