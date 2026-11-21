import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { updateNewsletter } from './actions'
import PreferenceCenter from '@/components/PreferenceCenter'
import ManagePreferencesButtonWrapper from './ManagePreferencesButtonWrapper'

export const dynamic = 'force-dynamic'

export default async function AccountPage() {
  const user: any = await getCurrentUser()

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Account</h1>
        <p>Please <Link href="/login" className="underline">log in</Link> to manage your preferences.</p>
      </div>
    )
  }

  const payload = await getPayloadClient()
  
  const subRes = await payload.find({
    collection: 'subscribers',
    where: { email: { equals: user.email } },
    limit: 1,
    overrideAccess: true,
  })
  const sub = subRes.docs[0]

  const votesRes = await payload.find({
    collection: 'poll-votes',
    where: { voter: { equals: user.email } },
    sort: '-createdAt',
    limit: 50,
    depth: 1,
    overrideAccess: true,
  })
  const votes = votesRes.docs as any[]

  const prefsRes = await payload.find({
    collection: 'notification-prefs',
    where: { user: { equals: user.id } },
    limit: 1,
    overrideAccess: true,
  })
  const prefs = prefsRes.docs[0]

  return (
    <div className="mx-auto max-w-3xl py-10">
      <p className="kicker">Account</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Preferences & History</h1>
      
      <p className="mb-8 text-neutral-600">Signed in as <strong>{user.email}</strong></p>

      

      <div className="mb-8">
        <p className="text-sm text-text-sub mb-2">Want to change what you hear about?</p>
        <ManagePreferencesButtonWrapper prefs={prefs || {}} isSubscribed={sub?.status === 'active'} />
      </div>

      <h2 className="kicker mb-2 mt-8 border-b border-ink pb-1">Newsletter preferences</h2>
      {!sub ? (
        <p className="text-neutral-500">You are not currently subscribed to any newsletters.</p>
      ) : (
        <div className="border border-rule p-4 mb-8">
          <form action={updateNewsletter} className="flex flex-col gap-4">
            <div>
              <label className="kicker block mb-1">Frequency</label>
              <select 
                name="frequency" 
                defaultValue={sub.frequency || 'daily'} 
                disabled={sub.status === 'unsubscribed'}
                className="border border-ink p-2 w-full max-w-xs bg-transparent"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="breaking">Breaking News Only</option>
              </select>
            </div>
            
            <div className="flex gap-3">
              {sub.status === 'unsubscribed' ? (
                <>
                  <input type="hidden" name="action" value="update" />
                  <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Resubscribe</button>
                  <span className="kicker text-neutral-500 py-2">Currently unsubscribed</span>
                </>
              ) : (
                <>
                  <input type="hidden" name="action" value="update" />
                  <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Save frequency</button>
                  <button 
                    formAction={async (formData) => {
                      'use server'
                      formData.set('action', 'unsubscribe')
                      await updateNewsletter(formData)
                    }}
                    className="kicker border border-ink px-4 py-2 hover:bg-neutral-100"
                  >
                    Unsubscribe
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      )}

      <h2 className="kicker mb-2 mt-8 border-b border-ink pb-1">Poll voting history</h2>
      {votes.length === 0 ? (
        <p className="kicker text-neutral-500">You haven't voted in any polls yet.</p>
      ) : (
        <ul>
          {votes.map((v) => {
            const pollTitle = typeof v.poll === 'object' ? v.poll?.title : 'Unknown Poll'
            return (
              <li key={v.id} className="flex flex-col sm:flex-row sm:justify-between border-b border-rule py-3 text-sm gap-2">
                <span>
                  <Link href={`/polls/${v.poll?.slug || v.poll?.id}`} className="underline font-medium">
                    {pollTitle}
                  </Link>
                  <span className="ml-2 text-neutral-500">{new Date(v.createdAt).toLocaleDateString('en-GB')}</span>
                </span>
                <span className="text-neutral-700 bg-neutral-100 px-2 py-1 rounded self-start sm:self-auto">
                  {v.answer || v.optionKey || 'Voted'}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
// A small client wrapper to open the modal manually from the page
