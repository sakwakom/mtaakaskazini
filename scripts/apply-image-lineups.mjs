/**
 * Consolidated batch lineup CLI importer (replaces legacy archived v4-v11 scripts).
 *
 * Principles:
 * - Dry-run by default. Pass --apply to write changes.
 * - Uses shared validateResolvedSheet + placeholder rejection before any --complete write.
 * - Uses targeted context: { skipLineupCopy: true } (never blanket skipHooks).
 * - Deduplicates (matchId, side) sheets within a batch and blocks cross-team players.
 * - Never mutates an existing squad-player's position.
 *
 * Usage:
 *   npx tsx scripts/apply-image-lineups.mjs --input=scripts/lineups/batch.json
 *   npx tsx scripts/apply-image-lineups.mjs --input=scripts/lineups/batch.json --apply --complete
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isPlaceholderPlayerName, isValidShirtNumber } from '../src/lib/importer/constants.ts'
import { normalizePlayerName } from '../src/lib/importer/normalizer.ts'
import { validateResolvedSheet } from '../src/lib/importer/validator.ts'

const idOf = (v) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)

export function parseCliArgs(argv = process.argv.slice(2)) {
  const args = { input: null, apply: false, complete: false }
  for (const a of argv) {
    if (a.startsWith('--input=')) args.input = a.slice('--input='.length).trim()
    else if (a === '--apply') args.apply = true
    else if (a === '--complete') args.complete = true
  }
  return args
}

export function normalizeBatchEntries(entries) {
  if (!Array.isArray(entries)) {
    throw new Error('Batch JSON must be an array of { matchId, side, format?, starters, subs }.')
  }
  const seenKey = new Set()
  const errors = []
  const cleaned = []

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]
    const matchId = e?.matchId
    const side = e?.side === 'away' ? 'away' : e?.side === 'home' ? 'home' : null
    if (!matchId || !side) {
      errors.push(`Entry #${i + 1}: matchId and side ("home" | "away") are required.`)
      continue
    }
    const key = `${String(matchId)}:${side}`
    if (seenKey.has(key)) {
      errors.push(`Duplicate (matchId, side) entry in batch: ${key}.`)
      continue
    }
    seenKey.add(key)

    const starters = Array.isArray(e.starters) ? e.starters : []
    const subs = Array.isArray(e.subs) ? e.subs : []
    const allRows = [
      ...starters.map((r, idx) => ({ row: r, section: 'starter', rowIndex: idx + 1 })),
      ...subs.map((r, idx) => ({
        row: r,
        section: 'substitute',
        rowIndex: starters.length + idx + 1,
      })),
    ]

    for (const item of allRows) {
      const name = typeof item.row === 'string' ? item.row : String(item.row?.name ?? '')
      if (isPlaceholderPlayerName(name)) {
        errors.push(`Entry ${key} row ${item.rowIndex}: placeholder or blank name "${name}" rejected.`)
      }
      const shirt =
        typeof item.row === 'object' && item.row?.shirtNumber != null
          ? Number(item.row.shirtNumber)
          : null
      if (shirt != null && !isValidShirtNumber(shirt)) {
        errors.push(`Entry ${key} row ${item.rowIndex}: invalid shirt number "${shirt}".`)
      }
    }

    cleaned.push({ ...e, matchId, side, starters, subs })
  }

  return { entries: cleaned, errors }
}

function toResolvedRows(entry, squad) {
  const resolveEntry = (raw, section, rowIndex) => {
    const isObj = raw && typeof raw === 'object'
    const name = isObj ? String(raw.name ?? '').trim() : String(raw ?? '').trim()
    const shirtNumber =
      isObj && raw.shirtNumber != null ? Number(raw.shirtNumber) : null
    const role = isObj && (raw.role === 'captain' || raw.role === 'vice-captain') ? raw.role : 'none'
    const positionHint = isObj && raw.positionHint === 'GK' ? 'GK' : null
    const norm = normalizePlayerName(name)

    const byName = squad.filter((p) => normalizePlayerName(p.name) === norm)
    const byShirt =
      byName.length === 0 && shirtNumber != null
        ? squad.filter((p) => Number(p.shirtNumber) === shirtNumber)
        : []
    const hit = byName.length === 1 ? byName[0] : byName.length === 0 && byShirt.length === 1 ? byShirt[0] : null

    return {
      rowIndex,
      section,
      rawLine: name,
      rawName: name,
      normalizedName: norm,
      shirtNumber: Number.isInteger(shirtNumber) ? shirtNumber : null,
      role,
      positionHint,
      status: hit ? 'matched' : 'new-player',
      selectedPlayerId: hit ? hit.id : null,
      approvedCreate: false,
      candidates: [],
      warnings: [],
      errors: [],
    }
  }

  const starters = entry.starters.map((r, i) => resolveEntry(r, 'starter', i + 1))
  const subs = entry.subs.map((r, i) => resolveEntry(r, 'substitute', starters.length + i + 1))
  return [...starters, ...subs]
}

async function runCli() {
  const args = parseCliArgs()
  if (!args.input) {
    console.error('Missing --input=<path-to-json>. Nothing executed.')
    process.exit(1)
  }

  const resolvedPath = path.resolve(args.input)
  if (!fs.existsSync(resolvedPath)) {
    console.error(`Batch file not found: ${resolvedPath}`)
    process.exit(1)
  }

  const rawBatch = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'))
  const { entries, errors } = normalizeBatchEntries(rawBatch)
  if (errors.length > 0) {
    console.error('Batch validation failed:')
    for (const err of errors) console.error(`  - ${err}`)
    process.exit(1)
  }

  const { getPayload } = await import('payload')
  const { default: config } = await import('../src/payload.config.ts')
  const payload = await getPayload({ config })

  console.log(
    `Mode: ${args.apply ? 'APPLY (WRITING)' : 'DRY-RUN (no writes)'} | Complete flag: ${args.complete}`,
  )

  for (const entry of entries) {
    const match = await payload.findByID({
      collection: 'matches',
      id: entry.matchId,
      depth: 1,
      overrideAccess: true,
    })
    if (!match) {
      console.error(`[SKIP] Match #${entry.matchId} not found.`)
      continue
    }

    const teamObj = entry.side === 'away' ? match.awayTeam : match.homeTeam
    const teamId = idOf(teamObj)
    if (!teamId) {
      console.error(`[SKIP] Match #${entry.matchId} has no ${entry.side} team.`)
      continue
    }

    const comp = match.competition && typeof match.competition === 'object' ? match.competition : null
    const sportSlug =
      comp?.sport && typeof comp.sport === 'object' ? String(comp.sport.slug ?? '') : ''

    const squadRes = await payload.find({
      collection: 'squad-players',
      where: { team: { equals: teamId } },
      limit: 500,
      depth: 0,
      overrideAccess: true,
    })

    const rows = toResolvedRows(entry, squadRes.docs)
    const validation = validateResolvedSheet({
      rows,
      comp: entry.format ? { ...comp, lineupFormat: entry.format } : comp,
      sportSlug,
    })

    console.log(
      `\n[Match #${entry.matchId} ${entry.side.toUpperCase()}] rows=${rows.length} errors=${validation.blockingErrors.length} warnings=${validation.warnings.length}`,
    )
    for (const w of validation.warnings) console.log(`  WARN: ${w}`)
    for (const e of validation.blockingErrors) console.error(`  ERR:  ${e}`)

    if (args.complete && !validation.canMarkComplete) {
      console.error(`  [BLOCKED] Refusing --complete because blocking errors exist.`)
      continue
    }

    if (!args.apply) {
      console.log(`  [DRY-RUN] Validated cleanly. Re-run with --apply to save.`)
      continue
    }

    const starters = validation.rows.filter((r) => r.section === 'starter' && r.selectedPlayerId)
    const subs = validation.rows.filter((r) => r.section === 'substitute' && r.selectedPlayerId)
    const formatValue = entry.format ?? comp?.lineupFormat ?? 'football-11'
    const isGkFormat = formatValue.startsWith('football') || formatValue === 'hockey'
    const explicitGk = starters.find((s) => s.positionHint === 'GK')
    const gkStarter = isGkFormat ? (explicitGk ?? starters[0]) : null
    const outfield = gkStarter
      ? starters.filter((s) => s.rowIndex !== gkStarter.rowIndex)
      : starters

    const mapRow = (r) => ({
      player: r.selectedPlayerId,
      shirtNumber: r.shirtNumber ?? null,
      role: r.role,
      importedRawName: r.rawName,
    })

    const existing = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: entry.matchId } }, { side: { equals: entry.side } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    const data = {
      match: entry.matchId,
      side: entry.side,
      format: formatValue,
      ...(gkStarter
        ? {
            goalkeeper: gkStarter.selectedPlayerId,
            goalkeeperShirtNumber: gkStarter.shirtNumber ?? null,
            goalkeeperRole: gkStarter.role,
          }
        : {}),
      starting: outfield.slice(0, 10).map(mapRow),
      startingMore: formatValue === 'rugby-15' ? outfield.slice(10, 15).map(mapRow) : [],
      substitutes: subs.map(mapRow),
      complete: Boolean(args.complete && validation.canMarkComplete),
    }

    if (existing.docs[0]) {
      await payload.update({
        collection: 'lineups',
        id: existing.docs[0].id,
        data,
        context: { skipLineupCopy: true },
        overrideAccess: true,
      })
      console.log(`  [UPDATED] Lineup #${existing.docs[0].id}`)
    } else {
      const created = await payload.create({
        collection: 'lineups',
        data,
        context: { skipLineupCopy: true },
        overrideAccess: true,
      })
      console.log(`  [CREATED] Lineup #${created.id}`)
    }
  }
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isDirectExecution) {
  runCli().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
