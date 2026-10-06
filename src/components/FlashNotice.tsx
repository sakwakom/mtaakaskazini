/**
 * FlashNotice.tsx
 * The small message box that shows the ?msg= text sent back by the jobs and events forms.
 */
export function FlashNotice({ msg }: { msg?: string }) {
  if (!msg) return null
  return (
    <p role="status" className="kicker mb-4 border-l-4 border-accent bg-neutral-50 p-3">
      {msg.slice(0, 300)}
    </p>
  )
}
