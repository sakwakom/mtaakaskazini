import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function DemoLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('demo'))) {
    return <PageDisabledNotice title="Demo paused" />
  }
  return <>{children}</>
}
