/**
 * ReportQuestion.tsx (client component)
 * The "Report a problem with this question" box under each question in the results review.
 * Sends the report to the editors through the reportQuestion action.
 */
'use client'
import { useState } from 'react'
import { reportQuestion } from '@/app/(frontend)/quiz/actions-feedback'

export function ReportQuestion({ attemptId, index }: { attemptId: number; index: number }) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    const f = new FormData(e.currentTarget)
    const r = await reportQuestion(
      attemptId,
      index,
      String(f.get('reason')),
      String(f.get('note') ?? ''),
    )
    setBusy(false)
    setMsg(r.message)
    setDone(r.ok)
  }

  if (done) return <p className="kicker mt-1 text-neutral-500">{msg}</p>
  return (
    <details className="mt-1">
      <summary className="kicker cursor-pointer underline">
        Report a problem with this question
      </summary>
      <form onSubmit={submit} className="mt-2 grid gap-2">
        <select name="reason" className="border border-ink p-2 text-sm">
          <option value="wrong-answer">The answer is wrong</option>
          <option value="unclear">The question is unclear or illogical</option>
          <option value="other">Something else</option>
        </select>
        <textarea
          name="note"
          rows={2}
          maxLength={500}
          placeholder="Tell the editors what is wrong (optional)"
          className="border border-ink p-2 text-sm"
        />
        <button
          disabled={busy}
          className="kicker w-fit bg-ink px-3 py-2 text-white hover:bg-accent disabled:opacity-50"
        >
          {busy ? 'Sending...' : 'Send'}
        </button>
        {msg && <p className="kicker text-red-700">{msg}</p>}
      </form>
    </details>
  )
}
