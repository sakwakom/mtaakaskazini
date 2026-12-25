import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function FeaturesLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('features'))) {
    return <PageDisabledNotice title="Features paused" />
  }
  return <>{children}</>
}
