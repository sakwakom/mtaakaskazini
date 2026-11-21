import React from 'react'
import type { Payload } from 'payload'
import DataHealth from './DataHealth'
import TodayFixtures from './TodayFixtures'
import LiveNow from './LiveNow'
import PendingReview from './PendingReview'
import AdminMetrics from './AdminMetrics'
import TopPages from './TopPages'
import KplSnapshot from './KplSnapshot'
import MyContent from './MyContent'
import ArticleTraffic from './ArticleTraffic'
import CategoryTraffic from './CategoryTraffic'
import LineupHygiene from './LineupHygiene'
import DashboardSection from './DashboardSection'

const STAFF_ROLES: string[] = ['admin', 'editor', 'author']

export default function WidgetGrid(props: { user?: { role?: string } | null; payload: Payload }) {
  const role = (props.user as { role?: string } | null | undefined)?.role ?? 'reader'
  if (!STAFF_ROLES.includes(role)) return null

  const isAdminEditor = role === 'admin' || role === 'editor'

  return (
    <div style={{ marginBottom: 24, maxWidth: 1200 }}>
      {/* --- DATA HEALTH --- */}
      {isAdminEditor && props.payload && (
        <DashboardSection title="Data Health & Integrity" variant="section" defaultOpen>
          <DataHealth payload={props.payload} />
        </DashboardSection>
      )}

      {/* --- MATCHDAY OPS --- */}
      {isAdminEditor && props.payload && (
        <DashboardSection title="Matchday Operations" variant="section" defaultOpen>
          <DashboardSection title="Today's Fixtures" variant="widget" defaultOpen>
            <TodayFixtures payload={props.payload} />
          </DashboardSection>
          <DashboardSection title="Live Now" variant="widget">
            <LiveNow payload={props.payload} />
          </DashboardSection>
          <DashboardSection title="Lineup Hygiene" variant="widget">
            <LineupHygiene payload={props.payload} />
          </DashboardSection>
          <DashboardSection title="KPL Snapshot" variant="widget">
            <KplSnapshot payload={props.payload} />
          </DashboardSection>
        </DashboardSection>
      )}

      {/* --- EDITORIAL & REVIEW --- */}
      {isAdminEditor && props.payload && (
        <DashboardSection title="Editorial & Review" variant="section">
          <PendingReview payload={props.payload} />
        </DashboardSection>
      )}
      {role === 'author' && props.payload && props.user && (
        <DashboardSection title="My Content" variant="section" defaultOpen>
          <MyContent payload={props.payload} userId={(props.user as any).id} />
        </DashboardSection>
      )}

      {/* --- SITE TRAFFIC --- */}
      {isAdminEditor && props.payload && (
        <DashboardSection title="Site Traffic & Audience" variant="section">
          <DashboardSection title="Metrics" variant="widget">
            <AdminMetrics payload={props.payload} />
          </DashboardSection>
          <DashboardSection title="Top Pages" variant="widget">
            <TopPages payload={props.payload} />
          </DashboardSection>
          <DashboardSection title="Article Traffic" variant="widget">
            <ArticleTraffic payload={props.payload} />
          </DashboardSection>
          <DashboardSection title="Categories" variant="widget">
            <CategoryTraffic payload={props.payload} />
          </DashboardSection>
        </DashboardSection>
      )}
    </div>
  )
}