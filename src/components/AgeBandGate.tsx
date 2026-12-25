'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import { generateSafePlayNickname, resolveAgeBand } from '@/lib/quizSafety'

const STORAGE_KEY = 'ki_quiz_birth_year'
const NICK_KEY = 'ki_quiz_safe_nickname'

function subscribeStorage(cb: () => void) {
  window.addEventListener('storage', cb)
  window.addEventListener('ki-age-gate-change', cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener('ki-age-gate-change', cb)
  }
}

function readStoredYear(): string {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function readStoredNick(): string {
  try {
    let nick = window.sessionStorage.getItem(NICK_KEY)
    if (!nick) {
      nick = generateSafePlayNickname()
      window.sessionStorage.setItem(NICK_KEY, nick)
    }
    return nick
  } catch {
    return 'Swift Cheetah #42'
  }
}

export function AgeBandGate({ children }: { children: React.ReactNode }) {
  const storedYear = useSyncExternalStore(subscribeStorage, readStoredYear, () => '')
  const safeNick = useSyncExternalStore(subscribeStorage, readStoredNick, () => '')
  const [inputYear, setInputYear] = useState('')
  const [error, setError] = useState('')

  const currentYear = new Date().getUTCFullYear()
  const activeBand = storedYear ? resolveAgeBand(storedYear) : null

  function saveBirthYear(e: React.FormEvent) {
    e.preventDefault()
    const band = resolveAgeBand(inputYear)
    if (!band) {
      setError(`Enter a valid birth year between 1910 and ${currentYear}.`)
      return
    }
    setError('')
    try {
      window.sessionStorage.setItem(STORAGE_KEY, String(Math.floor(Number(inputYear))))
      if (band === 'under13' || band === '13-17') {
        if (!window.sessionStorage.getItem(NICK_KEY)) {
          window.sessionStorage.setItem(NICK_KEY, generateSafePlayNickname())
        }
      }
      window.dispatchEvent(new Event('ki-age-gate-change'))
    } catch {
      // sessionStorage unavailable
    }
  }

  function resetYear() {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY)
      window.dispatchEvent(new Event('ki-age-gate-change'))
    } catch {
      // ignore
    }
    setInputYear('')
    setError('')
  }

  if (!activeBand) {
    return (
      <div className="border border-rule bg-neutral-50 p-5 dark:bg-neutral-900">
        <p className="kicker mb-1 text-neutral-500">Quick setup</p>
        <h2 className="headline mb-2 text-2xl">Enter your birth year</h2>
        <p className="mb-4 text-sm text-neutral-700 dark:text-neutral-300">
          This helps us pick the right play experience for you. It is stored only for this browser
          session before creating a profile.
        </p>
        <form onSubmit={saveBirthYear} className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            inputMode="numeric"
            min={1910}
            max={currentYear}
            value={inputYear}
            onChange={(e) => setInputYear(e.target.value)}
            placeholder="e.g. 1998"
            aria-label="Birth year"
            className="w-36 border border-ink bg-paper p-2 text-sm tabular-nums"
          />
          <button
            type="submit"
            className="kicker bg-ink px-4 py-2.5 text-white hover:bg-accent"
          >
            Continue
          </button>
        </form>
        {error && <p className="mt-2 text-xs text-accent">{error}</p>}
      </div>
    )
  }

  if (activeBand === 'under13') {
    return (
      <div className="border border-rule bg-neutral-50 p-5 dark:bg-neutral-900">
        <p className="kicker mb-1 text-emerald-700 dark:text-emerald-400">Safe Play Mode</p>
        <h2 className="headline mb-2 text-2xl">Welcome, {safeNick || 'Guest Explorer'}!</h2>
        <p className="mb-4 text-sm text-neutral-700 dark:text-neutral-300">
          You are all set to play Kaskazini Intel quizzes immediately in Safe Play mode — no
          email, phone number, or public leaderboard profile is collected or saved. Your scores stay
          private on this device for this session.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/quiz" className="kicker bg-ink px-4 py-2.5 text-white hover:bg-accent">
            Play quizzes now →
          </Link>
          <button type="button" onClick={resetYear} className="kicker underline text-neutral-600">
            Change birth year
          </button>
        </div>
      </div>
    )
  }

  if (activeBand === '13-17') {
    return (
      <div className="space-y-4">
        <div className="border border-rule bg-neutral-50 p-4 dark:bg-neutral-900">
          <p className="kicker mb-1 text-neutral-600">Youth Safe Play</p>
          <p className="mb-2 text-sm text-neutral-700 dark:text-neutral-300">
            You can jump straight into public quizzes right now as <strong>{safeNick}</strong>{' '}
            without creating a public leaderboard entry, or register a private account below (kept
            off public leaderboards and Elo until a parent, guardian, or club verifies your
            profile).
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/quiz" className="kicker border border-ink px-3 py-2 hover:bg-neutral-100">
              Play without an account →
            </Link>
            <button type="button" onClick={resetYear} className="kicker underline text-neutral-500">
              Change birth year
            </button>
          </div>
        </div>
        <div data-age-band="13-17" data-birth-year={storedYear}>
          <input type="hidden" name="birthYear" value={storedYear} form="quiz-profile-form" />
          {children}
        </div>
      </div>
    )
  }

  return (
    <div data-age-band="18+" data-birth-year={storedYear}>
      <div className="mb-3 flex justify-end">
        <button type="button" onClick={resetYear} className="kicker text-[11px] underline text-neutral-500">
          Birth year: {storedYear} (change)
        </button>
      </div>
      <input type="hidden" name="birthYear" value={storedYear} form="quiz-profile-form" />
      {children}
    </div>
  )
}
