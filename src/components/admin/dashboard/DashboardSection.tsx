import React from 'react'

type Props = {
  title: string
  count?: string | number
  defaultOpen?: boolean
  children: React.ReactNode
  variant?: 'section' | 'widget'
}

export default function DashboardSection({
  title,
  count,
  defaultOpen = false,
  children,
  variant = 'section',
}: Props) {
  const isSection = variant === 'section'

  const summaryStyle: React.CSSProperties = {
    cursor: 'pointer',
    listStyle: 'none',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: isSection ? '12px 16px' : '10px 16px',
    background: 'var(--theme-elevation-50, #0a0f0d)',
    borderBottom: '1px solid var(--theme-elevation-150, #2a4a3a)',
    fontSize: isSection ? 13 : 12,
    fontWeight: isSection ? 700 : 600,
    textTransform: 'uppercase',
    letterSpacing: 1,
    opacity: isSection ? 0.9 : 0.8,
    userSelect: 'none',
  }

  const detailsStyle: React.CSSProperties = {
    background: 'var(--theme-elevation-0, #000)',
    border: '1px solid var(--theme-elevation-150, #2a4a3a)',
    borderRadius: 8,
    marginBottom: isSection ? 24 : 12,
    overflow: 'hidden',
  }

  return (
    <details style={detailsStyle} open={defaultOpen}>
      <summary style={summaryStyle}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg
            className="ki-dash-chevron"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transition: 'transform 0.2s ease' }}
          >
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
          {title}
        </span>
        {count !== undefined && (
          <span style={{ fontSize: 11, opacity: 0.6, fontWeight: 400 }}>{count}</span>
        )}
      </summary>
      <div style={{ padding: isSection ? 16 : 12 }}>
        {children}
      </div>
    </details>
  )
}