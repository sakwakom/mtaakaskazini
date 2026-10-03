
import Link from 'next/link'
import { SignUpForm } from '@/components/AuthForms'

export default function SignUpPage() {
  return (
    <div className="mx-auto max-w-md py-16">
      <h1 className="headline mb-6 text-5xl">Create an account</h1>
      <SignUpForm />
      <p className="kicker mt-6">
        Already registered? <Link href="/login" className="underline">Log in</Link>
      </p>
    </div>
  )
}