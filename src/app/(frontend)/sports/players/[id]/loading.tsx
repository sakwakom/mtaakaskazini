/** sports/players/[id]/loading.tsx: skeleton while a player loads. */
export default function Loading() {
  const b = 'bg-neutral-200 dark:bg-neutral-800 rounded-sm'
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-4" aria-hidden="true">
      <div className={`h-3 w-20 ${b}`} />
      <div className={`h-12 w-2/3 ${b}`} />
      <div className={`h-4 w-1/2 ${b}`} />
      <div className={`h-64 w-full ${b}`} />
    </div>
  )
}