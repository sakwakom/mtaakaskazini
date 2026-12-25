import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function GateTrackerLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('gateTracker'))) {
    return <PageDisabledNotice title="Gate tracker paused" />
  }
  return <>{children}</>
}
