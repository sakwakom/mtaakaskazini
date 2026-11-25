/**
 * migration-guard.mjs: run BEFORE `payload migrate`. Scans every migration that is new or changed
 * (git: untracked or modified files in src/migrations) or the files you pass as arguments.
 * It looks only at up(), never down().
 *   FAIL  DROP TABLE / DROP COLUMN / DROP TYPE / DROP SCHEMA / DELETE FROM / TRUNCATE
 *         (add a comment  ALLOW-DESTRUCTIVE: <reason>  to the file once you have checked it is intended)
 *   FAIL  the migration is not imported in src/migrations/index.ts
 *   WARN  DROP INDEX / DROP CONSTRAINT / ALTER COLUMN ... TYPE, or no .json snapshot next to the .ts
 * Usage: node scripts/migration-guard.mjs [file.ts ...]
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'

const HARD = [
  [/\bDROP\s+TABLE\b/i, 'DROP TABLE'],
  [/\bDROP\s+COLUMN\b/i, 'DROP COLUMN'],
  [/\bDROP\s+TYPE\b/i, 'DROP TYPE'],
  [/\bDROP\s+SCHEMA\b/i, 'DROP SCHEMA'],
  [/\bDELETE\s+FROM\b/i, 'DELETE FROM'],
  [/\bTRUNCATE\b/i, 'TRUNCATE'],
]
const SOFT = [
  [/\bDROP\s+INDEX\b/i, 'DROP INDEX'],
  [/\bDROP\s+CONSTRAINT\b/i, 'DROP CONSTRAINT'],
  [/\bALTER\s+COLUMN\b[^;]*\bTYPE\b/i, 'ALTER COLUMN TYPE'],
]

function pending() {
  const out = execSync('git status --porcelain -- src/migrations', { encoding: 'utf8' })
  return out
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => l.slice(3).trim().replace(/^"|"$/g, ''))
    .filter((f) => f.endsWith('.ts') && basename(f) !== 'index.ts')
}

export function scan(file) {
  const text = readFileSync(file, 'utf8')
  const lines = text.split(/\r?\n/)
  const downAt = lines.findIndex((l) => /export\s+async\s+function\s+down/.test(l))
  const upLines = downAt === -1 ? lines : lines.slice(0, downAt)
  const allowed = /ALLOW-DESTRUCTIVE:\s*\S{5,}/.test(text)
  const fails = []
  const warns = []
  upLines.forEach((line, i) => {
    const t = line.trim()
    if (t.startsWith('//') || t.startsWith('--') || t.startsWith('*')) return
    for (const [rx, label] of HARD)
      if (rx.test(line)) fails.push(`line ${i + 1}: ${label}: ${t.slice(0, 110)}`)
    for (const [rx, label] of SOFT)
      if (rx.test(line)) warns.push(`line ${i + 1}: ${label}: ${t.slice(0, 110)}`)
  })
  const dir = dirname(file)
  const name = basename(file, '.ts')
  const index = join(dir, 'index.ts')
  const structural = []
  if (existsSync(index) && !readFileSync(index, 'utf8').includes(`./${name}'`))
    structural.push(`not imported in ${index.replace(/\\/g, '/')} (production would never run it)`)
  if (!existsSync(join(dir, `${name}.json`)))
    warns.push('no .json snapshot next to it (the next migrate:create will not know its changes)')
  return {
    file,
    fails: allowed ? [] : fails,
    allowed: allowed && fails.length > 0,
    warns,
    structural,
  }
}

const args = process.argv.slice(2)
const files = args.length ? args : pending()
if (!files.length) {
  console.log('migration-guard: no new or changed migrations, nothing to scan.')
  process.exit(0)
}
let bad = false
for (const f of files) {
  const r = scan(f)
  console.log(`\n${f}`)
  for (const s of r.structural) {
    console.log(`  FAIL  ${s}`)
    bad = true
  }
  for (const s of r.fails) {
    console.log(`  FAIL  ${s}`)
    bad = true
  }
  if (r.allowed)
    console.log(
      '  note  destructive statements present but ALLOW-DESTRUCTIVE is set; make sure you meant it',
    )
  for (const s of r.warns) console.log(`  warn  ${s}`)
  if (!r.fails.length && !r.structural.length) console.log('  ok')
}
if (bad) {
  console.log(
    '\nmigration-guard: BLOCKED. Fix the collection files (a field missing from the code makes Payload drop its column), then run migrate:create again.',
  )
  process.exit(1)
}
