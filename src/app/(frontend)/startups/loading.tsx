/** startups/loading.tsx: KPI strip and charts. */
export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-hidden="true">
      <div className="space-y-3 border-b border-rule pb-4">
        <div className="h-3 w-24 bg-neutral-200 dark:bg-neutral-800 rounded-sm" />
        <div className="h-12 w-2/3 bg-neutral-200 dark:bg-neutral-800 rounded-sm" />
        <div className="h-4 w-1/2 bg-neutral-200 dark:bg-neutral-800 rounded-sm" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-20 rounded-sm border border-rule bg-neutral-50 dark:bg-neutral-900/50" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-64 rounded-sm border border-rule bg-neutral-50 dark:bg-neutral-900/50" />
        ))}
      </div>
    </div>
  )
}