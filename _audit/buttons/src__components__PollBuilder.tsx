/**
 * PollBuilder.tsx (client component)
 * The "Create a poll" form: title, description, topic, questions (each choice or open; choice
 * questions have 2 to 10 options and may allow several picks), how long it runs, when results
 * show, whether login is required, the organisation (if the user manages one) and a spam
 * check. Submits to the createPoll server action.
 */
'use client'
import { useActionState, useState } from 'react'
import { createPoll, type PollCreateState } from '@/app/(frontend)/polls/actions'
import { Turnstile } from './Turnstile'

type Q = {
  prompt: string
  type: 'choice' | 'open'
  options: string[]
  multi: boolean
  maxChoices: number
}
const blank = (): Q => ({
  prompt: '',
  type: 'choice',
  options: ['', ''],
  multi: false,
  maxChoices: 2,
})
const f = 'w-full border border-ink p-2'
const L = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <label className="mb-3 block">
    <span className="kicker mb-1 block text-neutral-500">{t}</span>
    {children}
  </label>
)

export function PollBuilder({ orgs }: { orgs: { id: number; name: string }[] }) {
  const [state, action, pending] = useActionState<PollCreateState, FormData>(createPoll, {})
  const [qs, setQs] = useState<Q[]>([blank()])
  const upd = (i: number, p: Partial<Q>) => setQs(qs.map((q, n) => (n === i ? { ...q, ...p } : q)))
  const json = JSON.stringify(
    qs.map((q) => ({
      prompt: q.prompt,
      type: q.type,
      options: q.options.filter((o) => o.trim()),
      multi: q.multi,
      maxChoices: q.maxChoices,
    })),
  )

  return (
    <form action={action}>
      <input type="hidden" name="questions" value={json} />
      <L t="Poll title">
        <input
          name="title"
          required
          maxLength={140}
          className={f}
          placeholder="e.g. Fan favourites 2026"
        />
      </L>
      <div className="grid gap-x-4 md:grid-cols-2">
        <L t="Topic (optional)">
          <input name="topic" maxLength={40} className={f} />
        </L>
        <L t="Runs for">
          <select name="closeDays" defaultValue="7" className={f}>
            <option value="1">1 day</option>
            <option value="3">3 days</option>
            <option value="7">7 days</option>
            <option value="14">14 days</option>
            <option value="30">30 days</option>
            <option value="0">No end date</option>
          </select>
        </L>
      </div>
      <L t="Description (optional)">
        <textarea name="description" rows={2} maxLength={600} className={f} />
      </L>
      <L t="Hero image for link previews (optional, JPG, PNG or WebP, up to 3 MB)">
        <input
          name="heroImage"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={f}
        />
      </L>

      {qs.map((q, i) => (
        <fieldset key={i} className="mb-4 border border-ink p-4">
          <legend className="kicker px-2">Question {i + 1}</legend>
          <L t="Question">
            <input
              className={f}
              value={q.prompt}
              maxLength={200}
              onChange={(e) => upd(i, { prompt: e.target.value })}
            />
          </L>
          <L t="Answer style">
            <select
              className={f}
              value={q.type}
              onChange={(e) => upd(i, { type: e.target.value as Q['type'] })}
            >
              <option value="choice">Choose from options</option>
              <option value="open">Open answer (blank box)</option>
            </select>
          </L>
          {q.type === 'choice' && (
            <>
              {q.options.map((o, n) => (
                <div key={n} className="mb-2 flex gap-2">
                  <input
                    className={f}
                    value={o}
                    maxLength={100}
                    placeholder={`Option ${n + 1}`}
                    onChange={(e) =>
                      upd(i, { options: q.options.map((x, m) => (m === n ? e.target.value : x)) })
                    }
                  />
                  {q.options.length > 2 && (
                    <button
                      type="button"
                      className="kicker underline"
                      onClick={() => upd(i, { options: q.options.filter((_, m) => m !== n) })}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              {q.options.length < 10 && (
                <button
                  type="button"
                  className="kicker mb-3 border border-ink px-3 py-2"
                  onClick={() => upd(i, { options: [...q.options, ''] })}
                >
                  Add option
                </button>
              )}
              <label className="kicker mb-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={q.multi}
                  onChange={(e) => upd(i, { multi: e.target.checked })}
                />{' '}
                Voters may pick more than one
              </label>
              {q.multi && (
                <L t="Most options a voter may pick">
                  <input
                    type="number"
                    min={2}
                    max={10}
                    className={f}
                    value={q.maxChoices}
                    onChange={(e) => upd(i, { maxChoices: Number(e.target.value) || 2 })}
                  />
                </L>
              )}
            </>
          )}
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
      {qs.length < 8 && (
        <button
          type="button"
          className="kicker mb-6 border border-ink px-3 py-2 hover:bg-ink hover:text-white"
          onClick={() => setQs([...qs, blank()])}
        >
          Add a question
        </button>
      )}

      <h3 className="kicker mb-3 mt-2 border-b border-ink pb-1">Settings</h3>
      <div className="grid gap-x-4 md:grid-cols-2">
        <L t="When do results show?">
          <select name="visibility" defaultValue="after-vote" className={f}>
            <option value="after-vote">After the voter has voted</option>
            <option value="always">To everyone, always</option>
            <option value="after-close">Only after the poll closes</option>
          </select>
        </L>
        {orgs.length > 0 && (
          <L t="Run as organisation">
            <select name="orgId" className={f}>
              <option value="">Myself</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </L>
        )}
      </div>
      <label className="kicker mb-4 flex items-center gap-2">
        <input type="checkbox" name="loginRequired" defaultChecked /> Voters must log in with a
        verified email (recommended)
      </label>

      <Turnstile />
      {state.message && (
        <p role="alert" className="kicker mb-3 text-red-700">
          {state.message}
        </p>
      )}
      <button
        disabled={pending}
        className="kicker bg-ink px-6 py-3 text-white hover:bg-accent disabled:opacity-50"
      >
        {pending ? 'Creating...' : 'Create the poll'}
      </button>
    </form>
  )
}
