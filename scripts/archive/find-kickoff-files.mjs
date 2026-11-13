import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import fs from 'node:fs'
import path from 'node:path'

const payload = await getPayload({ config })

const ROOT = process.cwd()
const SRC = path.join(ROOT, 'src')
const OUT = path.join(ROOT, 'kickoff-dump.txt')

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (['node_modules', '.next', 'dist', '.git'].includes(entry.name)) continue
      walk(full, acc)
    } else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) {
      acc.push(full)
    }
  }
  return acc
}

const files = walk(SRC)
const hits = []
for (const f of files) {
  const rel = path.relative(ROOT, f)
  const txt = fs.readFileSync(f, 'utf8')
  const reasons = []
  if (/kickoff/i.test(txt))               reasons.push('contains "kickoff"')
  if (/collection\s*:\s*['"]matches/i.test(txt)) reasons.push('references collection "matches"')
  if (/slug\s*:\s*['"]matches['"]/.test(txt))    reasons.push('defines slug "matches"')
  if (/(validate|beforeValidate|beforeChange)\s*[:(]/.test(txt) && /kickoff/i.test(txt))
    reasons.push('has hooks touching kickoff')
  if (reasons.length) hits.push({ rel, reasons, txt })
}

// Also: find the actual Matches collection from Payload config
const matchesCollection = payload.config.collections.find(c => c.slug === 'matches')
let matchesFileHint = null
if (matchesCollection) {
  // Try to find which file imported/defined it
  for (const h of hits) {
    if (/slug\s*:\s*['"]matches['"]/.test(h.txt)) { matchesFileHint = h.rel; break }
  }
}

const lines = []
const write = (s = '') => { lines.push(s); console.log(s) }

write('═══════════════════════════════════════════════════════')
write(' KICKOFF / MATCHES FILE DUMP')
write('═══════════════════════════════════════════════════════')
write(`Project root: ${ROOT}`)
write(`Files scanned in src/: ${files.length}`)
write(`Files with relevant content: ${hits.length}`)
if (matchesFileHint) write(`Likely matches collection file: ${matchesFileHint}`)
write('')

// 1. Full dump of every hit file
for (const h of hits) {
  write('═══════════════════════════════════════════════════════')
  write(`FILE: ${h.rel}`)
  write(`WHY:  ${h.reasons.join(' | ')}`)
  write('═══════════════════════════════════════════════════════')
  write(h.txt)
  write('')
}

// 2. Runtime introspection of the resolved config — catches programmatic validation
write('═══════════════════════════════════════════════════════')
write(' RUNTIME: kickoff field on matches collection')
write('═══════════════════════════════════════════════════════')
if (!matchesCollection) {
  write('matches collection not found in payload config')
} else {
  const findField = (fields, name) => {
    for (const f of fields || []) {
      if (f.name === name) return f
      if (f.fields) { const inner = findField(f.fields, name); if (inner) return inner }
      if (f.blocks) { for (const b of f.blocks) { const inner = findField(b.fields, name); if (inner) return inner } }
    }
    return null
  }
  const kf = findField(matchesCollection.fields, 'kickoff')
  if (!kf) write('kickoff field NOT found on matches')
  else {
    write(`type: ${kf.type}`)
    write(`required: ${kf.required}`)
    write(`admin.date: ${JSON.stringify(kf.admin?.date || null)}`)
    write(`validate: ${kf.validate ? typeof kf.validate : '(none)'}`)
    if (typeof kf.validate === 'function') {
      write('--- validate source ---')
      write(kf.validate.toString())
    }
  }
  write('')
  write(' Collection hooks:')
  for (const [k, hooks] of Object.entries(matchesCollection.hooks || {})) {
    if (!Array.isArray(hooks) || hooks.length === 0) continue
    for (let i = 0; i < hooks.length; i++) {
      write(`--- hooks.${k}[${i}] ---`)
      write(hooks[i].toString())
      write('')
    }
  }
}

write('═══════════════════════════════════════════════════════')
write(` Wrote ${lines.length} lines to ${path.relative(ROOT, OUT)}`)
write('═══════════════════════════════════════════════════════')

fs.writeFileSync(OUT, lines.join('\n'), 'utf8')
console.log(`\nDump saved to: ${OUT}`)
console.log('Open it with: notepad kickoff-dump.txt   (or: code kickoff-dump.txt)')
