import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function DataLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('data'))) {
    return <PageDisabledNotice title="Data stories paused" />
  }
  return <>{children}</>
}
