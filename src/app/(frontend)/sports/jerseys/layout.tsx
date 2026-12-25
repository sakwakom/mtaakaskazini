import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function JerseysLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('jerseys'))) {
    return <PageDisabledNotice title="Jerseys paused" />
  }
  return <>{children}</>
}
