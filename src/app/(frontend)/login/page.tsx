import Link from 'next/link'
import { LoginForm } from '@/components/AuthForms'

export default function LoginPage() {
  // 12 bars for the animated graph
  const bars = [40, 70, 100, 60, 90, 50, 80, 110, 70, 50, 90, 40]

  return (
    <div className="min-h-screen flex bg-[#0a0f0c]">
      {/* Left Panel: Animated Graph */}
      <div className="hidden md:flex flex-col justify-between w-1/2 p-16 relative overflow-hidden">
        <div className="relative z-10">
          <p className="text-[#83c68e] font-mono tracking-widest uppercase text-xs mb-4">
            Karibu Kaskazini
          </p>
          <h1 className="text-white font-display text-6xl mb-6 leading-tight">
            Find your
            <br />
            frequency.
          </h1>
          <p className="text-gray-400 font-mono text-sm max-w-sm">
            The Numbers Are Smiling Because You Are Here.
          </p>
        </div>

        <div className="h-64 w-full flex items-end gap-3 relative z-10">
          {bars.map((height, i) => (
            <div key={i} className="flex-1 bg-[#1a2e22] rounded-t relative overflow-hidden">
              <div
                className="absolute bottom-0 w-full bg-[#83c68e] opacity-80 animate-pulse"
                style={{
                  height: `${height}%`,
                  animationDelay: `${i * 0.15}s`,
                  animationDuration: '2.5s',
                }}
              />
            </div>
          ))}
        </div>

        {/* Subtle background glow */}
        <div className="absolute top-1/2 left-0 w-[600px] h-[600px] bg-[#83c68e] opacity-[0.03] blur-3xl -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none" />
      </div>

      {/* Right Panel: Neumorphic Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md neu-card">
          <h3 className="text-white font-display text-2xl mb-1">Start your session.</h3>
          <p className="text-gray-400 font-mono text-xs mb-8">Welcome back to Kaskazini Intel.</p>

          <LoginForm />

          <div className="mt-8 pt-6 border-t border-[#1b2e23] text-center">
            <p className="text-gray-500 font-mono text-xs mb-4">New to Kaskazini?</p>
            <Link
              href="/signup"
              className="block w-full neu-btn-green font-bold uppercase tracking-wider text-sm py-4 rounded-lg text-center"
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
