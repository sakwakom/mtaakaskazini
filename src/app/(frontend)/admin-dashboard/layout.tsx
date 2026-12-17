import React from 'react'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getPayloadClient } from '@/lib/articles'
import { getMatrixEntities } from '@/lib/adminMatrix'
import AdminSidebar from '@/components/admin-dashboard/AdminSidebar'

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const rawUser: any = await getCurrentUser()

  // Security: Any logged-in user can access the dashboard shell.
  // Data access is restricted by RBAC/FBAC in the Sidebar and API routes.
  if (!rawUser) {
    redirect('/login')
  }

  const payload = await getPayloadClient()
  const entities = getMatrixEntities(payload)

  // Sanitize user object to prevent React serialization errors
  const safeUser = {
    id: rawUser.id,
    role: rawUser.role,
    departments: rawUser.departments || [],
    name: rawUser.name || rawUser.email,
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-[#0a0f0d] text-white">
      <AdminSidebar user={safeUser} entities={entities} />
      <main className="min-w-0 flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
        <div className="mx-auto max-w-7xl">
          {children}
        </div>
      </main>
    </div>
  )
}