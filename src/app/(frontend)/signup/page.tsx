import Link from 'next/link'
import { SignUpForm } from '@/components/AuthForms'
import { SmileChart } from '@/components/SmileChart'

export default function SignUpPage() {
  return (
    <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-10 py-6 md:grid-cols-12 md:gap-12 md:py-12">
      {/* Left editorial panel */}
      <div className="hidden md:col-span-6 md:flex md:flex-col md:justify-between lg:col-span-7">
        <div className="max-w-lg">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#83c68e]">
            Karibu Kaskazini
          </p>
          <h1 className="font-display text-[48px] uppercase leading-[0.98] text-white lg:text-[58px] text-balance">
            Join the briefing.
          </h1>
          <p className="mt-4 font-mono text-xs uppercase tracking-widest text-white/55">
            Comment on stories, enter quizzes, and activate Data Engine access.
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
            Karibu Kaskazini
          </p>
          <h2 className="font-display text-[32px] uppercase leading-none text-white">
            Create an account.
          </h2>
          <p className="mt-2 border-b border-dotted border-white/15 pb-6 font-mono text-xs text-white/55">
            Free reader access across sports, tech, and data stories.
          </p>

          <div className="mt-6">
            <SignUpForm />
          </div>

          <div className="mt-7 border-t border-dotted border-white/15 pt-6">
            <p className="mb-3 text-center font-mono text-[11px] uppercase tracking-widest text-white/50">
              Already registered?
            </p>
            <Link
              href="/login"
              className="btn-ghost flex min-h-[44px] w-full items-center justify-center px-4 py-3 text-center transition-colors"
            >
              Log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}