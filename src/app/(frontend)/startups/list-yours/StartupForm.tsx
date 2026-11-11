'use client'
/**
 * StartupForm.tsx
 * The public List your startup form. Submits to the submitStartup action and shows its message. A hidden
 * field catches bots. The email is private to editors.
 */
import { useActionState } from 'react'
import { submitStartup, type FormState } from './actions'

const inp = 'w-full border border-ink p-2 text-sm'
const Row = ({ l, children, hint }: { l: string; children: React.ReactNode; hint?: string }) => (
  <label className="block text-sm">
    <span className="kicker mb-1 block">{l}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-neutral-500">{hint}</span>}
  </label>
)

export function StartupForm({
  niches,
  countries,
  sizes,
}: {
  niches: { id: number; title: string }[]
  countries: string[]
  sizes: string[]
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitStartup, {
    ok: false,
    message: '',
  })
  if (state.ok)
    return <p className="rounded border border-ink p-4 text-sm font-bold">{state.message}</p>
  return (
    <form action={action} className="grid max-w-2xl gap-4">
      <input
        type="text"
        name="company_site"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />
      <Row l="Startup name *">
        <input name="name" required maxLength={80} className={inp} />
      </Row>
      <Row l="One-line description * (10 to 160 characters)">
        <input name="tagline" required maxLength={160} className={inp} />
      </Row>
      <Row l="Sector *">
        <select name="niche" required defaultValue="" className={inp}>
          <option value="" disabled>
            Choose
          </option>
          {niches.map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
        </select>
      </Row>
      <div className="grid gap-4 sm:grid-cols-2">
        <Row l="Country">
          <select name="country" defaultValue="Kenya" className={inp}>
            <option value="">-</option>
            {countries.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Row>
        <Row l="City">
          <input name="city" className={inp} />
        </Row>
        <Row l="Website">
          <input name="website" type="url" placeholder="https://" className={inp} />
        </Row>
        <Row l="LinkedIn">
          <input name="linkedin" type="url" placeholder="https://" className={inp} />
        </Row>
        <Row l="Founded (year)">
          <input
            name="founded"
            type="number"
            min={1990}
            max={new Date().getFullYear()}
            className={inp}
          />
        </Row>
        <Row l="Team size">
          <select name="size" defaultValue="" className={inp}>
            <option value="">-</option>
            {sizes.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Row>
      </div>
      <Row l="About the startup (up to 1,200 characters)">
        <textarea name="description" rows={4} maxLength={1200} className={inp} />
      </Row>
      <fieldset className="grid gap-3 border border-rule p-3">
        <legend className="kicker px-1">Founder</legend>
        <Row l="Name">
          <input name="founderName" className={inp} />
        </Row>
        <Row l="Role">
          <input name="founderRole" className={inp} />
        </Row>
        <Row l="Short bio">
          <textarea name="founderBio" rows={3} maxLength={600} className={inp} />
        </Row>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="bootstrapped" /> We are bootstrapped (no outside funding)
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="seeking" /> We are looking for funding
      </label>
      <Row l="If looking for funding: what is the money for?">
        <textarea name="seekingNote" rows={2} maxLength={400} className={inp} />
      </Row>
      <Row l="Contact email *" hint="Private: only our editors see it.">
        <input name="email" type="email" required className={inp} />
      </Row>
      {state.message && (
        <p className="text-sm font-bold text-red-600" role="alert">
          {state.message}
        </p>
      )}
      <button
        disabled={pending}
        className="kicker w-fit bg-ink px-5 py-3 text-white hover:bg-accent disabled:opacity-50"
      >
        {pending ? 'Sending...' : 'Submit for review'}
      </button>
    </form>
  )
}
