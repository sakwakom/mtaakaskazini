/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { LedgerBuilder, nextMonotonicAuditSeq } from './ledger'
import {
  buildIdempotencyKey,
  invalidateTeamsImporterCache,
  sha256Hex,
  withRetry,
} from './resilience'
import type { DuplicateConflictPayload, ResolvedRow } from './types'

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const ALIAS_LEARNING_STATUSES = new Set([
  'shirt-mismatch',
  'confirm-identity',
  'historical-match',
])

function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as any
  const code = String(e.code ?? e.cause?.code ?? '')
  if (code === '23505') return true
  const msg = String(e.message ?? e.cause?.message ?? '').toLowerCase()
  return msg.includes('duplicate key') || msg.includes('unique constraint') || msg.includes('idempotencykey')
}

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
      revision?: number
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

  if (typeof payload.db?.beginTransaction !== 'function') {
    throw new Error('Database driver does not support transactions; refusing non-atomic lineup import.')
  }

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

  const txId = await payload.db.beginTransaction()
  if (!txId) {
    throw new Error('Failed to start database transaction; refusing non-atomic lineup import.')
  }

  const txReq: any = {
    payload,
    user,
    transactionID: txId,
    context: { skipLineupCopy: true },
  }

  const touchedTeamIds = new Set<string | number>([teamId])
  const ledgerBuilder = new LedgerBuilder(rows.length)

  try {
    // 1. Idempotency check inside transaction snapshot
    const priorAuditRes = await payload.find({
      collection: 'import-audits' as any,
      where: { idempotencyKey: { equals: idempotencyKey } },
      limit: 1,
      depth: 0,
      req: txReq,
      overrideAccess: true,
    })

    if (priorAuditRes.docs[0]) {
      const prior: any = priorAuditRes.docs[0]
      if (payload.db.commitTransaction) {
        await payload.db.commitTransaction(txId)
      }
      return {
        status: 'committed',
        idempotentReplay: true,
        auditId: prior.id,
        sequenceNumber: prior.sequenceNumber,
        lineupId: idOf(prior.lineup),
        ledger: prior.ledger,
      }
    }

    // 2. Existing lineup & optimistic concurrency check inside transaction snapshot
    const existingRes = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: matchId } }, { side: { equals: side } }] },
      limit: 1,
      depth: 0,
      req: txReq,
      overrideAccess: true,
    })
    const existingLineup: any = existingRes.docs[0] ?? null

    if (existingLineup) {
      const currentRev = Number(existingLineup.revision ?? 1)
      if (expectedRevision != null && currentRev !== Number(expectedRevision)) {
        if (payload.db.rollbackTransaction) {
          await payload.db.rollbackTransaction(txId).catch(() => null)
        }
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
        if (payload.db.rollbackTransaction) {
          await payload.db.rollbackTransaction(txId).catch(() => null)
        }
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

    // 3. Resolve / create squad players & learn aliases inside transaction
    const resolvedPlayerIds = new Map<number, string | number>()

    for (const row of rows) {
      for (const cand of row.candidates ?? []) {
        if (cand?.teamId != null) touchedTeamIds.add(cand.teamId)
      }

      if (row.selectedPlayerId) {
        resolvedPlayerIds.set(row.rowIndex, row.selectedPlayerId)

        let updatedAlias = false
        if (recordAliases && ALIAS_LEARNING_STATUSES.has(row.status)) {
          const existingPlayer: any = await payload.findByID({
            collection: 'squad-players',
            id: row.selectedPlayerId,
            depth: 0,
            req: txReq,
            overrideAccess: true,
          })
          if (existingPlayer?.team != null) touchedTeamIds.add(idOf(existingPlayer.team))
          const aliases: any[] = Array.isArray(existingPlayer?.aliases)
            ? existingPlayer.aliases
            : []
          const alreadyHas = aliases.some(
            (a) => String(a?.alias ?? a).toLowerCase() === row.rawName.toLowerCase(),
          )
          if (
            existingPlayer &&
            !alreadyHas &&
            String(existingPlayer.name ?? '').toLowerCase() !== row.rawName.toLowerCase()
          ) {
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
      const explicitGk = starters.find((s) => s.positionHint === 'GK')
      const gkStarter = explicitGk ?? starters[0]
      goalkeeperId = resolvedPlayerIds.get(gkStarter.rowIndex)
      gkShirtNumber = gkStarter.shirtNumber
      gkRole = gkStarter.role
      outfieldStarters = starters.filter((s) => s.rowIndex !== gkStarter.rowIndex)
    }

    const mapRow = (r: ResolvedRow) => ({
      player: resolvedPlayerIds.get(r.rowIndex),
      shirtNumber: r.shirtNumber ?? null,
      role: r.role,
      importedRawName: r.rawName,
    })

    const nextRev = existingLineup ? Number(existingLineup.revision ?? 1) + 1 : 1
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
      revision: nextRev,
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
      if (
        savedLineup?.revision != null &&
        Number(savedLineup.revision) !== nextRev
      ) {
        throw new Error(
          `Revision mismatch after update: expected ${nextRev}, got ${savedLineup.revision}.`,
        )
      }
    } else {
      savedLineup = await payload.create({
        collection: 'lineups',
        data: lineupPayload,
        req: txReq,
        overrideAccess: false,
      })
    }

    const balancedLedger = ledgerBuilder.build()
    const sequenceNumber = await nextMonotonicAuditSeq(payload, txReq)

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

    if (payload.db.commitTransaction) {
      await payload.db.commitTransaction(txId)
    }

    invalidateTeamsImporterCache(touchedTeamIds)

    return {
      status: 'committed',
      idempotentReplay: false,
      auditId: auditDoc.id,
      sequenceNumber,
      lineupId: savedLineup.id,
      revision: Number(savedLineup?.revision ?? nextRev),
      ledger: balancedLedger,
    }
  } catch (err) {
    if (payload.db.rollbackTransaction) {
      await payload.db.rollbackTransaction(txId).catch(() => null)
    }

    if (isUniqueViolation(err)) {
      const replayRes = await withRetry(
        () =>
          payload.find({
            collection: 'import-audits' as any,
            where: { idempotencyKey: { equals: idempotencyKey } },
            limit: 1,
            depth: 0,
            overrideAccess: true,
          }),
        { label: 'Replay duplicate audit after unique violation' },
      )
      const prior: any = replayRes.docs[0]
      if (prior) {
        invalidateTeamsImporterCache(touchedTeamIds)
        return {
          status: 'committed',
          idempotentReplay: true,
          auditId: prior.id,
          sequenceNumber: prior.sequenceNumber,
          lineupId: idOf(prior.lineup),
          ledger: prior.ledger,
        }
      }
    }

    throw err
  }
}
