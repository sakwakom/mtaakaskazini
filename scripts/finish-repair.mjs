/**
 * finish-repair.mjs: finishes the data side of the competitions repair in one run.
 *   node scripts/finish-repair.mjs            DRY RUN: shows everything, changes nothing
 *   node scripts/finish-repair.mjs --apply    backup (2 places) -> Nationwide seed -> entered teams -> checks -> schema lock
 * Steps:
 *   1. (apply only) backup to two places; stops if the backup fails
 *   2. scripts/seedNationwide.ts (dry run, or APPLY=1 in apply mode)
 *   3. entered teams (entryTeams) for the football leagues and Eric Shirley Shield, taken from the teams in
 *      their matches. Skips any competition that already has entered teams. Dry run really runs the insert
 *      inside a transaction and rolls it back, so the counts are exact.
 *   4. checks: tables exist, competition count, entered teams vs teams in matches
 *   5. (apply only) writes schema.lock.json if the schema lock test files are in the project
 * The database URL is read from .env (DATABASE_URL) and is never printed.
 */
import { readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const APPLY = process.argv.includes('--apply')
const LEAGUES = [14, 15, 16, 23, 24, 25, 26, 27, 28, 32] // KPL, WPL, NSL, WNSL A/B, Div One A-D, Eric Shirley Shield
const SECOND = process.env.KI_BACKUP_SECOND || 'G:\\My Drive\\Projo\\KI_BACKUP_SECOND'

const require = createRequire(import.meta.url)
let pg
try {
  pg = require('pg')
} catch {
  console.error('Cannot load the "pg" package. Run: npm ls pg   (then tell me what it prints)')
  process.exit(1)
}

function dbUrl() {
  if (!existsSync('.env'))
    throw new Error('.env not found (run this from C:\\Projects\\mtaakaskazini)')
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(
      /^\s*(?:export\s+)?(DATABASE_URL|DATABASE_URI|POSTGRES_URL)\s*=\s*(.+?)\s*$/,
    )
    if (!m) continue
    const v = m[2].replace(/^["']|["']$/g, '')
    if (/^postgres(ql)?:\/\//.test(v)) return v
  }
  throw new Error('No postgres URL in .env (looked for DATABASE_URL, DATABASE_URI, POSTGRES_URL)')
}

const head = (t) => console.log(`\n== ${t}`)
const tail = (text, n) => text.split(/\r?\n/).filter(Boolean).slice(-n).join('\n')
function run(cmd, args, env = {}) {
  return spawnSync(cmd, args, {
    shell: true,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    maxBuffer: 50 * 1024 * 1024,
  })
}

async function main() {
  console.log(APPLY ? '*** APPLY MODE ***' : '*** DRY RUN: nothing is saved ***')
  let problems = 0

  if (APPLY) {
    head('1. backup (2 places)')
    const r = spawnSync(
      'powershell',
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        'scripts/backup.ps1',
        '-Tag',
        'before-finish-repair',
        '-Second',
        `"${SECOND}"`,
      ],
      { stdio: 'inherit', shell: true },
    )
    if (r.status !== 0)
      throw new Error(
        'Backup failed or raised an alarm: nothing was changed. Fix the backup first.',
      )
  }

  head('2. Nationwide seed ' + (APPLY ? '(APPLY)' : '(dry run)'))
  const env = APPLY ? { APPLY: '1' } : {}
  if (!APPLY) delete process.env.APPLY
  const s = run('npx', ['payload', 'run', 'scripts/seedNationwide.ts'], env)
  console.log(tail((s.stdout || '') + (s.stderr || ''), 40))
  if (s.status !== 0) {
    problems++
    console.log('!! seedNationwide.ts exited with an error.')
    if (APPLY)
      throw new Error(
        'Stopped after the Nationwide seed failed (the backup is safe). Paste the output above to me.',
      )
  }

  const client = new pg.Client({ connectionString: dbUrl() })
  await client.connect()
  try {
    head('3. entered teams for the leagues (from the teams in their matches)')
    const pathRow = await client.query(
      `SELECT DISTINCT path FROM competitions_rels WHERE teams_id IS NOT NULL AND path ILIKE '%entry%'`,
    )
    const relPath = pathRow.rows.length === 1 ? pathRow.rows[0].path : 'entryTeams'
    if (pathRow.rows.length > 1)
      console.log(
        `!! several entry paths found (${pathRow.rows.map((x) => x.path).join(', ')}); using ${relPath}`,
      )
    await client.query('BEGIN')
    const ins = await client.query(
      `INSERT INTO competitions_rels (parent_id, path, teams_id, "order")
       SELECT competition_id, $1::varchar, team_id, row_number() OVER (PARTITION BY competition_id ORDER BY team_id)
       FROM (SELECT competition_id, home_team_id AS team_id FROM matches
             UNION SELECT competition_id, away_team_id FROM matches) x
       WHERE team_id IS NOT NULL AND competition_id = ANY($2::int[])
         AND NOT EXISTS (SELECT 1 FROM competitions_rels r WHERE r.parent_id = x.competition_id AND r.path = $1::varchar)
       RETURNING parent_id`,
      [relPath, LEAGUES],
    )
    const per = {}
    for (const r of ins.rows) per[r.parent_id] = (per[r.parent_id] || 0) + 1
    console.log(
      `${APPLY ? 'inserted' : 'would insert'} ${ins.rowCount} row(s):`,
      JSON.stringify(per),
    )
    await client.query(APPLY ? 'COMMIT' : 'ROLLBACK')
    if (!APPLY) console.log('(rolled back: dry run)')

    head('4. checks')
    const t = await client.query(
      `SELECT to_regclass('public.competitions_entries') AS e, to_regclass('public.competitions_rels') AS r, (SELECT count(*) FROM competitions) AS n`,
    )
    const tt = t.rows[0]
    console.log(
      `tables: entries=${tt.e ? 'ok' : 'MISSING'} rels=${tt.r ? 'ok' : 'MISSING'}   competitions=${tt.n}`,
    )
    if (!tt.e || !tt.r) problems++
    const rows = (
      await client.query(
        `SELECT c.id, c.name,
           (SELECT count(*) FROM competitions_rels r WHERE r.parent_id = c.id AND r.path = $1::varchar) AS entered,
           (SELECT count(DISTINCT t) FROM (SELECT home_team_id AS t FROM matches m WHERE m.competition_id = c.id
              UNION ALL SELECT away_team_id FROM matches m WHERE m.competition_id = c.id) x WHERE t IS NOT NULL) AS played
         FROM competitions c ORDER BY c.id`,
        [relPath],
      )
    ).rows
    console.log('id  entered/played  name')
    for (const r of rows) {
      const flag =
        Number(r.entered) > 0 && Number(r.entered) < Number(r.played)
          ? '  <- a team has played but is not entered'
          : ''
      if (flag) problems++
      console.log(
        `${String(r.id).padEnd(3)} ${String(r.entered).padStart(3)}/${String(r.played).padEnd(3)}        ${r.name}${flag}`,
      )
    }
    console.log('\n0 entered = no restriction yet (fill these by hand in the admin or leave open).')
  } catch (e) {
    try {
      await client.query('ROLLBACK')
    } catch {}
    throw e
  } finally {
    await client.end()
  }

  if (APPLY) {
    head('5. schema lock')
    if (existsSync('src/lib/schemaLock.ts') && existsSync('tests/int/schemaLock.int.spec.ts')) {
      if (problems) console.log('Skipped: fix the problems above first, then generate the lock.')
      else {
        const v = run('npx', ['vitest', 'run', 'tests/int/schemaLock.int.spec.ts'], {
          UPDATE_SCHEMA_LOCK: '1',
        })
        console.log(tail((v.stdout || '') + (v.stderr || ''), 12))
        console.log(
          existsSync('schema.lock.json')
            ? 'schema.lock.json written: commit it.'
            : '!! schema.lock.json was not written',
        )
      }
    } else
      console.log(
        'Skipped: save src/lib/schemaLock.ts and tests/int/schemaLock.int.spec.ts first, then run this step again.',
      )
  }

  console.log(
    `\n${problems ? `DONE WITH ${problems} PROBLEM(S): read the output above.` : 'DONE: no problems found.'}`,
  )
  console.log(
    APPLY
      ? 'Next: git add -A ; git commit -m "finish competition repair"'
      : 'Next: send me this output, then run with --apply.',
  )
  process.exit(problems ? 2 : 0)
}

main().catch((e) => {
  console.error('\nSTOPPED:', e.message)
  process.exit(1)
})
