/**
 * import-fixtures/page.tsx
 * The staff-only CSV import page for fixtures at /import-fixtures (editors and admins; everyone
 * else gets a 404). Explains the columns, the rules the import checks, shows an example and hosts
 * the form, which starts as a dry run.
 */
import { notFound } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { ImportFixturesForm } from '@/components/ImportFixturesForm'

export const dynamic = 'force-dynamic'

const EXAMPLE = `competition,date,time,home,away,stadium,round,group,free,regular,vip,vvip,neutral,leg,hire
Kenya Premier League 2026/27,2026-11-07,15:00,Gor Mahia,Tusker FC,Nyayo Stadium,Gameweek 9,,,300,1000,2000,,,
Kenya Premier League 2026/27,2026-11-08,15:00,Bandari FC,Sofapaka FC,Kasarani Stadium,Gameweek 9,,,300,,,yes,1,150000
Kenya Premier League 2026/27,2026-11-07,17:00,AFC Leopards,KCB FC,Kasarani Stadium,Gameweek 9,,yes,,,,,,`

export default async function ImportFixturesPage() {
  const user = await getCurrentUser()
  if (!isEditorOrAdmin(user)) notFound()

  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="kicker">Scores</p>
      <h1 className="headline mb-4 text-5xl">Import fixtures</h1>
      <p className="mb-3 text-neutral-700">
        Upload a CSV saved as UTF-8, one row per match, for a whole season or tournament. Required
        columns: <code>competition, date, time, home, away, stadium</code>. Optional:{' '}
        <code>round, group, free, regular, vip, vvip, neutral, leg, hire</code>.
      </p>
      <ul className="mb-4 list-disc pl-5 text-sm text-neutral-700">
        <li>
          The competition must already exist, written exactly as in the admin, and must be a manual
          one. API competitions cannot be imported.
        </li>
        <li>
          The stadium must already exist, written exactly as under Admin, Scores, Stadiums. Import
          or add stadiums first.
        </li>
        <li>Dates are YYYY-MM-DD. Times are HH:mm in Nairobi time.</li>
        <li>
          The round or gameweek (e.g. Gameweek 9, Quarter-final) is required for leagues, cups and
          tournaments. Only friendlies may leave it blank.
        </li>
        <li>
          A stadium cannot host two matches at the same kickoff time. A clash with a saved match, or
          with an earlier row in the same file, is refused and names the other match.
        </li>
        <li>
          A team can only play in competitions of its own sport. A team that does not exist yet is
          created with the competition's sport and gender (men's or women's). A mixed competition
          cannot create teams: add them under Admin, Scores, Teams first.
        </li>
        <li>
          Prices are in KES. A blank price means that ticket tier does not exist for the match. Put
          yes in <code>free</code> for a free-entry match. The older column name <code>normal</code>{' '}
          still works for <code>regular</code>.
        </li>
        <li>
          Optional <code>neutral</code> (yes for a match on a neutral ground, which charges no team),{' '}
          <code>leg</code> (1 or 2 for a two-legged tie) and <code>hire</code> (whole KES for this
          match). Leave <code>hire</code> blank to copy the stadium&apos;s cost. A match with free use,
          or at the home team&apos;s own ground, is set to 0 automatically.
        </li>
        <li>
          Duplicates (same competition, teams and kickoff) are skipped, so re-uploading a corrected
          file is safe.
        </li>
        <li>
          Up to 2,000 rows and 900 KB per file. Split a bigger season into several files. Match
          officials, events and gate figures are added on each match in the admin.
        </li>
      </ul>
      <pre className="mb-6 overflow-x-auto border border-rule p-3 text-xs">{EXAMPLE}</pre>
      <ImportFixturesForm />
    </div>
  )
}
