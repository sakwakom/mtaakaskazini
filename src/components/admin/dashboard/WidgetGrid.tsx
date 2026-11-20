import React from 'react'
import type { Payload } from 'payload'
import DataHealth from './DataHealth'
import TodayFixtures from './TodayFixtures'
import LiveNow from './LiveNow'
import PendingReview from './PendingReview'
import AdminMetrics from './AdminMetrics'
import TopPages from './TopPages'
import CategoryTraffic from './CategoryTraffic'
import KplSnapshot from './KplSnapshot'
import ArticleTraffic from './ArticleTraffic'
import MyContent from './MyContent'

const STAFF_ROLES: string[] = ['admin', 'editor', 'author']

type WidgetGridProps = {
  user?: { role?: string } | null
  payload: Payload
}

export default function WidgetGrid(props: WidgetGridProps) {
  const role = (props.user as { role?: string } | null | undefined)?.role ?? 'reader'
  if (!STAFF_ROLES.includes(role)) return null

  const canSeeDataHealth = role === 'admin' || role === 'editor'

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
    <div style={{ marginBottom: 24 }}>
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
      </div>

      {canSeeDataHealth && props.payload && <DataHealth payload={props.payload} />}
      {canSeeDataHealth && props.payload && <LiveNow payload={props.payload} />}
      {canSeeDataHealth && props.payload && <PendingReview payload={props.payload} />}
      {canSeeDataHealth && props.payload && <AdminMetrics payload={props.payload} />}
      {canSeeDataHealth && props.payload && <TopPages payload={props.payload} />}
      {canSeeDataHealth && props.payload && <CategoryTraffic payload={props.payload} />}
      {canSeeDataHealth && props.payload && <KplSnapshot payload={props.payload} />}
      {canSeeDataHealth && props.payload && <ArticleTraffic payload={props.payload} />}
      {role === 'author' && props.payload && props.user && <MyContent payload={props.payload} userId={(props.user as any).id} />}
      {canSeeDataHealth && props.payload && <TodayFixtures payload={props.payload} />}
    </div>
  )
}
