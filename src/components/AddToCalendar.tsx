/**
 * AddToCalendar.tsx
 * "Add to calendar" drop-down (works without JavaScript): Google Calendar, Apple Calendar,
 * Microsoft 365, Outlook (outlook.com), and a downloadable .ics file (iCal), which also opens
 * in Outlook desktop and any other calendar app.
 */
import { calendarLinks, type EventRow } from '@/lib/events'

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export function AddToCalendar({ event }: { event: EventRow }) {
  const l = calendarLinks(event, SITE)
  const ics = `${SITE}${l.icsPath}`
  const apple = SITE.startsWith('https://') ? ics.replace(/^https:/, 'webcal:') : ics
  const item = 'kicker block px-3 py-2 hover:bg-neutral-100'
  return (
    <details className="relative inline-block">
      <summary className="kicker cursor-pointer list-none border border-ink px-4 py-3 hover:bg-neutral-100 [&::-webkit-details-marker]:hidden">
        Add to calendar ▾
      </summary>
      <ul className="absolute left-0 z-20 mt-1 w-60 border border-ink bg-white p-1 shadow-lg">
        <li>
          <a className={item} href={l.google} target="_blank" rel="noopener noreferrer">
            Google Calendar
          </a>
        </li>
        <li>
          <a className={item} href={apple}>
            Apple Calendar
          </a>
        </li>
        <li>
          <a className={item} href={l.office} target="_blank" rel="noopener noreferrer">
            Microsoft 365
          </a>
        </li>
        <li>
          <a className={item} href={l.outlook} target="_blank" rel="noopener noreferrer">
            Outlook.com
          </a>
        </li>
        <li>
          <a className={item} href={l.icsPath} download>
            Download .ics (iCal, Outlook desktop)
          </a>
        </li>
      </ul>
    </details>
  )
}
