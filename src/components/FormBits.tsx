/**
 * FormBits.tsx
 * Shared form styling: the input class and a labelled field wrapper.
 */
export const inputCls = 'w-full border border-ink p-2'

export function Field({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <label className="mb-3 block">
      <span className="kicker mb-1 block text-neutral-500">{t}</span>
      {children}
    </label>
  )
}
