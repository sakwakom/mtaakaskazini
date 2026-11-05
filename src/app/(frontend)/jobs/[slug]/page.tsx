/**
 * jobs/[slug]/page.tsx
 * One job: company name and logo, title, labels, location (or the remote region), pay, a
 * short overview, key responsibilities, requirements and a high-contrast Apply button (top and
 * bottom). Closed jobs show a notice instead of the button. Includes schema.org JobPosting
 * data for Google. Editors can preview jobs that are not live.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { EMPLOYMENT, LEVELS, WORK_MODES, ago, labelOf, locationText, toJob } from '@/lib/jobs'
import { ShareButtons } from '@/components/ShareButtons'
import { JsonLd } from '@/components/JsonLd'

export const dynamic = 'force-dynamic'
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
const SCHEMA_TYPE: Record<string, string> = {
  'full-time': 'FULL_TIME',
  'part-time': 'PART_TIME',
  contract: 'CONTRACTOR',
  temporary: 'TEMPORARY',
  volunteer: 'VOLUNTEER',
}

export default async function JobPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayloadClient()
  const doc: any = (
    await payload.find({
      collection: 'jobs',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!doc) notFound()
  const user = await getCurrentUser()
  if (doc.status !== 'live' && doc.status !== 'closed' && !isEditorOrAdmin(user)) notFound()

  const job = toJob(doc)
  const closed =
    job.status === 'closed' || (!!job.closesAt && new Date(job.closesAt).getTime() < Date.now())
  const url = `${SITE}/jobs/${job.slug}`

  const apply = job.applyHref && !closed && (
    <a
      href={job.applyHref}
      target={job.applyHref.startsWith('http') ? '_blank' : undefined}
      rel="nofollow noopener noreferrer"
      className="inline-block bg-accent px-8 py-4 text-lg font-bold text-white hover:opacity-90"
    >
      Apply now
    </a>
  )

  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: [job.overview, ...job.responsibilities, ...job.requirements].join('\n'),
    datePosted: job.postedAt ?? undefined,
    validThrough: job.closesAt ?? undefined,
    employmentType: SCHEMA_TYPE[job.employment],
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company,
      sameAs: job.companyUrl ?? undefined,
      logo: job.logo ?? undefined,
    },
  }
  if (job.mode === 'remote') {
    ld.jobLocationType = 'TELECOMMUTE'
    ld.applicantLocationRequirements = { '@type': 'Country', name: job.remoteRegion || 'Global' }
  } else {
    ld.jobLocation = {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.city ?? undefined,
        addressCountry: job.country ?? undefined,
      },
    }
  }

  return (
    <article className="mx-auto max-w-3xl py-10">
      <JsonLd data={ld} />
      <nav className="kicker mb-4 text-neutral-500">
        <Link href="/jobs" className="hover:underline">
          Jobs
        </Link>{' '}
        › {job.niche}
      </nav>

      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-rule bg-white">
          {job.logo ? (
            <img
              src={job.logo}
              alt={`${job.company} logo`}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="headline text-3xl text-neutral-800">{job.company.slice(0, 1)}</span>
          )}
        </div>
        <p className="kicker text-neutral-500">
          Hiring:{' '}
          {job.companyUrl ? (
            <a
              href={job.companyUrl}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="underline"
            >
              {job.company}
            </a>
          ) : (
            job.company
          )}
        </p>
      </div>

      <h1 className="headline mt-3 text-5xl md:text-6xl">{job.title}</h1>
      <ul className="mt-3 flex flex-wrap gap-2">
        {[
          labelOf(WORK_MODES, job.mode),
          labelOf(LEVELS, job.level),
          labelOf(EMPLOYMENT, job.employment),
          job.niche,
        ]
          .filter(Boolean)
          .map((c) => (
            <li key={c} className="kicker border border-ink px-2 py-1">
              {c}
            </li>
          ))}
      </ul>
      <p className="mt-3 text-lg">
        {locationText(job)}
        {job.tzNote ? ` · ${job.tzNote}` : ''}
      </p>
      <p className="text-lg">{job.pay ?? 'Pay not shown'}</p>
      <p className="kicker mt-2 text-neutral-500">
        Posted {ago(job.postedAt)}
        {job.closesAt
          ? ` · closes ${new Date(job.closesAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Nairobi' })}`
          : ''}
      </p>

      <div className="my-6">
        {apply}
        {closed && (
          <p className="kicker border-l-4 border-red-600 bg-neutral-50 p-3">
            This job is no longer open for applications.
          </p>
        )}
      </div>

      <h2 className="kicker mb-2 border-b border-ink pb-1">About the role</h2>
      <p className="mb-6 whitespace-pre-wrap text-lg leading-relaxed">{job.overview}</p>

      {job.responsibilities.length > 0 && (
        <>
          <h2 className="kicker mb-2 border-b border-ink pb-1">Key responsibilities</h2>
          <ul className="mb-6 list-disc space-y-1 pl-6 text-lg">
            {job.responsibilities.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </>
      )}
      {job.requirements.length > 0 && (
        <>
          <h2 className="kicker mb-2 border-b border-ink pb-1">Requirements</h2>
          <ul className="mb-6 list-disc space-y-1 pl-6 text-lg">
            {job.requirements.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </>
      )}

      <div className="my-8">{apply}</div>
      <ShareButtons url={url} title={`${job.title} at ${job.company}`} />
      <p className="kicker mt-6 text-neutral-500">
        Kaskazini Intel does not charge applicants and is not the employer. Never pay to apply, and report
        anything suspicious to the editors.
      </p>
    </article>
  )
}
