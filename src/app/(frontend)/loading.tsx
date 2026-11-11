export default function Loading() {
  return (
    <div className="animate-pulse space-y-8">
      {/* Header Skeleton */}
      <div className="space-y-4 border-b border-rule pb-4">
        <div className="h-12 w-2/3 bg-neutral-200 dark:bg-neutral-800 rounded-sm" />
        <div className="h-4 w-1/3 bg-neutral-200 dark:bg-neutral-800 rounded-sm" />
      </div>

      {/* KPI Strip Skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-md border border-rule bg-neutral-50 dark:bg-neutral-900/50 p-4"
          />
        ))}
      </div>

      {/* Main Content Skeleton */}
      <div className="grid gap-6 lg:grid-cols-2">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-64 rounded-md border border-rule bg-neutral-50 dark:bg-neutral-900/50 p-4"
          />
        ))}
      </div>
    </div>
  )
}
