/**
 * QuestionsEditor.tsx (client component)
 * The hand-written question editor, used by the quiz builder and by "Add questions". Each
 * question is multiple choice (2 to 6 options, tick the right one) or a written answer (accepted
 * answers, one per line). Writes the result as JSON into a hidden field named "questions".
 */
'use client'
import { useState } from 'react'
import { Field, inputCls } from './FormBits'

type Q = {
  prompt: string
  type: 'choice' | 'text'
  options: string[]
  correct: number
  accepted: string
  explanation: string
}
const blank = (): Q => ({
  prompt: '',
  type: 'choice',
  options: ['', '', '', ''],
  correct: 0,
  accepted: '',
  explanation: '',
})

export function QuestionsEditor({ max = 50 }: { max?: number }) {
  const [qs, setQs] = useState<Q[]>([blank()])
  const upd = (i: number, p: Partial<Q>) => setQs(qs.map((q, n) => (n === i ? { ...q, ...p } : q)))

  const json = JSON.stringify(
    qs.map((q) => {
      if (q.type === 'text')
        return { prompt: q.prompt, type: 'text', accepted: q.accepted, explanation: q.explanation }
      const kept = q.options.map((t, i) => ({ t: t.trim(), i })).filter((o) => o.t)
      return {
        prompt: q.prompt,
        type: 'choice',
        options: kept.map((o) => o.t),
        correct: kept.findIndex((o) => o.i === q.correct),
        explanation: q.explanation,
      }
    }),
  )

  return (
    <div className="mb-6">
      <input type="hidden" name="questions" value={json} />
      {qs.map((q, i) => (
        <fieldset key={i} className="mb-4 border border-ink p-4">
          <legend className="kicker px-2">Question {i + 1}</legend>
          <Field t="Question">
            <textarea
              className={inputCls}
              rows={2}
              value={q.prompt}
              maxLength={300}
              onChange={(e) => upd(i, { prompt: e.target.value })}
            />
          </Field>
          <Field t="Answer style">
            <select
              className={inputCls}
              value={q.type}
              onChange={(e) => upd(i, { type: e.target.value as Q['type'] })}
            >
              <option value="choice">Multiple choice</option>
              <option value="text">Written answer</option>
            </select>
          </Field>
          {q.type === 'choice' ? (
            <div className="mb-3">
              <p className="kicker mb-1 text-neutral-500">
                Options (fill at least 2, tick the right one)
              </p>
              {q.options.map((o, n) => (
                <div key={n} className="mb-2 flex items-center gap-2">
                  <input
                    type="radio"
                    name={`c${i}`}
                    checked={q.correct === n}
                    onChange={() => upd(i, { correct: n })}
                    aria-label={`Option ${n + 1} is correct`}
                  />
                  <input
                    className={inputCls}
                    value={o}
                    maxLength={120}
                    onChange={(e) =>
                      upd(i, { options: q.options.map((x, m) => (m === n ? e.target.value : x)) })
                    }
                  />
                </div>
              ))}
            </div>
          ) : (
            <Field t="Accepted answers (one per line)">
              <textarea
                className={inputCls}
                rows={3}
                value={q.accepted}
                onChange={(e) => upd(i, { accepted: e.target.value })}
              />
            </Field>
          )}
          <Field t="Explanation (optional)">
            <input
              className={inputCls}
              value={q.explanation}
              maxLength={300}
              onChange={(e) => upd(i, { explanation: e.target.value })}
            />
          </Field>
          {qs.length > 1 && (
            <button
              type="button"
              className="kicker underline"
              onClick={() => setQs(qs.filter((_, n) => n !== i))}
            >
              Remove question
            </button>
          )}
        </fieldset>
      ))}
      {qs.length < max && (
        <button
          type="button"
          className="kicker border border-ink px-3 py-2 hover:bg-ink hover:text-white"
          onClick={() => setQs([...qs, blank()])}
        >
          Add a question
        </button>
      )}
    </div>
  )
}
