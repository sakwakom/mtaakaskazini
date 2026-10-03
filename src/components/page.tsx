import { notFound } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { ImportFixturesForm } from '@/components/ImportFixturesForm'

export const dynamic = 'force-dynamic'

export default async function ImportFixturesPage() {
  const user = await getCurrentUser()
  if (!isEditorOrAdmin(user)) notFound()

  return (
    <div className="mx-auto max-w-xl py-12">
      <p className="kicker">Scores</p>
      <h1 className="headline mb-4 text-5xl">Import fixtures</h1>
      <p className="mb-2 text-neutral-700">
        Upload a CSV with these columns: <code>competition, date, time, home, away, venue</code>.
        Optional: <code>free, normal, vip, vvip</code> (ticket prices in KES, <code>free</code> =
        yes). Dates are YYYY-MM-DD and times are 24-hour Nairobi time.
      </p>
      <p className="kicker mb-6 text-neutral-500">
        Competitions must already exist in the admin. Tick Dry run first to check for mistakes.
      </p>
      <ImportFixturesForm />
    </div>
  )
}
