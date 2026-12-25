import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function EventsLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('events'))) {
    return <PageDisabledNotice title="Events paused" />
  }
  return <>{children}</>
}
