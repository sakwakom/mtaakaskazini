/**
 * jobs/post/page.tsx
 * The free "Post a job" form at /jobs/post. Needs a logged-in user with a verified email.
 * Asks for the company, role, niche, work condition and location, level, employment type,
 * optional pay, a short overview, responsibilities and requirements (one per line), how to
 * apply and a closing date. Submissions wait for an editor, except from editors and admins.
 */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { CURRENCIES, EMPLOYMENT, LEVELS, PERIODS, SECTORS, WORK_MODES } from '@/lib/jobs'
import { submitJob } from '../actions'
import { Turnstile } from '@/components/Turnstile'
import { FlashNotice } from '@/components/FlashNotice'

export const dynamic = 'force-dynamic'
const f = 'w-full border border-ink p-2'
const L = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <label className="mb-3 block">
    <span className="kicker mb-1 block text-neutral-500">{t}</span>
    {children}
  </label>
)

export default async function PostJob({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const user: any = await getCurrentUser()
  const head = (
    <>
      <p className="kicker">Careers</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Post a job</h1>
      <FlashNotice msg={sp.msg} />
    </>
  )
  if (!user)
    return (
      <div className="mx-auto max-w-2xl py-10">
        {head}
        <p>
          Please{' '}
          <Link href="/login" className="underline">
            log in
          </Link>{' '}
          to post a job.
        </p>
      </div>
    )
  if (!user._verified)
    return (
      <div className="mx-auto max-w-2xl py-10">
        {head}
        <p>Please verify your email first.</p>
      </div>
    )

  const payload = await getPayloadClient()
  const niches = (
    await payload.find({
      collection: 'job-niches',
      where: { active: { not_equals: false } },
      sort: 'order',
      limit: 200,
      depth: 0,
    })
  ).docs as any[]

  return (
    <div className="mx-auto max-w-2xl py-10">
      {head}
      <p className="mb-6 text-neutral-700">
        Posting is free. An editor checks each job before it goes live. We focus on roles in tech
        and sports. You can add a logo after approval by asking the editors.
      </p>
      <form action={submitJob}>
        <div className="grid gap-x-4 md:grid-cols-2">
          <L t="Job title">
            <input name="title" required maxLength={120} className={f} />
          </L>
          <L t="Company hiring">
            <input name="companyName" required maxLength={100} className={f} />
          </L>
          <L t="Company website (optional)">
            <input name="companyUrl" type="url" placeholder="https://" className={f} />
          </L>
          <L t="Niche">
            <select name="niche" required className={f}>
              <option value="">Choose</option>
              {SECTORS.map((s) => (
                <optgroup key={s.value} label={s.label}>
                  {niches
                    .filter((n) => n.sector === s.value)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </L>
          <L t="Work condition">
            <select name="workMode" className={f}>
              {WORK_MODES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </L>
          <L t="Experience level">
            <select name="level" defaultValue="mid" className={f}>
              {LEVELS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </L>
          <L t="Employment type">
            <select name="employment" className={f}>
              {EMPLOYMENT.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </L>
          <L t="Closing date (optional)">
            <input name="closesAt" type="date" className={f} />
          </L>
        </div>

        <h2 className="kicker mb-2 mt-4 border-b border-ink pb-1">Location</h2>
        <p className="mb-2 text-sm text-neutral-600">
          On-site and hybrid: fill in the city and country. Remote: say where applicants may live.
        </p>
        <div className="grid gap-x-4 md:grid-cols-2">
          <L t="City">
            <input name="city" maxLength={60} className={f} />
          </L>
          <L t="Country">
            <input name="country" maxLength={60} className={f} />
          </L>
          <L t="Remote: who can apply? (e.g. Global, Kenya only)">
            <input name="remoteRegion" maxLength={60} className={f} />
          </L>
          <L t="Remote: time zone (optional)">
            <input name="timezoneNote" maxLength={100} className={f} />
          </L>
        </div>

        <h2 className="kicker mb-2 mt-4 border-b border-ink pb-1">Pay (optional)</h2>
        <div className="grid gap-x-4 md:grid-cols-4">
          <L t="From">
            <input name="payMin" type="number" min={0} className={f} />
          </L>
          <L t="Up to">
            <input name="payMax" type="number" min={0} className={f} />
          </L>
          <L t="Currency">
            <select name="payCurrency" className={f}>
              {CURRENCIES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </L>
          <L t="Per">
            <select name="payPeriod" className={f}>
              {PERIODS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </L>
        </div>

        <h2 className="kicker mb-2 mt-4 border-b border-ink pb-1">The role</h2>
        <L t="Overview (2 to 3 sentences)">
          <textarea name="overview" required rows={3} maxLength={500} className={f} />
        </L>
        <L t="Key responsibilities (one per line, 4 or 5 is ideal)">
          <textarea name="responsibilities" rows={5} className={f} />
        </L>
        <L t="Requirements (one per line, 4 or 5 is ideal)">
          <textarea name="requirements" rows={5} className={f} />
        </L>

        <h2 className="kicker mb-2 mt-4 border-b border-ink pb-1">How to apply</h2>
        <div className="grid gap-x-4 md:grid-cols-2">
          <L t="Apply link (https)">
            <input name="applyUrl" type="url" placeholder="https://" className={f} />
          </L>
          <L t="...or apply by email">
            <input name="applyEmail" type="email" className={f} />
          </L>
        </div>

        <Turnstile />
        <button className="kicker bg-ink px-6 py-3 text-white hover:bg-accent">
          Submit the job
        </button>
      </form>
    </div>
  )
}
