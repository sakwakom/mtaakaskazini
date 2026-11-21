export default function CollectLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-4 h-4 w-32 animate-pulse rounded-sm bg-neutral-200 dark:bg-neutral-800" />
      <div className="mb-8 h-12 w-72 animate-pulse rounded-sm bg-neutral-200 dark:bg-neutral-800" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-36 animate-pulse rounded-sm border border-rule bg-paper" />
        <div className="h-36 animate-pulse rounded-sm border border-rule bg-paper" />
      </div>
    </div>
  )
}