import Link from 'next/link'
import { LoginForm } from '@/components/AuthForms'
import { SmileChart } from '@/components/SmileChart'

export default function LoginPage() {
  return (
    <div className="min-h-screen flex bg-[var(--color-background)]">
      {/* Left panel */}
      <div className="hidden md:flex items-center w-1/2 relative overflow-hidden">
        {/* Heading — absolute top-left, out of flow so it doesn't shift the smile */}
        <div className="absolute top-16 left-16 z-10 max-w-md">
          <p className="text-[var(--color-primary)] font-mono tracking-widest uppercase text-xs mb-4">
            Karibu Kaskazini
          </p>
          <h1 className="text-[var(--color-text)] font-display text-6xl mb-6 leading-tight">
            Find your
            <br />
            frequency.
          </h1>
          <p className="text-[var(--color-muted)] font-mono text-sm">
            The Numbers Are Smiling Because You Are Here.
          </p>
        </div>

        {/* Smile — vertically centered, inline with the login form on the right */}
        <div className="relative z-10 w-full px-16">
          <SmileChart />
        </div>

        {/* background glow */}
        <div className="absolute top-1/2 left-0 w-[600px] h-[600px] bg-[var(--color-primary)] opacity-[0.03] blur-3xl -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none" />
      </div>

      {/* Right panel — unchanged */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md neu-card">
          <h2 className="text-[var(--color-text)] font-display text-2xl mb-1">
            Start your session.
          </h2>
          <p className="text-[var(--color-muted)] font-mono text-xs mb-8">
            Welcome back to Kaskazini Intel.
          </p>

          <LoginForm />

          <div className="mt-8 pt-6 border-t border-[var(--neu-light)] text-center">
            <p className="text-[var(--color-muted)] font-mono text-xs mb-4">New to Kaskazini?</p>
            <Link
              href="/signup"
              className="block w-full min-h-[44px] px-4 py-3 border border-[var(--color-primary)]/40 text-[var(--color-primary)] font-mono text-sm uppercase tracking-wider hover:bg-[var(--color-primary)]/10 focus-visible:outline-2 focus-visible:outline-[var(--color-primary)] focus-visible:outline-offset-2 transition-colors text-center"
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
