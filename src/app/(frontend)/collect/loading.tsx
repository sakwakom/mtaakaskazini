export default function CollectLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-4 h-4 w-32 animate-pulse rounded-sm bg-white/10" />
      <div className="mb-8 h-12 w-72 animate-pulse rounded-sm bg-white/10" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-36 animate-pulse rounded-sm border border-white/15 bg-[#0a0f0c]" />
        <div className="h-36 animate-pulse rounded-sm border border-white/15 bg-[#0a0f0c]" />
      </div>
    </div>
  )
}