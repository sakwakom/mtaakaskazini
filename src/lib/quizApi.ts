/**
 * quizApi.ts
 * Pulls ready-made questions from Open Trivia DB (opentdb.com), a free quiz API that needs
 * no key. Lists the topics players can choose from and converts the answer to our format.
 * Questions are licensed CC BY-SA 4.0, so the quiz shows an attribution line.
 */
import { shuffleOptions, type GenQuestion } from './quizCore'

export const TOPICS = [
  { id: 9, label: 'General knowledge' },
  { id: 21, label: 'Sports' },
  { id: 18, label: 'Computers and tech' },
  { id: 17, label: 'Science and nature' },
  { id: 19, label: 'Mathematics' },
  { id: 22, label: 'Geography' },
  { id: 23, label: 'History' },
  { id: 24, label: 'Politics' },
  { id: 11, label: 'Film' },
  { id: 12, label: 'Music' },
  { id: 14, label: 'Television' },
  { id: 15, label: 'Video games' },
  { id: 25, label: 'Art' },
  { id: 27, label: 'Animals' },
  { id: 28, label: 'Vehicles' },
  { id: 10, label: 'Books' },
]

export const OPENTDB_ATTRIBUTION =
  'Questions from Open Trivia DB (opentdb.com), licensed CC BY-SA 4.0.'

export async function fetchOpenTrivia(
  categoryId: number,
  amount: number,
  difficulty: string,
): Promise<{ ok: true; questions: GenQuestion[] } | { ok: false; error: string }> {
  const url = new URL('https://opentdb.com/api.php')
  url.searchParams.set('amount', String(Math.min(Math.max(amount, 3), 20)))
  url.searchParams.set('category', String(categoryId))
  url.searchParams.set('type', 'multiple')
  url.searchParams.set('encode', 'url3986')
  if (['easy', 'medium', 'hard'].includes(difficulty))
    url.searchParams.set('difficulty', difficulty)

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 8000)
  try {
    const res = await fetch(url, { cache: 'no-store', signal: ctrl.signal })
    if (!res.ok) return { ok: false, error: 'The quiz database is not answering. Try again soon.' }
    const json = await res.json()
    if (json.response_code === 5)
      return { ok: false, error: 'The quiz database is busy. Wait 10 seconds and try again.' }
    if (json.response_code === 1)
      return {
        ok: false,
        error: 'Not enough questions on that topic. Try fewer questions or another difficulty.',
      }
    if (json.response_code !== 0 || !Array.isArray(json.results))
      return { ok: false, error: 'The quiz database sent an unexpected answer.' }

    const dec = (s: unknown) => {
      try {
        return decodeURIComponent(String(s))
      } catch {
        return String(s)
      }
    }
    const questions: GenQuestion[] = json.results.map((r: Record<string, unknown>) => {
      const all = [dec(r.correct_answer), ...(r.incorrect_answers as unknown[]).map(dec)]
      const s = shuffleOptions(all, 0)
      return {
        prompt: dec(r.question),
        type: 'choice' as const,
        options: s.options,
        correctIndex: s.correctIndex,
        accepted: [],
        sourceLabel: 'Open Trivia DB',
      }
    })
    return { ok: true, questions }
  } catch {
    return { ok: false, error: 'Could not reach the quiz database. Try again soon.' }
  } finally {
    clearTimeout(timer)
  }
}
