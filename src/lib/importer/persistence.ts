/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { LedgerBuilder, nextMonotonicAuditSeq } from './ledger'
import {
  buildIdempotencyKey,
  invalidateTeamImporterCache,
  sha256Hex,
  withRetry,
} from './resilience'
import type { DuplicateConflictPayload, ResolvedRow } from './types'

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)

export async function applyLineupImport(params: {
  payload: Payload
  user: any
  matchId: string | number
  side: 'home' | 'away'
  teamId: string | number
  teamGender: 'male' | 'female' | null
  formatValue: string
  rawInput: string
  rows: ResolvedRow[]
  markComplete: boolean
  confirmReplaceExisting?: boolean
  expectedRevision?: number | null
  recordAliases?: boolean
}): Promise<
  | { status: 'conflict'; conflict: DuplicateConflictPayload }
  | {
      status: 'committed'
      idempotentReplay: boolean
      auditId: string | number
      sequenceNumber: number
      lineupId: string | number
      ledger: ReturnType<LedgerBuilder['build']>
    }
> {
  const {
    payload,
    user,
    matchId,
    side,
    teamId,
    teamGender,
    formatValue,
    rawInput,
    rows,
    markComplete,
    confirmReplaceExisting,
    expectedRevision,
    recordAliases = true,
  } = params

  const payloadHash = sha256Hex({
    matchId: String(matchId),
    side,
    teamId: String(teamId),
    formatValue,
    markComplete,
    rows: rows.map((r) => ({
      section: r.section,
      rawName: r.rawName,
      shirtNumber: r.shirtNumber,
      role: r.role,
      selectedPlayerId: r.selectedPlayerId ? String(r.selectedPlayerId) : null,
      approvedCreate: r.approvedCreate,
    })),
  })
  const idempotencyKey = buildIdempotencyKey({ matchId, side, payloadHash })

  // 1. Idempotency check: return prior commit if identical payload was already committed
  const priorAuditRes = await withRetry(
    () =>
      payload.find({
        collection: 'import-audits' as any,
        where: { idempotencyKey: { equals: idempotencyKey } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      }),
    { label: 'Check idempotency key' },
  )

  if (priorAuditRes.docs[0]) {
    const prior: any = priorAuditRes.docs[0]
    return {
      status: 'committed',
      idempotentReplay: true,
      auditId: prior.id,
      sequenceNumber: prior.sequenceNumber,
      lineupId: idOf(prior.lineup),
      ledger: prior.ledger,
    }
  }

  // 2. Check existing lineup & optimistic concurrency revision
  const existingRes = await withRetry(
    () =>
      payload.find({
        collection: 'lineups',
        where: { and: [{ match: { equals: matchId } }, { side: { equals: side } }] },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      }),
    { label: 'Check existing lineup' },
  )
  const existingLineup: any = existingRes.docs[0] ?? null

  if (existingLineup) {
    const currentRev = Number(existingLineup.revision ?? 1)
    if (expectedRevision != null && currentRev !== Number(expectedRevision)) {
      return {
        status: 'conflict',
        conflict: {
          code: 'CONCURRENT_MODIFICATION',
          message: `This lineup was updated by another administrator (revision ${currentRev} vs your preview revision ${expectedRevision}). Refresh preview before saving.`,
          incoming: { expectedRevision, currentRevision: currentRev },
          candidates: [
            {
              id: existingLineup.id,
              title: String(existingLineup.label ?? `${side} lineup`),
              subtitle: `Revision ${currentRev} • Updated at ${existingLineup.updatedAt}`,
              metadata: { complete: Boolean(existingLineup.complete), revision: currentRev },
              usageCount: 1,
              lastUsedAt: existingLineup.updatedAt,
            },
          ],
          allowKeepBoth: false,
        },
      }
    }

    if (!confirmReplaceExisting) {
      return {
        status: 'conflict',
        conflict: {
          code: 'EXISTING_LINEUP_CONFIRM',
          message: `A ${side} lineup already exists for this match. Confirm whether to replace it (previous version will be preserved in the audit log).`,
          incoming: { matchId, side },
          candidates: [
            {
              id: existingLineup.id,
              title: String(existingLineup.label ?? `${side} lineup`),
              subtitle: `Complete: ${existingLineup.complete ? 'Yes' : 'Draft'} • Updated: ${existingLineup.updatedAt}`,
              metadata: { complete: Boolean(existingLineup.complete), revision: currentRev },
              usageCount: 1,
              lastUsedAt: existingLineup.updatedAt,
            },
          ],
          allowKeepBoth: false,
        },
      }
    }
  }

  // 3. Begin Atomic PostgreSQL Transaction
  const txId = await payload.db.beginTransaction?.()
  const txReq: any = {
    payload,
    user,
    ...(txId ? { transactionID: txId } : {}),
    context: { skipLineupCopy: true },
  }

  const ledgerBuilder = new LedgerBuilder(rows.length)

  try {
    const resolvedPlayerIds = new Map<number, string | number>()

    for (const row of rows) {
      if (row.selectedPlayerId) {
        resolvedPlayerIds.set(row.rowIndex, row.selectedPlayerId)

        // Optionally append newly seen spelling as alias on existing squad player
        let updatedAlias = false
        if (recordAliases && row.status === 'shirt-mismatch') {
          const existingPlayer: any = await payload.findByID({
            collection: 'squad-players',
            id: row.selectedPlayerId,
            depth: 0,
            req: txReq,
            overrideAccess: true,
          })
          const aliases: any[] = Array.isArray(existingPlayer?.aliases)
            ? existingPlayer.aliases
            : []
          const alreadyHas = aliases.some(
            (a) => String(a?.alias ?? a).toLowerCase() === row.rawName.toLowerCase(),
          )
          if (!alreadyHas && existingPlayer.name.toLowerCase() !== row.rawName.toLowerCase()) {
            await payload.update({
              collection: 'squad-players',
              id: row.selectedPlayerId,
              data: { aliases: [...aliases, { alias: row.rawName }] } as any,
              req: txReq,
              overrideAccess: true,
            })
            updatedAlias = true
          }
        }

        ledgerBuilder.record({
          action: updatedAlias ? 'updated' : 'unchanged',
          entityType: 'squad-player',
          playerId: row.selectedPlayerId,
          matchId,
          teamId,
          field: updatedAlias ? 'aliases' : 'player',
          oldValue: row.selectedPlayerId,
          newValue: row.selectedPlayerId,
        })
      } else if (row.approvedCreate) {
        const createdPlayer: any = await payload.create({
          collection: 'squad-players',
          data: {
            name: row.rawName,
            team: teamId,
            ...(teamGender ? { gender: teamGender } : {}),
            ...(row.shirtNumber != null ? { shirtNumber: row.shirtNumber } : {}),
            ...(row.positionHint ? { position: row.positionHint } : {}),
          } as any,
          req: txReq,
          overrideAccess: false,
        })
        resolvedPlayerIds.set(row.rowIndex, createdPlayer.id)
        ledgerBuilder.record({
          action: 'created',
          entityType: 'squad-player',
          playerId: createdPlayer.id,
          matchId,
          teamId,
          field: 'squad-players',
          oldValue: null,
          newValue: {
            id: createdPlayer.id,
            name: createdPlayer.name,
            shirtNumber: row.shirtNumber,
          },
        })
      } else {
        ledgerBuilder.record({
          action: 'rejected',
          entityType: 'squad-player',
          playerId: null,
          matchId,
          teamId,
          field: 'player',
          oldValue: null,
          newValue: row.rawName,
          reason: row.errors.join('; ') || 'Unresolved identity',
        })
      }
    }

    const starters = rows.filter((r) => r.section === 'starter')
    const subs = rows.filter((r) => r.section === 'substitute')
    const isFootballGk = formatValue.startsWith('football') || formatValue === 'hockey'

    let goalkeeperId: string | number | undefined
    let gkShirtNumber: number | null = null
    let gkRole: string = 'none'
    let outfieldStarters = starters

    if (isFootballGk && starters.length > 0) {
      const first = starters[0]
      goalkeeperId = resolvedPlayerIds.get(first.rowIndex)
      gkShirtNumber = first.shirtNumber
      gkRole = first.role
      outfieldStarters = starters.slice(1)
    }

    const mapRow = (r: ResolvedRow) => ({
      player: resolvedPlayerIds.get(r.rowIndex),
      shirtNumber: r.shirtNumber ?? null,
      role: r.role,
      importedRawName: r.rawName,
    })

    const lineupPayload: any = {
      match: matchId,
      side,
      format: formatValue,
      ...(isFootballGk
        ? {
            goalkeeper: goalkeeperId,
            goalkeeperShirtNumber: gkShirtNumber,
            goalkeeperRole: gkRole,
          }
        : {}),
      starting: outfieldStarters
        .slice(0, 10)
        .map(mapRow)
        .filter((r) => r.player),
      startingMore:
        formatValue === 'rugby-15'
          ? outfieldStarters
              .slice(10, 15)
              .map(mapRow)
              .filter((r) => r.player)
          : [],
      substitutes: subs.map(mapRow).filter((r) => r.player),
      complete: markComplete,
      revision: existingLineup ? Number(existingLineup.revision ?? 1) + 1 : 1,
    }

    let savedLineup: any
    if (existingLineup) {
      savedLineup = await payload.update({
        collection: 'lineups',
        id: existingLineup.id,
        data: lineupPayload,
        req: txReq,
        overrideAccess: false,
      })
    } else {
      savedLineup = await payload.create({
        collection: 'lineups',
        data: lineupPayload,
        req: txReq,
        overrideAccess: false,
      })
    }

    const balancedLedger = ledgerBuilder.build()
    const sequenceNumber = await nextMonotonicAuditSeq(payload)

    const auditDoc: any = await payload.create({
      collection: 'import-audits' as any,
      data: {
        sequenceNumber,
        idempotencyKey,
        payloadHash,
        actor: idOf(user),
        match: matchId,
        team: teamId,
        side,
        lineup: savedLineup.id,
        rawInput,
        previousLineupSnapshot: existingLineup ?? null,
        ledger: balancedLedger,
      } as any,
      req: txReq,
      overrideAccess: true,
    })

    if (txId && payload.db.commitTransaction) {
      await payload.db.commitTransaction(txId)
    }

    // Invalidate cached squad & historical appearances after successful commit
    invalidateTeamImporterCache(teamId)

    return {
      status: 'committed',
      idempotentReplay: false,
      auditId: auditDoc.id,
      sequenceNumber,
      lineupId: savedLineup.id,
      ledger: balancedLedger,
    }
  } catch (err) {
    if (txId && payload.db.rollbackTransaction) {
      await payload.db.rollbackTransaction(txId).catch(() => null)
    }
    throw err
  }
}
