/**
 * QuizBuilder.tsx (client component)
 * The "Create a quiz" form with four tabs: Write your own (add multiple choice or written
 * answer questions), From a topic (Open Trivia DB), From our stories (AI; category, tag,
 * period) and From our data (no AI). Shared settings: title, visibility, play limit, timer,
 * organisation, series and prizes. Submits to the createQuiz server action.
 */
'use client'
import { useActionState, useState } from 'react'
import { createQuiz, type CreateState } from '@/app/(frontend)/quiz/actions-create'

type Opt = { id: number; name?: string; title?: string; label?: string }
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
const f = 'w-full border border-ink p-2'
const L = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <label className="mb-3 block">
    <span className="kicker mb-1 block text-neutral-500">{t}</span>
    {children}
  </label>
)
const MODES = [
  ['manual', 'Write your own'],
  ['topic', 'From a topic'],
  ['articles', 'From our stories'],
  ['data', 'From our data'],
] as const

export function QuizBuilder({
  orgs,
  series,
  categories,
  tags,
  topics,
}: {
  orgs: Opt[]
  series: Opt[]
  categories: Opt[]
  tags: Opt[]
  topics: Opt[]
}) {
  const [state, action, pending] = useActionState<CreateState, FormData>(createQuiz, {})
  const [mode, setMode] = useState<(typeof MODES)[number][0]>('manual')
  const [qs, setQs] = useState<Q[]>([blank()])
  const [timer, setTimer] = useState(false)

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

  const days = (
    <L t="Use content from the last">
      <select name="days" className={f} defaultValue="30">
        <option value="7">7 days</option>
        <option value="30">30 days</option>
        <option value="90">90 days</option>
        <option value="0">All time</option>
      </select>
    </L>
  )

  return (
    <form action={action}>
      <input type="hidden" name="mode" value={mode} />
      <div className="mb-5 flex flex-wrap gap-2" role="tablist">
        {MODES.map(([v, l]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={mode === v}
            onClick={() => setMode(v)}
            className={`kicker border border-ink px-3 py-2 ${mode === v ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="grid gap-x-6 md:grid-cols-2">
        <L t={mode === 'manual' ? 'Title' : 'Title (optional)'}>
          <input name="title" className={f} maxLength={120} />
        </L>
        <L t="Topic label (optional)">
          <input name="topic" className={f} maxLength={40} placeholder="e.g. Football" />
        </L>
      </div>
      <L t="Description (optional)">
        <textarea name="description" className={f} rows={2} maxLength={500} />
      </L>

      {mode === 'manual' && (
        <div className="mb-6">
          <input type="hidden" name="questions" value={json} />
          {qs.map((q, i) => (
            <fieldset key={i} className="mb-4 border border-ink p-4">
              <legend className="kicker px-2">Question {i + 1}</legend>
              <L t="Question">
                <textarea
                  className={f}
                  rows={2}
                  value={q.prompt}
                  maxLength={300}
                  onChange={(e) => upd(i, { prompt: e.target.value })}
                />
              </L>
              <L t="Answer style">
                <select
                  className={f}
                  value={q.type}
                  onChange={(e) => upd(i, { type: e.target.value as Q['type'] })}
                >
                  <option value="choice">Multiple choice</option>
                  <option value="text">Written answer</option>
                </select>
              </L>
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
                        className={f}
                        value={o}
                        maxLength={120}
                        onChange={(e) =>
                          upd(i, {
                            options: q.options.map((x, m) => (m === n ? e.target.value : x)),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <L t="Accepted answers (one per line)">
                  <textarea
                    className={f}
                    rows={3}
                    value={q.accepted}
                    onChange={(e) => upd(i, { accepted: e.target.value })}
                  />
                </L>
              )}
              <L t="Explanation (optional)">
                <input
                  className={f}
                  value={q.explanation}
                  maxLength={300}
                  onChange={(e) => upd(i, { explanation: e.target.value })}
                />
              </L>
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
          {qs.length < 50 && (
            <button
              type="button"
              className="kicker border border-ink px-3 py-2 hover:bg-ink hover:text-white"
              onClick={() => setQs([...qs, blank()])}
            >
              Add a question
            </button>
          )}
        </div>
      )}

      {mode === 'topic' && (
        <div className="grid gap-x-6 md:grid-cols-3">
          <L t="Topic">
            <select name="topicId" className={f}>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </L>
          <L t="Questions">
            <input name="count" type="number" min={3} max={20} defaultValue={10} className={f} />
          </L>
          <L t="Difficulty">
            <select name="difficulty" className={f}>
              <option value="">Any</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </L>
        </div>
      )}

      {mode === 'articles' && (
        <div className="grid gap-x-6 md:grid-cols-2">
          <L t="Category">
            <select name="categoryId" className={f}>
              <option value="">General (all categories)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </L>
          <L t="Tag (optional)">
            <select name="tagId" className={f}>
              <option value="">Any tag</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </L>
          {days}
          <L t="Questions">
            <input name="count" type="number" min={3} max={15} defaultValue={10} className={f} />
          </L>
          <L t="Answer style">
            <select name="answerMode" className={f}>
              <option value="choice">Multiple choice</option>
              <option value="text">Written answers</option>
              <option value="mixed">Both</option>
            </select>
          </L>
        </div>
      )}

      {mode === 'data' && (
        <div className="grid gap-x-6 md:grid-cols-3">
          <L t="Data">
            <select name="dataTopic" className={f}>
              <option value="mixed">Sports and startups</option>
              <option value="sports">Sports (results and gates)</option>
              <option value="startups">Startup raises</option>
            </select>
          </L>
          {days}
          <L t="Questions">
            <input name="count" type="number" min={3} max={20} defaultValue={10} className={f} />
          </L>
        </div>
      )}

      <h3 className="kicker mb-3 mt-4 border-b border-ink pb-1">Settings</h3>
      <div className="grid gap-x-6 md:grid-cols-3">
        <L t="Who can play">
          <select name="visibility" className={f}>
            <option value="public">Everyone (joins the quiz pool)</option>
            <option value="private">Private (my group challenges only)</option>
          </select>
        </L>
        <L t="How often can a player play">
          <select name="playLimit" className={f}>
            <option value="once">Once</option>
            <option value="daily">Once a day</option>
            <option value="weekly">Once a week</option>
            <option value="monthly">Once a month</option>
          </select>
        </L>
        <div className="mb-3">
          <label className="kicker mb-1 flex items-center gap-2">
            <input
              type="checkbox"
              name="timerEnabled"
              checked={timer}
              onChange={(e) => setTimer(e.target.checked)}
            />{' '}
            Timer on every question
          </label>
          {timer && (
            <input
              name="seconds"
              type="number"
              min={5}
              max={120}
              defaultValue={10}
              className={f}
              aria-label="Seconds per question"
            />
          )}
        </div>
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
        <L t="Add to a series (continuous quiz)">
          <select name="seriesId" className={f}>
            <option value="">No series</option>
            {series.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </L>
        <L t="...or start a new series">
          <input name="newSeries" className={f} maxLength={80} />
        </L>
      </div>
      <L t="Prizes (optional), one per line as period:place:amount:gift">
        <textarea
          name="prizes"
          className={f}
          rows={3}
          placeholder={'weekly:1:5000\nweekly:2:2000\noverall:1::Branded jersey'}
        />
      </L>

      {state.message && (
        <p role="alert" className="kicker mb-3 text-red-700">
          {state.message}
        </p>
      )}
      <button
        disabled={pending}
        className="kicker bg-ink px-4 py-3 text-white hover:bg-accent disabled:opacity-50"
      >
        {pending ? 'Creating...' : 'Create the quiz'}
      </button>
      {pending && mode === 'articles' && (
        <p className="kicker mt-2 text-neutral-500">
          The AI is writing the questions. This can take up to a minute.
        </p>
      )}
    </form>
  )
}
