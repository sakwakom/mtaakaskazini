/**
 * PollVoteForm.tsx
 * The voting form: every question in order, radio buttons (pick one), checkboxes (pick up to
 * N) or a text box for open questions. A hidden honeypot field, and a spam check shown only
 * when the voter is anonymous. Submits to the vote server action.
 */
import { vote } from '@/app/(frontend)/polls/actions'
import { Turnstile } from './Turnstile'

export function PollVoteForm({ poll, anonymous }: { poll: any; anonymous: boolean }) {
  return (
    <form action={vote}>
      <input type="hidden" name="slug" value={poll.slug} />
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {(poll.questions ?? []).map((q: any, i: number) => (
        <fieldset key={q.key} className="mb-6 border border-ink p-4">
          <legend className="kicker px-2">
            Question {i + 1} of {poll.questions.length}
          </legend>
          <p className="headline mb-3 text-2xl">{q.prompt}</p>
          {q.type === 'open' ? (
            <input
              name={`t_${q.key}`}
              required
              minLength={2}
              maxLength={60}
              placeholder="Type your answer"
              className="w-full border border-ink p-3"
            />
          ) : (
            <>
              {q.multi && (
                <p className="kicker mb-2 text-neutral-500">
                  Choose up to {q.maxChoices || q.options.length}
                </p>
              )}
              {(q.options ?? []).map((o: any) => (
                <label
                  key={o.key}
                  className="mb-2 flex cursor-pointer items-center gap-3 border border-rule p-3 hover:border-ink"
                >
                  <input
                    type={q.multi ? 'checkbox' : 'radio'}
                    name={`q_${q.key}`}
                    value={o.key}
                    required={!q.multi}
                  />
                  <span>{o.text}</span>
                </label>
              ))}
            </>
          )}
        </fieldset>
      ))}

      {anonymous && <Turnstile />}
      <button className="kicker bg-ink px-6 py-3 text-white hover:bg-accent">Submit my vote</button>
    </form>
  )
}
