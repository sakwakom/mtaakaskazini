import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function OurStoriesLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('ourStories'))) {
    return <PageDisabledNotice title="Our Stories paused" />
  }
  return <>{children}</>
}
