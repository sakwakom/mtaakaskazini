import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function PollsLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('polls'))) {
    return <PageDisabledNotice title="Polls paused" />
  }
  return <>{children}</>
}
