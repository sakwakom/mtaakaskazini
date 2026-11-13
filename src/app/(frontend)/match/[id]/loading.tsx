/** match/[id]/loading.tsx: skeleton while the match loads. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl animate-pulse space-y-4" aria-hidden="true">
      <div className="h-4 w-1/2 bg-neutral-200 dark:bg-neutral-800 rounded-sm" />
      <div className="h-24 w-full bg-neutral-200 dark:bg-neutral-800 rounded-sm" />
      <div className="h-10 w-2/3 bg-neutral-200 dark:bg-neutral-800 rounded-sm" />
      <div className="h-64 w-full bg-neutral-200 dark:bg-neutral-800 rounded-sm" />
    </div>
  )
}
