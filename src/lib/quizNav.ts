/**
 * quizNav.ts
 * Redirect helpers for the quiz server actions. go() sends the reader back to a page with
 * an optional message (?msg=...). safeBack() only allows addresses inside /quiz, so a form
 * can never redirect someone to another site.
 */
import { redirect } from 'next/navigation'

export const safeBack = (v: unknown, fallback = '/quiz') => {
  const s = String(v ?? '')
  return s.startsWith('/quiz') && !s.startsWith('//') && !s.includes('\\') ? s : fallback
}

export function go(back: string, msg?: string): never {
  const sep = back.includes('?') ? '&' : '?'
  redirect(msg ? `${back}${sep}msg=${encodeURIComponent(msg.slice(0, 250))}` : back)
}
