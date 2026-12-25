import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export default async function LivescoresLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('livescores'))) {
    return <PageDisabledNotice title="Livescores paused" />
  }
  return <>{children}</>
}
