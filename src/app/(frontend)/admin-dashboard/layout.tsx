import React from 'react'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import AdminSidebar from '@/components/admin-dashboard/AdminSidebar'

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const user: any = await getCurrentUser()

  // Security: Only admin and editor can access
  if (!user || (user.role !== 'admin' && user.role !== 'editor')) {
    redirect('/login')
  }

  return (
    <div className="flex min-h-screen bg-[#0a0f0d] text-white">
      <AdminSidebar user={user} />
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="mx-auto max-w-7xl">
          {children}
        </div>
      </main>
    </div>
  )
}