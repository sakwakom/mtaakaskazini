
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'

export default async function VerifyEmail({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  let ok = false
  if (token) {
    try {
      const payload = await getPayloadClient()
      ok = await payload.verifyEmail({ collection: 'users', token })
    } catch {
      ok = false
    }
  }
  return (
    <div className="mx-auto max-w-md py-16">
      <h1 className="headline mb-4 text-5xl">{ok ? 'Email verified' : 'Link not valid'}</h1>
      <p className="mb-6 text-lg">
        {ok ? 'You can now log in and comment.' : 'This link has expired or was already used. Try logging in, or sign up again.'}
      </p>
      <Link href={ok ? '/login' : '/signup'} className="kicker underline">
        {ok ? 'Log in' : 'Sign up'}
      </Link>
    </div>
  )
}