/**
 * QuizBuilder.tsx (client component)
 * The "Create a quiz" form. Six tabs: Write your own, From a topic (quiz database), From our
 * stories (AI), From one article (AI, by address), From our data, and From the question bank.
 * Shared fields: title, description, MAIN category (required) and sub categories (at least one),
 * theme, who can play, play limit, timer, organisation, series and prizes.
 * Submits to the createQuiz server action.
 */
'use client'
import { useActionState, useState } from 'react'
import { createQuiz, type CreateState } from '@/app/(frontend)/quiz/actions-create'
import { QuestionsEditor } from './QuestionsEditor'
import { Field, inputCls as f } from './FormBits'

type Opt = { id: number; name?: string; title?: string; label?: string }
const MODES = [
  ['manual', 'Write your own'],
  ['topic', 'From a topic'],
  ['web', 'From web topic'],
  ['articles', 'From our stories'],
  ['article', 'From one article'],
  ['data', 'From our site data'],
  ['bank', 'From the question bank'],
] as const
type Mode = (typeof MODES)[number][0]

type Props = {
  orgs: Opt[]
  series: Opt[]
  tags: Opt[]
  topics: Opt[]
  mains: Opt[]
  themes: Opt[]
  canNewMain: boolean
}

export function QuizBuilder({ orgs, series, tags, topics, mains, themes, canNewMain }: Props) {
  const [state, action, pending] = useActionState<CreateState, FormData>(createQuiz, {})
  const [mode, setMode] = useState<Mode>('manual')
  const [timer, setTimer] = useState(false)

  const days = (
    <Field t="Use content from the last">
      <select name="days" className={f} defaultValue="30">
        <option value="7">7 days</option>
        <option value="30">30 days</option>
        <option value="90">90 days</option>
        <option value="0">All time</option>
      </select>
    </Field>
  )
  const count = (max: number) => (
    <Field t="Questions">
      <input name="count" type="number" min={3} max={max} defaultValue={10} className={f} />
    </Field>
  )
  const answerStyle = (
    <Field t="Answer style">
      <select name="answerMode" className={f}>
        <option value="choice">Multiple choice</option>
        <option value="text">Written answers</option>
        <option value="mixed">Both</option>
      </select>
    </Field>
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

      <Field t={mode === 'manual' ? 'Title' : 'Title (optional)'}>
        <input name="title" className={f} maxLength={120} />
      </Field>
      <Field t="Description (optional)">
        <textarea name="description" className={f} rows={2} maxLength={500} />
      </Field>
      <Field t="Hero image for link previews (optional, JPG, PNG or WebP, up to 3 MB)">
        <input
          name="heroImage"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={f}
        />
      </Field>

      <h3 className="kicker mb-3 mt-2 border-b border-ink pb-1">Category</h3>
      <div className="grid gap-x-6 md:grid-cols-2">
        <Field t="Main category (required)">
          <select name="mainId" className={f} defaultValue="">
            <option value="">Choose</option>
            {mains.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </Field>
        {canNewMain && (
          <Field t="...or a new main category (brands, organisations)">
            <input name="newMain" className={f} maxLength={40} placeholder="e.g. Zoho" />
          </Field>
        )}
      </div>
      <Field t="Sub categories (at least one, separated by commas)">
        <input
          name="subs"
          className={f}
          maxLength={200}
          placeholder="e.g. Kenyan football, Gor Mahia"
        />
      </Field>
      {themes.length > 0 && (
        <Field t="Theme (optional)">
          <select name="themeId" className={f}>
            <option value="">No theme</option>
            {themes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </Field>
      )}

      {mode === 'manual' && <QuestionsEditor />}

      {mode === 'topic' && (
        <div className="grid gap-x-6 md:grid-cols-3">
          <Field t="Topic">
            <select name="topicId" className={f}>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          {count(20)}
          <Field t="Difficulty">
            <select name="difficulty" className={f}>
              <option value="">Any</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </Field>
        </div>
      )}

      {mode === 'articles' && (
        <div className="grid gap-x-6 md:grid-cols-2">
          <Field t="Tag (optional)">
            <select name="tagId" className={f}>
              <option value="">Any tag</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </Field>
          {days}
          {count(15)}
          {answerStyle}
          <p className="kicker text-neutral-500 md:col-span-2">
            Uses published stories in the main category above.
          </p>
        </div>
      )}

      {mode === 'article' && (
        <div className="grid gap-x-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field t="Address of an article on this site">
              <input
                name="articleUrl"
                type="url"
                className={f}
                placeholder="https://yoursite/article/techno-spark-40-review"
              />
            </Field>
          </div>
          {count(10)}
          {answerStyle}
        </div>
      )}

      {mode === 'web' && (
        <div className="grid gap-x-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field t="Topic to search on the web">
              <input
                name="webTopic"
                className={f}
                maxLength={80}
                required
                placeholder="e.g. East African football history, Kenyan fintech, Mars exploration"
              />
            </Field>
          </div>
          {count(20)}
          {answerStyle}
          <p className="kicker text-neutral-500 md:col-span-2">
            Pulls verified summaries from Wikipedia (CC BY-SA 4.0) with source links on every
            question. When an AI key is configured, it writes richer multiple-choice and written
            questions strictly from those sources.
          </p>
        </div>
      )}

      {mode === 'data' && (
        <div className="grid gap-x-6 md:grid-cols-3">
          <Field t="Site data">
            <select name="dataTopic" className={f}>
              <option value="mixed">Everything across the site</option>
              <option value="sports">Sports (matches, gates, teams, competitions, stadiums)</option>
              <option value="people-places">People &amp; places (teams, stadiums, adult players)</option>
              <option value="startups">Startups &amp; funding raises</option>
              <option value="jobs-events">Jobs &amp; events</option>
              <option value="stories">Stories across all categories</option>
            </select>
          </Field>
          {days}
          {count(20)}
          <p className="kicker text-neutral-500 md:col-span-3">
            Builds verified questions directly from Kaskazini Intel records with no AI needed. Under-18
            and youth players are strictly excluded.
          </p>
        </div>
      )}

      {mode === 'bank' && (
        <div className="grid gap-x-6 md:grid-cols-3">
          {count(20)}
          <p className="kicker text-neutral-500 md:col-span-2">
            Draws random questions from everyone&apos;s quizzes on your sub categories, widening to
            the main category if there are too few.
          </p>
        </div>
      )}

      <h3 className="kicker mb-3 mt-4 border-b border-ink pb-1">Settings</h3>
      <div className="grid gap-x-6 md:grid-cols-3">
        <Field t="Who can play">
          <select name="visibility" className={f}>
            <option value="public">Everyone (joins the quiz pool)</option>
            <option value="private">Private (my group challenges only)</option>
          </select>
        </Field>
        <Field t="How often can a player play">
          <select name="playLimit" className={f}>
            <option value="once">Once</option>
            <option value="daily">Once a day</option>
            <option value="weekly">Once a week</option>
            <option value="monthly">Once a month</option>
          </select>
        </Field>
        <div className="mb-3">
          <label className="kicker mb-1 flex items-center gap-2">
            <input
              type="checkbox"
              name="timerEnabled"
              checked={timer}
              onChange={(e) => setTimer(e.target.checked)}
            />{' '}
            Set a time limit to answer each question (secs)
          </label>
          <input
            name="seconds"
            type="number"
            min={5}
            max={120}
            defaultValue={40}
            disabled={!timer}
            className={f}
            aria-label="Seconds per question"
          />
        </div>
        {orgs.length > 0 && (
          <Field t="Run as organisation">
            <select name="orgId" className={f}>
              <option value="">Myself</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field t="Add to a series (continuous quiz)">
          <select name="seriesId" className={f}>
            <option value="">No series</option>
            {series.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </Field>
        <Field t="...or start a new series">
          <input name="newSeries" className={f} maxLength={80} />
        </Field>
      </div>
      <Field t="Prizes (optional), one per line as period:place:amount:gift">
        <textarea
          name="prizes"
          className={f}
          rows={3}
          placeholder={'weekly:1:5000\nweekly:2:2000\noverall:1::Branded jersey'}
        />
      </Field>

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
      {pending && ['articles', 'article', 'web'].includes(mode) && (
        <p className="kicker mt-2 text-neutral-500">
          Fetching sources and building questions. This can take up to a minute.
        </p>
      )}
    </form>
  )
}
