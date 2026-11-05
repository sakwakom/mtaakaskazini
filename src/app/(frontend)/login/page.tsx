import Link from 'next/link'
import { LoginForm } from '@/components/AuthForms'

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md py-16">
      <h1 className="headline mb-6 text-5xl">Log in</h1>
      <LoginForm />
      <p className="kicker mt-6">
        New to <strong>Kaskazini Intel?</strong>{' '}
        <Link href="/signup" className="underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}
