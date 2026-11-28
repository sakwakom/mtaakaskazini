/**
 * events/submit/page.tsx
 * The free "Add your event" form at /events/submit. Needs a logged-in user with a verified
 * email. Explains the paid options (pinned listing, banner, ticker), which are arranged with
 * the editors and switched on by them. Submissions wait for an editor, except from editors
 * and admins. Times are Nairobi time.
 */
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { EVENT_CURRENCIES, EVENT_TYPES, FOCUS, FORMATS } from '@/lib/events'
import { submitEvent } from '../actions'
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
const CONTACT = process.env.NEXT_PUBLIC_ADS_EMAIL

export default async function SubmitEvent({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const user: any = await getCurrentUser()
  const head = (
    <>
      <p className="kicker">What&apos;s on</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Add your event</h1>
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
          to add an event.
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

  return (
    <div className="mx-auto max-w-2xl py-10">
      {head}
      <p className="mb-3 text-neutral-700">
        Listing an event is free. Wait for Admin countercheck before it goes live. Times are Nairobi
        time (EAT).
      </p>
      <p className="mb-6 border-l-4 border-accent bg-neutral-50 p-3 text-sm">
        <strong>Get More People to Your Event!</strong> Paid options: pin your event to the top of
        the events page, show it on the banner above the footer, or add it to the scrolling ticker.
        Get In Touch For Premium Option.
        {CONTACT ? (
          <>
            . Contact{' '}
            <a href={`mailto:${CONTACT}`} className="underline">
              {CONTACT}
            </a>
            .
          </>
        ) : (
          '.'
        )}
      </p>

      <form action={submitEvent}>
        <L t="Event title">
          <input name="title" required maxLength={140} className={f} />
        </L>
        <div className="grid gap-x-4 md:grid-cols-3">
          <L t="Event type">
            <select name="type" className={f}>
              {EVENT_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </L>
          <L t="Focus">
            <select name="focus" className={f}>
              {FOCUS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </L>
          <L t="Format">
            <select name="format" className={f}>
              {FORMATS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </L>
          <L t="Starts">
            <input name="startsAt" type="datetime-local" required className={f} />
          </L>
          <L t="Ends (optional)">
            <input name="endsAt" type="datetime-local" className={f} />
          </L>
        </div>
        <L t="Description">
          <textarea name="description" required rows={5} maxLength={2000} className={f} />
        </L>
        <L t="Event image for link previews (optional, JPG, PNG or WebP, up to 3 MB)">
          <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className={f} />
        </L>
        <h2 className="kicker mb-2 mt-4 border-b border-ink pb-1">Where</h2>
        <p className="mb-2 text-sm text-neutral-600">
          In person or hybrid: venue and city. Online or hybrid: the join link.
        </p>
        <div className="grid gap-x-4 md:grid-cols-3">
          <L t="Venue">
            <input name="venue" maxLength={100} className={f} />
          </L>
          <L t="City">
            <input name="city" maxLength={60} className={f} />
          </L>
          <L t="Country">
            <input name="country" maxLength={60} defaultValue="Kenya" className={f} />
          </L>
        </div>
        <L t="Online link (https)">
          <input name="onlineUrl" type="url" placeholder="https://" className={f} />
        </L>
        <L t="Address (required for in-person and hybrid)">
          <input name="address" maxLength={200} className={f} />
        </L>
        <L t="Google Maps link (optional)">
          <input name="mapUrl" type="url" placeholder="https://maps.app.goo.gl/..." className={f} />
        </L>

        <h2 className="kicker mb-2 mt-4 border-b border-ink pb-1">Tickets</h2>
        <label className="kicker mb-3 flex items-center gap-2">
          <input type="checkbox" name="isFree" /> Free to attend
        </label>
        <div className="grid gap-x-4 md:grid-cols-3">
          <L t="Ticket price from">
            <input name="priceFrom" type="number" min={0} className={f} />
          </L>
          <L t="Currency">
            <select name="priceCurrency" className={f}>
              {EVENT_CURRENCIES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </L>
          <L t="Tickets or registration link">
            <input name="ticketUrl" type="url" placeholder="https://" className={f} />
          </L>
        </div>

        <h2 className="kicker mb-2 mt-4 border-b border-ink pb-1">Organiser</h2>
        <div className="grid gap-x-4 md:grid-cols-2">
          <L t="Organiser">
            <input name="organiser" required maxLength={100} className={f} />
          </L>
          <L t="Organiser website (optional)">
            <input name="organiserUrl" type="url" placeholder="https://" className={f} />
          </L>
        </div>

        <Turnstile />
        <button className="kicker bg-ink px-6 py-3 text-white hover:bg-accent">
          Submit the event
        </button>
      </form>
    </div>
  )
}
