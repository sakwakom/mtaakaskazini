import React from 'react'
import type { PayloadRequest } from 'payload'

const STAFF_ROLES: string[] = ['admin', 'editor', 'author']

export default function WidgetGrid(props: { req: PayloadRequest }) {
  const role = (props.req.user as { role?: string } | null | undefined)?.role ?? 'reader'
  if (!STAFF_ROLES.includes(role)) return null

  const card: React.CSSProperties = {
    padding: 16,
    border: '1px solid var(--theme-elevation-150, #2a4a3a)',
    borderRadius: 8,
    background: 'var(--theme-elevation-50, #0f1a14)',
  }
  const label: React.CSSProperties = {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    opacity: 0.7,
  }
  const value: React.CSSProperties = { fontSize: 20, fontWeight: 600, marginTop: 4 }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16,
        marginBottom: 24,
      }}
    >
      <div style={card}>
        <div style={label}>Signed in as</div>
        <div style={value}>{role}</div>
      </div>
      {/* Real widgets (Data Health, Today's Fixtures, ...) will go here */}
    </div>
  )
}