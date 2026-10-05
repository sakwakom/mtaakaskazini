/**
 * import-raises/page.tsx
 * The staff-only CSV import page for startup raises at /import-raises (editors and admins;
 * everyone else gets a 404). Explains the columns, shows an example row and hosts the form.
 */
import { notFound } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { ImportRaisesForm } from '@/components/ImportRaisesForm'

export const dynamic = 'force-dynamic'

const EXAMPLE = `startup,niche,date,amount,round,investors,source,source_url,country,website,notes
Example Pay,Fintech,2026-09-27,2.5M,Seed,Example Capital:1.5M;Angel Group:500K,Company announcement,https://example.com/news,Kenya,https://example.com,Figures converted from KES`

export default async function ImportRaisesPage() {
  const user = await getCurrentUser()
  if (!isEditorOrAdmin(user)) notFound()

  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="kicker">Startups</p>
      <h1 className="headline mb-4 text-5xl">Import raises</h1>
      <p className="mb-3 text-neutral-700">
        Upload a CSV saved as UTF-8. Required columns:{' '}
        <code>startup, niche, date, amount, round, source</code>. Optional:{' '}
        <code>investors, source_url, country, website, notes</code>.
      </p>
      <ul className="mb-4 list-disc pl-5 text-sm text-neutral-700">
        <li>The niche must already exist under Admin, Startups, Startup niches.</li>
        <li>
          Dates are YYYY-MM-DD. Amounts are US dollars and can be written 2.5M, 750K or 500000.
        </li>
        <li>
          Rounds: Pre-seed, Seed, Series A, Series B, Series C, Series D+, Bridge, Debt, Grant,
          Other.
        </li>
        <li>
          Investors go in one cell, separated by semicolons, each as Name:amount. The amount is
          optional. Their amounts cannot add up to more than the raise.
        </li>
        <li>
          Duplicates (same startup, niche, date, round and amount) are skipped, so re-uploading a
          corrected file is safe.
        </li>
      </ul>
      <pre className="mb-6 overflow-x-auto border border-rule p-3 text-xs">{EXAMPLE}</pre>
      <ImportRaisesForm />
    </div>
  )
}
