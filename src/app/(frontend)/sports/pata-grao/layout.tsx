import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function PataGraoLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('pataGrao'))) {
    return <PageDisabledNotice title="Pata Grao paused" />
  }
  return <>{children}</>
}
