/**
 * JobCard.tsx
 * One job in the list: company logo and name, job title (links to the job), location, labels
 * for work mode, level, employment type and niche, pay, and how long ago it was posted.
 */
import Link from 'next/link'
import { EMPLOYMENT, LEVELS, WORK_MODES, ago, labelOf, locationText, type JobRow } from '@/lib/jobs'

export function JobCard({ job }: { job: JobRow }) {
  const chip = 'kicker border border-ink px-2 py-1'
  return (
    <article
      className={`flex gap-4 border-b border-rule py-5 ${job.featured ? 'bg-neutral-50 px-3' : ''}`}
    >
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden border border-rule bg-white">
        {job.logo ? (
          <img src={job.logo} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="headline text-2xl text-neutral-800">{job.company.slice(0, 1)}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="kicker text-neutral-500">
          {job.company}
          {job.featured ? ' · Featured' : ''}
        </p>
        <Link href={`/jobs/${job.slug}`}>
          <h2 className="headline text-2xl hover:underline">{job.title}</h2>
        </Link>
        <p className="mt-1 text-sm text-neutral-700">
          {locationText(job)}
          {job.pay ? ` · ${job.pay}` : ''}
        </p>
        <ul className="mt-2 flex flex-wrap gap-2">
          <li className={`${chip} ${job.mode === 'remote' ? 'bg-ink text-white' : ''}`}>
            {labelOf(WORK_MODES, job.mode)}
          </li>
          <li className={chip}>{labelOf(LEVELS, job.level)}</li>
          <li className={chip}>{labelOf(EMPLOYMENT, job.employment)}</li>
          {job.niche && <li className={chip}>{job.niche}</li>}
        </ul>
        <p className="kicker mt-2 text-neutral-500">{ago(job.postedAt)}</p>
      </div>
      <Link
        href={`/jobs/${job.slug}`}
        className="kicker hidden h-fit shrink-0 self-center bg-ink px-4 py-3 text-white hover:bg-accent sm:inline-block"
      >
        View and apply
      </Link>
    </article>
  )
}
