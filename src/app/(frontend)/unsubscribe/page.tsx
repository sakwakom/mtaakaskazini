import Link from 'next/link'
import { unsubscribe } from '@/app/(frontend)/actions'

export const dynamic = 'force-dynamic'

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string; status?: string }>
}) {
  const { token, done, status } = await searchParams

  let result: { ok: boolean; status: 'unsubscribed' | 'already' | 'invalid' } | null = null
  if (done === '1') {
    result = {
      ok: status === 'unsubscribed' || status === 'already',
      status:
        status === 'already' ? 'already' : status === 'unsubscribed' ? 'unsubscribed' : 'invalid',
    }
  }
  // A link opened with ?token= only shows the confirm button below. Mail scanners and link previews fetch
  // links automatically, so a GET must never unsubscribe anyone; the button posts to the unsubscribe action.

  const ok = result?.ok ?? false
  const headline = !result
    ? 'Unsubscribe'
    : ok
      ? 'Unsubscribed'
      : 'Link not valid'
  const copy = !result
    ? token
      ? 'Press the button to stop receiving our newsletters.'
      : 'Use the unsubscribe link from any newsletter email, or manage your subscription in your account settings.'
    : ok
      ? result.status === 'already'
        ? 'This email address is already unsubscribed from our newsletters.'
        : 'You have been removed from our mailing list and will no longer receive newsletters.'
      : 'This unsubscribe link is missing, invalid, or expired.'

  return (
    <div className="mx-auto max-w-md py-16">
      <h1 className="headline mb-4 text-5xl">{headline}</h1>
      <p className="mb-6 text-lg">{copy}</p>

      {token && !ok && (
        <form action={unsubscribe} className="mb-6">
          <input type="hidden" name="token" value={token} />
          <button
            type="submit"
            className="kicker bg-ink px-5 py-3 text-white hover:bg-accent"
          >
            Confirm unsubscribe
          </button>
        </form>
      )}

      <div className="flex gap-6">
        <Link href="/account" className="kicker underline">
          Account preferences
        </Link>
        <Link href="/" className="kicker underline">
          Back home
        </Link>
      </div>
    </div>
  )
}
