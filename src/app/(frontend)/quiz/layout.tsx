import { isPublicPageActive } from '@/lib/siteControlsServer'
import { PageDisabledNotice } from '@/components/PageDisabledNotice'

export const dynamic = 'force-dynamic'

export default async function QuizLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPublicPageActive('quiz'))) {
    return <PageDisabledNotice title="Quizzes paused" />
  }
  return <>{children}</>
}
