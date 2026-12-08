/* src/components/admin/dashboard/QuickActions.tsx */
'use client'

import React from 'react'
import Link from 'next/link'
import DashboardSection from './DashboardSection' // Removed the { }

export const QuickActions = () => {
  return (
    <DashboardSection title="Quick Actions & Shortcuts">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          padding: '16px',
        }}
      >
        <Link href="/Kaskazini/collections/articles/create" style={cardStyle}>
          <span style={{ fontSize: '20px' }}>✍️</span>
          <strong style={{ color: '#fff', marginTop: '8px' }}>Write Article</strong>
          <small style={{ color: 'rgba(255,255,255,0.6)' }}>Draft a new story</small>
        </Link>

        <Link href="/Kaskazini/collections/matches/create" style={cardStyle}>
          <span style={{ fontSize: '20px' }}>⚽</span>
          <strong style={{ color: '#fff', marginTop: '8px' }}>Add Match</strong>
          <small style={{ color: 'rgba(255,255,255,0.6)' }}>Create a new fixture</small>
        </Link>

        <Link href="/Kaskazini/collections/startups" style={cardStyle}>
          <span style={{ fontSize: '20px' }}>🚀</span>
          <strong style={{ color: '#fff', marginTop: '8px' }}>Startups</strong>
          <small style={{ color: 'rgba(255,255,255,0.6)' }}>Manage directory</small>
        </Link>

        <Link href="/import-fixtures" style={cardStyle}>
          <span style={{ fontSize: '20px' }}>📥</span>
          <strong style={{ color: '#fff', marginTop: '8px' }}>Bulk Import</strong>
          <small style={{ color: 'rgba(255,255,255,0.6)' }}>Upload CSV fixtures</small>
        </Link>
      </div>
    </DashboardSection>
  )
}

export default QuickActions

const cardStyle = {
  display: 'flex',
  flexDirection: 'column' as const,
  padding: '16px',
  backgroundColor: '#101a14',
  border: '1px dotted rgba(255,255,255,0.2)',
  borderRadius: '4px',
  textDecoration: 'none',
  transition: 'border-color 0.2s',
}
