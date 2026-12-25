import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function DataTroveLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('dataTrove'))) {
    return <PageDisabledNotice title="Data Trove paused" />
  }
  return <>{children}</>
}
