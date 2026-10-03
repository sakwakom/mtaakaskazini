
'use client'
import { useRouter } from 'next/navigation'

export function LogoutButton() {
  const router = useRouter()
  return (
    <button
      className="kicker hover:underline"
      onClick={async () => {
        await fetch('/api/users/logout', { method: 'POST' })
        router.refresh()
      }}
    >
      Log out
    </button>
  )
}