import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function JobsLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('jobs'))) {
    return <PageDisabledNotice title="Jobs board paused" />
  }
  return <>{children}</>
}
