import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const OUT = path.join(ROOT, 'context-dump.txt')

const files = [
  'src/lib/fixedLists.ts',
  'src/lib/matchLists.ts',
  'src/lib/lineupFormats.ts',
  'src/lib/season.ts',
  'src/lib/abbrev.ts',
  'src/lib/hireOwner.ts',
  'src/collections/Competitions.ts',
  'src/payload.config.ts',
  'src/app/(frontend)/sports/layout.tsx',
  'PROJECT_NOTES.md',
]

const lines = []
const write = (s = '') => { lines.push(s); console.log(s) }

write('═══════════════════════════════════════════════════════')
write(' CONTEXT DUMP')
write('═══════════════════════════════════════════════════════')
write(`Root: ${ROOT}`)
write(`Files requested: ${files.length}`)
write('')

let found = 0, missing = 0

for (const rel of files) {
  const full = path.join(ROOT, rel)
  write('═══════════════════════════════════════════════════════')
  write(`FILE: ${rel}`)
  write('═══════════════════════════════════════════════════════')
  try {
    if (!fs.existsSync(full)) {
      write('(NOT FOUND)')
      write('')
      missing++
      continue
    }
    const stat = fs.statSync(full)
    if (!stat.isFile()) {
      write('(NOT A FILE)')
      write('')
      missing++
      continue
    }
    const txt = fs.readFileSync(full, 'utf8')
    write(`size: ${stat.size} bytes, ${txt.split('\n').length} lines`)
    write('')
    write(txt)
    write('')
    found++
  } catch (e) {
    write(`ERROR: ${String(e)}`)
    write('')
    missing++
  }
}

write('═══════════════════════════════════════════════════════')
write(` SUMMARY: ${found} found, ${missing} missing`)
write('═══════════════════════════════════════════════════════')

fs.writeFileSync(OUT, lines.join('\n'), 'utf8')
console.log(`\nSaved to: ${OUT}`)
console.log(`Open with: notepad context-dump.txt   or: code context-dump.txt`)
