import fs from 'node:fs'
import path from 'node:path'

const filePath = path.resolve('src/collections/Matches.ts')
const original = fs.readFileSync(filePath, 'utf8')

const targetEntry = "'/components/admin/QuickFixtureImporter#QuickFixtureImporter'"
if (original.includes(targetEntry)) {
  console.log('Matches.ts already has QuickFixtureImporter in admin.components.beforeList.')
  process.exit(0)
}

const matchesBlockStart = original.indexOf('export const Matches: CollectionConfig = {')
if (matchesBlockStart === -1) {
  throw new Error(
    'Could not find "export const Matches: CollectionConfig = {" in src/collections/Matches.ts',
  )
}

const adminStart = original.indexOf('admin: {', matchesBlockStart)
if (adminStart === -1) {
  throw new Error('Could not find "admin: {" inside Matches collection config')
}

const groupLineMatch = /group:\s*['"]Scores['"],?/.exec(
  original.slice(adminStart, adminStart + 500),
)
if (!groupLineMatch) {
  throw new Error('Could not find "group: \'Scores\'" inside Matches admin config')
}

const insertPos = adminStart + groupLineMatch.index + groupLineMatch[0].length
const addition = `\n    components: {\n      beforeList: [${targetEntry}],\n    },`

const patched = original.slice(0, insertPos) + addition + original.slice(insertPos)

// Backup before writing
fs.copyFileSync(filePath, `${filePath}.bak`)
fs.writeFileSync(filePath, patched, 'utf8')

console.log(`Patched ${filePath} (backup saved to src/collections/Matches.ts.bak).`)
