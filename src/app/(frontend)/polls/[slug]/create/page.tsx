/**
 * polls/create/page.tsx
 * The free "Create a poll" page. Needs a logged-in user with a verified email. Lists the
 * organisations the user manages. Polls from staff and organisation managers go live at once;
 * others are reviewed by an editor first.
 */
import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { managedOrgs } from '@/lib/quizAccess'
import { PollBuilder } from '@/components/PollBuilder'

export const dynamic = 'force-dynamic'

export default async function CreatePoll() {
  const user: any = await getCurrentUser()
  const head = (
    <>
      <p className="kicker">Have your say</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Create a poll</h1>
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
          to create a poll.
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
  const orgs = await managedOrgs(user)

  return (
    <div className="mx-auto max-w-2xl py-10">
      {head}
      <p className="mb-6 text-neutral-700">
        Creating a poll is free. Add one or more questions: choose-from-options, or an open blank
        box. Polls from individuals are checked by an editor before they go live.
      </p>
      <PollBuilder orgs={orgs} />
    </div>
  )
}
