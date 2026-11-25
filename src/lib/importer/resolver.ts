/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { matchesInitialAndSurname, normalizePlayerName, reversedNameVariants } from './normalizer'
import { importerCache, withRetry } from './resilience'
import type { ParsedSheetRow, PlayerCandidate, ResolvedRow } from './types'

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const asList = (v: any): any[] =>
  Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []

type HistoryStats = {
  appearances: number
  shirtNumbers: Set<number>
}

type HistoryIndex = Record<string, HistoryStats>

export async function resolveTeamSheet(params: {
  payload: Payload
  teamId: string | number
  teamGender: 'male' | 'female' | null
  rows: ParsedSheetRow[]
}): Promise<ResolvedRow[]> {
  const { payload, teamId, teamGender, rows } = params
  const teamKey = String(teamId)

  // 1. Batched Team Squad Query (cached 60s)
  let teamSquad = importerCache.get(`squad:${teamKey}`) as any[] | undefined
  if (!teamSquad) {
    const res = await withRetry(
      () =>
        payload.find({
          collection: 'squad-players',
          where: { team: { equals: teamId } },
          limit: 500,
          depth: 1,
          overrideAccess: true,
        }),
      { label: 'Fetch team squad' },
    )
    teamSquad = res.docs as any[]
    importerCache.set(`squad:${teamKey}`, teamSquad, 60_000)
  }

  // 2. Batched Team Historical Appearances Query (cached 60s)
  let historyIndex = importerCache.get(`history:${teamKey}`) as HistoryIndex | undefined
  if (!historyIndex) {
    historyIndex = await buildTeamHistoryIndex(payload, teamId)
    importerCache.set(`history:${teamKey}`, historyIndex, 60_000)
  }

  // Collect historical player docs not currently in teamSquad
  const squadById = new Map<string, any>(teamSquad.map((p) => [String(p.id), p]))
  const missingHistoryIds = Object.keys(historyIndex).filter((id) => !squadById.has(id))
  if (missingHistoryIds.length > 0) {
    const histDocs = await withRetry(
      () =>
        payload.find({
          collection: 'squad-players',
          where: { id: { in: missingHistoryIds } },
          limit: missingHistoryIds.length,
          depth: 1,
          overrideAccess: true,
        }),
      { label: 'Fetch historical squad players' },
    )
    for (const doc of histDocs.docs as any[]) {
      squadById.set(String(doc.id), doc)
    }
  }

  const allTeamPool = [...squadById.values()]
  const resolved: ResolvedRow[] = []
  const unresolvedForGlobal: ParsedSheetRow[] = []

  // First pass: resolve against Team Squad + Team Historical Appearances
  for (const row of rows) {
    const result = resolveAgainstTeamPool(row, allTeamPool, teamSquad, historyIndex, teamId)
    resolved.push(result)
    if (result.status === 'new-player') {
      unresolvedForGlobal.push(row)
    }
  }

  // 3. Targeted Global Search for unmatched players (transfer detection)
  if (unresolvedForGlobal.length > 0) {
    const tokens = Array.from(
      new Set(
        unresolvedForGlobal
          .flatMap((r) => r.normalizedName.split(' '))
          .filter((t) => t.length >= 3),
      ),
    ).slice(0, 25)

    if (tokens.length > 0) {
      const orClauses = tokens.map((t) => ({ name: { like: t } }))
      const andClauses: any[] = [{ team: { not_equals: teamId } }, { or: orClauses }]
      if (teamGender) {
        andClauses.push({ or: [{ gender: { equals: teamGender } }, { gender: { exists: false } }] })
      }

      const globalRes = await withRetry(
        () =>
          payload.find({
            collection: 'squad-players',
            where: { and: andClauses } as any,
            limit: 150,
            depth: 1,
            overrideAccess: true,
          }),
        { label: 'Global player transfer search' },
      )

      const globalDocs = globalRes.docs as any[]
      for (const r of resolved) {
        if (r.status !== 'new-player') continue
        const transferHits = findGlobalMatches(r, globalDocs)
        if (transferHits.length > 0) {
          r.status = 'transfer-candidate'
          r.candidates = transferHits
          r.warnings.push(
            `Found ${transferHits.length} matching player(s) at other clubs—confirm if this is a transfer to reuse their permanent ID.`,
          )
        }
      }
    }
  }

  return resolved
}

async function buildTeamHistoryIndex(
  payload: Payload,
  teamId: string | number,
): Promise<HistoryIndex> {
  const matchesRes = await withRetry(
    () =>
      payload.find({
        collection: 'matches',
        where: { or: [{ homeTeam: { equals: teamId } }, { awayTeam: { equals: teamId } }] },
        sort: '-kickoff',
        limit: 30,
        depth: 0,
        overrideAccess: true,
      }),
    { label: 'Fetch team match history' },
  )

  const index: HistoryIndex = {}
  if (!matchesRes.docs.length) return index

  const sideByMatch = new Map<string, 'home' | 'away'>()
  for (const m of matchesRes.docs as any[]) {
    sideByMatch.set(String(m.id), String(idOf(m.homeTeam)) === String(teamId) ? 'home' : 'away')
  }

  const lineupsRes = await withRetry(
    () =>
      payload.find({
        collection: 'lineups',
        where: { match: { in: matchesRes.docs.map((m: any) => m.id) } },
        limit: 60,
        depth: 0,
        overrideAccess: true,
      }),
    { label: 'Fetch team historical lineups' },
  )

  for (const lu of lineupsRes.docs as any[]) {
    const expectedSide = sideByMatch.get(String(idOf(lu.match)))
    if (!expectedSide || lu.side !== expectedSide) continue

    const recordApp = (pid: unknown, shirt?: unknown) => {
      if (!pid) return
      const key = String(pid)
      if (!index[key]) {
        index[key] = { appearances: 0, shirtNumbers: new Set<number>() }
      }
      index[key].appearances += 1
      if (typeof shirt === 'number' && Number.isInteger(shirt)) {
        index[key].shirtNumbers.add(shirt)
      }
    }

    recordApp(idOf(lu.goalkeeper), lu.goalkeeperShirtNumber)
    for (const group of ['starting', 'startingMore', 'substitutes']) {
      for (const row of asList(lu[group])) {
        recordApp(idOf(row?.player), row?.shirtNumber)
      }
    }
  }

  return index
}

function toCandidate(
  doc: any,
  historyIndex: HistoryIndex,
  reason: PlayerCandidate['matchReason'],
  confidence: number,
): PlayerCandidate {
  const hist = historyIndex[String(doc.id)]
  const teamObj = typeof doc.team === 'object' && doc.team ? doc.team : null
  return {
    playerId: doc.id,
    name: String(doc.name ?? ''),
    displayLabel: String(doc.displayLabel ?? doc.name ?? ''),
    teamId: idOf(doc.team),
    teamName: String(teamObj?.name ?? 'Current Team'),
    shirtNumber: typeof doc.shirtNumber === 'number' ? doc.shirtNumber : null,
    position: doc.position ?? null,
    gender: doc.gender ?? null,
    historicalAppearances: hist?.appearances ?? 0,
    historicalShirtNumbers: hist ? [...hist.shirtNumbers] : [],
    matchReason: reason,
    confidence,
  }
}

function getAliases(doc: any): string[] {
  const list = Array.isArray(doc.aliases) ? doc.aliases : []
  return list
    .map((a: any) => (typeof a === 'string' ? a : a?.alias))
    .filter(Boolean)
    .map((s: string) => normalizePlayerName(s))
}

function resolveAgainstTeamPool(
  row: ParsedSheetRow,
  allTeamPool: any[],
  activeSquad: any[],
  historyIndex: HistoryIndex,
  teamId: string | number,
): ResolvedRow {
  const activeIds = new Set(activeSquad.map((p) => String(p.id)))
  const variants = reversedNameVariants(row.normalizedName)

  const exactMatches: any[] = []
  const aliasMatches: any[] = []
  const initialMatches: any[] = []

  for (const p of allTeamPool) {
    const pNorm = normalizePlayerName(p.name)
    const aliases = getAliases(p)
    if (variants.includes(pNorm)) exactMatches.push(p)
    else if (aliases.some((a) => variants.includes(a))) aliasMatches.push(p)
    else if (matchesInitialAndSurname(row.normalizedName, pNorm)) initialMatches.push(p)
  }

  const nameHits = exactMatches.length ? exactMatches : aliasMatches
  const isAlias = !exactMatches.length && aliasMatches.length > 0

  // Case 1: Single exact or alias name match
  if (nameHits.length === 1) {
    const hit = nameHits[0]
    const isActive = activeIds.has(String(hit.id))
    const squadShirt = typeof hit.shirtNumber === 'number' ? hit.shirtNumber : null
    const hist = historyIndex[String(hit.id)]

    if (!isActive) {
      const cand = toCandidate(hit, historyIndex, 'historical-appearance', 0.92)
      return {
        ...row,
        status: 'historical-match',
        selectedPlayerId: hit.id,
        approvedCreate: false,
        candidates: [cand],
        warnings: [
          `Matched via historical lineups (${hist?.appearances ?? 1} prior appearances) — not in active squad list.`,
        ],
        errors: [],
      }
    }

    if (row.shirtNumber != null && squadShirt != null && row.shirtNumber !== squadShirt) {
      const cand = toCandidate(
        hit,
        historyIndex,
        isAlias ? 'alias-shirt-mismatch' : 'exact-shirt-mismatch',
        0.9,
      )
      return {
        ...row,
        status: 'shirt-mismatch',
        selectedPlayerId: hit.id,
        approvedCreate: false,
        candidates: [cand],
        warnings: [
          `Shirt number discrepancy: squad lists #${squadShirt}, team sheet lists #${row.shirtNumber}. Reusing existing player ID.`,
        ],
        errors: [],
      }
    }

    const cand = toCandidate(
      hit,
      historyIndex,
      isAlias ? 'alias-with-shirt' : 'exact-with-shirt',
      1.0,
    )
    return {
      ...row,
      status: 'matched',
      selectedPlayerId: hit.id,
      approvedCreate: false,
      candidates: [cand],
      warnings: [],
      errors: [],
    }
  }

  // Case 2: Multiple identical names on the same team -> force manual resolution
  if (nameHits.length > 1) {
    return {
      ...row,
      status: 'ambiguous',
      selectedPlayerId: null,
      approvedCreate: false,
      candidates: nameHits.map((p) => toCandidate(p, historyIndex, 'fuzzy-candidate', 0.7)),
      warnings: [],
      errors: [
        `Multiple players named "${row.rawName}" exist in this squad. Select the exact person.`,
      ],
    }
  }

  // Case 3: Initial + surname match (e.g. "M. Otieno")
  if (initialMatches.length > 0) {
    return {
      ...row,
      status: 'ambiguous',
      selectedPlayerId: null,
      approvedCreate: false,
      candidates: initialMatches.map((p) => toCandidate(p, historyIndex, 'fuzzy-candidate', 0.75)),
      warnings: ['Initial match requires administrator confirmation.'],
      errors:
        initialMatches.length > 1
          ? [`Multiple candidates match "${row.rawName}". Choose the intended player.`]
          : [],
    }
  }

  // Case 4: Shirt number matches an active squad player, but name differs -> never auto-create
  if (row.shirtNumber != null) {
    const shirtHit = activeSquad.find(
      (p) => String(idOf(p.team)) === String(teamId) && Number(p.shirtNumber) === row.shirtNumber,
    )
    if (shirtHit) {
      const cand = toCandidate(shirtHit, historyIndex, 'shirt-only-confirm', 0.65)
      return {
        ...row,
        status: 'confirm-identity',
        selectedPlayerId: null,
        approvedCreate: false,
        candidates: [cand],
        warnings: [
          `Shirt #${row.shirtNumber} belongs to "${shirtHit.name}" in squad, but sheet says "${row.rawName}". Confirm if same person or approve new player.`,
        ],
        errors: ['Unconfirmed identity on matching shirt number.'],
      }
    }
  }

  // Case 5: Unmatched in team squad/history -> hold for global transfer check
  return {
    ...row,
    status: 'new-player',
    selectedPlayerId: null,
    approvedCreate: false,
    candidates: [],
    warnings: [],
    errors: [],
  }
}

function findGlobalMatches(row: ParsedSheetRow, globalDocs: any[]): PlayerCandidate[] {
  const variants = reversedNameVariants(row.normalizedName)
  const emptyHist: HistoryIndex = {}
  return globalDocs
    .filter((doc) => {
      const pNorm = normalizePlayerName(doc.name)
      const aliases = getAliases(doc)
      return variants.includes(pNorm) || aliases.some((a) => variants.some((v) => v === a))
    })
    .slice(0, 5)
    .map((doc) => toCandidate(doc, emptyHist, 'global-transfer', 0.8))
}
