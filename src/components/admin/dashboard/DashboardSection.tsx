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
    borderRadius: 2,
    marginBottom: isSection ? 24 : 12,
    overflow: 'hidden',
  }

  const toggleStyle: React.CSSProperties = {
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    padding: '4px 8px',
    border: '1px solid currentColor',
    borderRadius: 2,
    opacity: 0.7,
    color: 'inherit',
  }

  return (
    <details style={detailsStyle} open={defaultOpen} className="ki-dash-section">
      <style>{`
        .ki-dash-section summary { list-style: none; }
        .ki-dash-section summary::-webkit-details-marker { display: none; }
        .ki-dash-section .ki-toggle-expand { display: inline; }
        .ki-dash-section .ki-toggle-collapse { display: none; }
        .ki-dash-section[open] .ki-toggle-expand { display: none; }
        .ki-dash-section[open] .ki-toggle-collapse { display: inline; }
      `}</style>
      <summary style={summaryStyle}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{title}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {count !== undefined && (
            <span style={{ fontSize: 11, opacity: 0.6, fontWeight: 400, fontFamily: 'monospace' }}>
              {count}
            </span>
          )}
          <span className="ki-toggle-expand" style={toggleStyle}>
            Expand
          </span>
          <span className="ki-toggle-collapse" style={toggleStyle}>
            Collapse
          </span>
        </span>
      </summary>
      <div style={{ padding: isSection ? 16 : 12 }}>{children}</div>
    </details>
  )
}
