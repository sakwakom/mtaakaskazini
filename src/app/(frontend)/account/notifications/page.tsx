/**
 * account/notifications/page.tsx
 * /account/notifications: the signed-in user chooses which notifications to get by email (new
 * events, new quizzes, matches of followed teams, startup raises, data updates) and lists the
 * teams to follow. One email a day, and only when something new matches.
 */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { FlashNotice } from '@/components/FlashNotice'
import { saveNotifications } from './actions'

export const dynamic = 'force-dynamic'

const OPTIONS = [
  ['events', 'New events'],
  ['quizzes', 'New quizzes'],
  ['matches', 'Matches of the teams I follow (24 hours ahead)'],
  ['raises', 'Startup raises'],
  ['dataUpdates', 'Data updates (From Our Past, gate collections)'],
] as const

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const user: any = await getCurrentUser()
  const head = <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Notifications</h1>
  if (!user?._verified)
    return (
      <div className="mx-auto max-w-xl py-10">
        {head}
        <p>
          Please{' '}
          <Link href="/login" className="underline">
            log in
          </Link>{' '}
          with a verified account.
        </p>
      </div>
    )

  const payload = await getPayloadClient()
  const p: any =
    (
      await payload.find({
        collection: 'notification-prefs',
        where: { user: { equals: user.id } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
    ).docs[0] ?? {}

  return (
    <div className="mx-auto max-w-xl py-10">
      {head}
      <FlashNotice msg={sp.msg} />
      <p className="mb-6 text-neutral-700">
        We send one email a day, and only when something new matches your choices. Untick everything
        to stop.
      </p>
      <form action={saveNotifications}>
        {OPTIONS.map(([k, label]) => (
          <label key={k} className="mb-3 flex items-center gap-3 border border-rule p-3">
            <input type="checkbox" name={k} defaultChecked={!!p[k]} /> {label}
          </label>
        ))}
        <label className="mb-4 mt-4 block">
          <span className="kicker mb-1 block text-neutral-500">
            Teams to follow (one per line, up to 10)
          </span>
          <textarea
            name="followedTeams"
            rows={4}
            defaultValue={p.followedTeams ?? ''}
            className="w-full border border-ink p-2"
            placeholder={'Gor Mahia\nArsenal'}
          />
        </label>
        <button className="kicker bg-ink px-6 py-3 text-white hover:bg-accent">Save</button>
      </form>
    </div>
  )
}
