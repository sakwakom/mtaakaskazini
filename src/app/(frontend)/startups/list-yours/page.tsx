/**
 * startups/list-yours/page.tsx
 * The public page for listing a startup. The form saves a PENDING profile for an editor to approve.
 */
import { STARTUP_TABS, SubTabs } from '@/components/SubTabs'
import { TEAM_SIZES } from '@/collections/Startups'
import { getPayloadClient } from '@/lib/articles'
import { COUNTRIES } from '@/lib/countries'
import { pageMeta } from '@/lib/seo'
import { StartupForm } from './StartupForm'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'List your startup',
  description: 'Add your startup to our directory so investors can find you.',
  path: '/startups/list-yours',
})

export default async function Page() {
  const payload = await getPayloadClient()
  const niches = (
    await payload.find({
      collection: 'startup-niches',
      where: { active: { not_equals: false } },
      sort: 'order',
      limit: 100,
      depth: 0,
    })
  ).docs.map((n: any) => ({ id: n.id as number, title: String(n.title) }))
  return (
    <div className="py-8">
      <p className="kicker">Data on Investors</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        List your startup
      </h1>
      <SubTabs tabs={STARTUP_TABS} current="list" label="Startup pages" />
      <p className="mb-6 max-w-2xl text-sm text-neutral-700">
        Tell us about your startup. An editor reviews every submission before it goes live. Funding
        rounds are added from public announcements with a source, so send us links to yours.
      </p>
      <StartupForm niches={niches} countries={COUNTRIES.map((c) => c.name)} sizes={TEAM_SIZES} />
    </div>
  )
}
