import React from 'react'
import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { isAdmin, isSportsStaff, isTechStaff } from '@/access/roles'
import { getMatrixEntities } from '@/lib/adminMatrix'
import { getPayloadClient } from '@/lib/articles'
import MatrixTable from '@/components/admin-dashboard/MatrixTable'
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary'

export default async function MatrixEntityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const payload = await getPayloadClient()
  const entities = getMatrixEntities(payload)
  const entity = entities.find(e => e.slug === slug)
  if (!entity) notFound()

  if (!isAdmin(user)) {
    if (entity.department === 'sports' && !isSportsStaff(user)) redirect('/admin-dashboard')
    if (entity.department === 'tech' && !isTechStaff(user)) redirect('/admin-dashboard')
    if (entity.department === 'admin') redirect('/admin-dashboard')
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-display text-white capitalize">{entity.name}</h1>
          <p className="text-gray-400 mt-2 text-sm">{entity.description || `Filter, search, and export all ${entity.name.toLowerCase()} records.`}</p>
        </div>
      </div>
      
      <ClientErrorBoundary workspace={`matrix:${entity.slug}`} fallbackTitle="Data Matrix hit a snag">
        <MatrixTable entity={entity} />
      </ClientErrorBoundary>
    </div>
  )
}