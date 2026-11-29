export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading club">
      <div className="mb-[16px] h-[160px] animate-pulse rounded-[12px] bg-white/[0.06] motion-reduce:animate-none" />
      <div className="mb-[16px] h-[48px] animate-pulse rounded-[4px] bg-white/[0.06] motion-reduce:animate-none" />
      <div className="h-[320px] animate-pulse rounded-[12px] bg-white/[0.06] motion-reduce:animate-none" />
    </div>
  )
}
