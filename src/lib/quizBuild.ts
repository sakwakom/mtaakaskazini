/**
 * quizBuild.ts
 * parseManual(): turns the JSON from the question editor into validated questions (multiple
 * choice with 2 to 6 options, or written answers). Used when creating a quiz and when adding
 * questions to one.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { GenQuestion } from './quizCore'

export function parseManual(
  raw: string,
  max = 50,
): { ok: true; list: GenQuestion[] } | { ok: false; error: string } {
  let arr: any[]
  try {
    arr = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'The questions could not be read.' }
  }
  if (!Array.isArray(arr) || arr.length < 1)
    return { ok: false, error: 'Add at least one question.' }
  if (arr.length > max) return { ok: false, error: `Up to ${max} questions at a time.` }

  const list: GenQuestion[] = []
  for (let i = 0; i < arr.length; i++) {
    const q = arr[i]
    const prompt = String(q?.prompt ?? '').trim()
    if (prompt.length < 5 || prompt.length > 300)
      return { ok: false, error: `Question ${i + 1}: write between 5 and 300 characters.` }
    const explanation =
      String(q?.explanation ?? '')
        .trim()
        .slice(0, 300) || undefined

    if (q.type === 'text') {
      const accepted = String(q.accepted ?? '')
        .split(/\r?\n/)
        .map((s: string) => s.trim())
        .filter(Boolean)
        .slice(0, 8)
      if (!accepted.length || accepted.some((a: string) => a.length > 80))
        return {
          ok: false,
          error: `Question ${i + 1}: add at least one accepted answer (max 80 characters each).`,
        }
      list.push({ prompt, type: 'text', options: [], correctIndex: 0, accepted, explanation })
      continue
    }
    const options = (Array.isArray(q.options) ? q.options : []).map((o: unknown) =>
      String(o).trim(),
    )
    const c = Number(q.correct)
    if (
      options.length < 2 ||
      options.length > 6 ||
      options.some((o: string) => !o || o.length > 120)
    )
      return { ok: false, error: `Question ${i + 1}: give 2 to 6 options.` }
    if (new Set(options.map((o: string) => o.toLowerCase())).size !== options.length)
      return { ok: false, error: `Question ${i + 1}: options must be different.` }
    if (!Number.isInteger(c) || c < 0 || c >= options.length)
      return { ok: false, error: `Question ${i + 1}: pick the correct option.` }
    list.push({ prompt, type: 'choice', options, correctIndex: c, accepted: [], explanation })
  }
  return { ok: true, list }
}
