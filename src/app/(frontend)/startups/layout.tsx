import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export default async function StartupsLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('startups'))) {
    return <PageDisabledNotice title="Startups tracker paused" />
  }
  return <>{children}</>
}
