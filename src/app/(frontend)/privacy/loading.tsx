/** privacy/loading.tsx: skeleton shown while the page loads. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl animate-pulse" aria-hidden="true">
      <div className="mb-4 h-3 w-40 rounded-sm bg-neutral-200 dark:bg-neutral-800" />
      <div className="mb-6 h-12 w-64 rounded-sm bg-neutral-200 dark:bg-neutral-800" />
      <div className="mb-3 h-4 w-full rounded-sm bg-neutral-200 dark:bg-neutral-800" />
      <div className="mb-3 h-4 w-5/6 rounded-sm bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-4 w-2/3 rounded-sm bg-neutral-200 dark:bg-neutral-800" />
    </div>
  )
}