import Link from 'next/link'
import { ResetPasswordForm } from '@/components/AuthForms'
import { SmileChart } from '@/components/SmileChart'

export const dynamic = 'force-dynamic'

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams

  return (
    <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-10 py-6 md:grid-cols-12 md:gap-12 md:py-12">
      {/* Left editorial panel */}
      <div className="hidden md:col-span-6 md:flex md:flex-col md:justify-between lg:col-span-7">
        <div className="max-w-lg">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#83c68e]">
            Account Recovery
          </p>
          <h1 className="font-display text-[48px] uppercase leading-[0.98] text-white lg:text-[58px] text-balance">
            Choose a new password.
          </h1>
          <p className="mt-4 font-mono text-xs uppercase tracking-widest text-white/55">
            Set a fresh password of at least 8 characters to regain full account access.
          </p>
        </div>

        <div className="mt-10 border-t border-dotted border-white/15 pt-8">
          <SmileChart />
        </div>
      </div>

      {/* Right clean single-elevation form panel */}
      <div className="mx-auto w-full max-w-md md:col-span-6 lg:col-span-5">
        <div className="border border-dotted border-white/25 bg-[#0d1611] p-6 sm:p-8">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#83c68e] md:hidden">
            Account Recovery
          </p>
          <h2 className="font-display text-[32px] uppercase leading-none text-white">
            Reset password.
          </h2>
          <p className="mt-2 border-b border-dotted border-white/15 pb-6 font-mono text-xs text-white/55">
            Your new password takes effect immediately.
          </p>

          <div className="mt-6">
            <ResetPasswordForm initialToken={String(token ?? '')} />
          </div>

          <div className="mt-7 border-t border-dotted border-white/15 pt-6">
            <Link
              href="/login"
              className="btn-ghost flex min-h-[44px] w-full items-center justify-center px-4 py-3 text-center transition-colors"
            >
              Back to log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
