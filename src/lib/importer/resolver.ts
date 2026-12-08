/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import {
  matchesInitialAndSurname,
  matchesSingleTokenName,
  normalizePlayerName,
  reversedNameVariants,
} from './normalizer'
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

function levenshtein(a: string, b: string): number {
  let s = a
  let t = b
  if (s.length > t.length) {
    const tmp = s
    s = t
    t = tmp
  }
  const m = s.length
  const n = t.length
  if (m === 0) return n
  if (n === 0) return m
  let prev = Array.from({ length: m + 1 }, (_, i) => i)
  let curr = new Array<number>(m + 1).fill(0)
  for (let j = 1; j <= n; j++) {
    curr[0] = j
    const tj = t.charCodeAt(j - 1)
    for (let i = 1; i <= m; i++) {
      const cost = s.charCodeAt(i - 1) === tj ? 0 : 1
      curr[i] = Math.min(curr[i - 1] + 1, prev[i] + 1, prev[i - 1] + cost)
    }
    const swap = prev
    prev = curr
    curr = swap
  }
  return prev[m]
}

function matchesFuzzyWords(queryNorm: string, candidateNorm: string): boolean {
  const qWords = queryNorm.split(' ').filter((w) => w.length >= 3)
  const cWords = candidateNorm.split(' ').filter((w) => w.length >= 3)
  if (!qWords.length || !cWords.length) return false
  let hits = 0
  for (const qw of qWords) {
    if (cWords.some((cw) => cw === qw || levenshtein(cw, qw) <= 2)) {
      hits += 1
    }
  }
  return hits >= Math.min(qWords.length, 2)
}

export async function resolveTeamSheet(params: {
  payload: Payload
  teamId: string | number
  teamGender: 'male' | 'female' | null
  rows: ParsedSheetRow[]
}): Promise<ResolvedRow[]> {
  const { payload, teamId, teamGender, rows } = params
  const teamKey = String(teamId)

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

  let historyIndex = importerCache.get(`history:${teamKey}`) as HistoryIndex | undefined
  if (!historyIndex) {
    historyIndex = await buildTeamHistoryIndex(payload, teamId)
    importerCache.set(`history:${teamKey}`, historyIndex, 60_000)
  }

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
  const usedPlayerIds = new Set<string>()
  const usedShirts = new Set<number>()

  for (const row of rows) {
    const result = resolveAgainstTeamPool(row, allTeamPool, teamSquad, historyIndex, teamId)

    // Guard against duplicate player or duplicate shirt reuse on the same sheet
    if (result.selectedPlayerId && usedPlayerIds.has(String(result.selectedPlayerId))) {
      result.status = 'ambiguous'
      result.warnings.push(
        `Player is already selected earlier in this sheet â€” confirm if duplicate entry or choose another player.`,
      )
      result.selectedPlayerId = null
    } else if (result.selectedPlayerId) {
      usedPlayerIds.add(String(result.selectedPlayerId))
    }

    if (row.shirtNumber != null) {
      if (usedShirts.has(row.shirtNumber)) {
        result.warnings.push(
          `Shirt #${row.shirtNumber} appears more than once on this sheet.`,
        )
      } else {
        usedShirts.add(row.shirtNumber)
      }
    }

    resolved.push(result)
    if (result.status === 'new-player') {
      unresolvedForGlobal.push(row)
    }
  }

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
            `Found ${transferHits.length} matching player(s) at other clubs â€” confirm if this is a transfer to reuse their permanent ID.`,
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
  const shirt = typeof doc.shirtNumber === 'number' ? doc.shirtNumber : null
  const rawName = String(doc.name ?? '')
  const formattedLabel =
    shirt != null ? `#${shirt} ${rawName}`.trim() : String(doc.displayLabel ?? rawName)

  return {
    playerId: doc.id,
    name: rawName,
    displayLabel: formattedLabel,
    teamId: idOf(doc.team),
    teamName: String(teamObj?.name ?? 'Current Team'),
    shirtNumber: shirt,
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

  // Step 1: Shirt number first in active team squad when a shirt number is present
  if (row.shirtNumber != null) {
    const shirtMatches = activeSquad.filter(
      (p) => String(idOf(p.team)) === String(teamId) && Number(p.shirtNumber) === row.shirtNumber,
    )
    if (shirtMatches.length === 1) {
      const hit = shirtMatches[0]
      const pNorm = normalizePlayerName(hit.name)
      const aliases = getAliases(hit)
      const nameCompatible =
        variants.includes(pNorm) ||
        aliases.some((a) => variants.includes(a)) ||
        matchesSingleTokenName(row.normalizedName, pNorm) ||
        matchesInitialAndSurname(row.normalizedName, pNorm) ||
        matchesFuzzyWords(row.normalizedName, pNorm)

      if (nameCompatible) {
        const cand = toCandidate(hit, historyIndex, 'exact-with-shirt', 1.0)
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
    }
  }

  // Step 2: Name matching across team pool (exact -> alias -> single-token -> initial -> fuzzy Levenshtein)
  const exactMatches: any[] = []
  const aliasMatches: any[] = []
  const singleTokenMatches: any[] = []
  const initialMatches: any[] = []
  const fuzzyMatches: any[] = []

  for (const p of allTeamPool) {
    const pNorm = normalizePlayerName(p.name)
    const aliases = getAliases(p)
    if (variants.includes(pNorm)) exactMatches.push(p)
    else if (aliases.some((a) => variants.includes(a))) aliasMatches.push(p)
    else if (matchesSingleTokenName(row.normalizedName, pNorm)) singleTokenMatches.push(p)
    else if (matchesInitialAndSurname(row.normalizedName, pNorm)) initialMatches.push(p)
    else if (matchesFuzzyWords(row.normalizedName, pNorm)) fuzzyMatches.push(p)
  }

  const shirtConfirmedSingle =
    singleTokenMatches.length > 1 && row.shirtNumber != null
      ? singleTokenMatches.filter((p) => Number(p.shirtNumber) === row.shirtNumber)
      : singleTokenMatches

  const nameHits = exactMatches.length
    ? exactMatches
    : aliasMatches.length
      ? aliasMatches
      : shirtConfirmedSingle.length === 1
        ? shirtConfirmedSingle
        : []
  const isAlias =
    !exactMatches.length && (aliasMatches.length > 0 || shirtConfirmedSingle.length === 1)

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
          `Matched via historical lineups (${hist?.appearances ?? 1} prior appearances) â€” not in active squad list.`,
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
          `Shirt number discrepancy: squad lists #${squadShirt} ${hit.name}, sheet lists #${row.shirtNumber} ${row.rawName}. Confirm if same person or approve new player.`,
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

  const partialHits =
    initialMatches.length > 0
      ? initialMatches
      : singleTokenMatches.length > 0
        ? singleTokenMatches
        : fuzzyMatches

  if (partialHits.length > 0) {
    return {
      ...row,
      status: 'ambiguous',
      selectedPlayerId: null,
      approvedCreate: false,
      candidates: partialHits.map((p) => toCandidate(p, historyIndex, 'fuzzy-candidate', 0.75)),
      warnings: ['Initial/spelling match requires administrator confirmation.'],
      errors:
        partialHits.length > 1
          ? [`Multiple candidates match "${row.rawName}". Choose the intended player.`]
          : [],
    }
  }

  // Fallback shirt-only confirmation when name does not match any squad player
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
          `Shirt #${row.shirtNumber} in squad is #${shirtHit.shirtNumber ?? row.shirtNumber} ${shirtHit.name}, sheet lists #${row.shirtNumber} ${row.rawName}. Confirm if same person or approve new player.`,
        ],
        errors: ['Unconfirmed identity on matching shirt number.'],
      }
    }
  }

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
