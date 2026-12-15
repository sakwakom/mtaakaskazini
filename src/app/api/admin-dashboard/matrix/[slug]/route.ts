/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isAdmin, isSportsStaff, isTechStaff } from '@/access/roles'
import { getMatrixEntities } from '@/lib/adminMatrix'
import { parseMatrixFilters, validateMatrixSort } from '@/lib/adminDashboardSecurity'
import { createRequestId, logRouteEvent } from '@/lib/logger'

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const requestId = createRequestId()
  try {
    const { slug } = await params
    const { searchParams } = new URL(req.url)
    const format = searchParams.get('format')
    const q = searchParams.get('q')
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1)
    const limit = Math.min(200, Math.max(1, Number(searchParams.get('limit') || 50) || 50))

    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const payload = await getPayloadClient()
    const entities = getMatrixEntities(payload)
    const entity = entities.find((e: any) => e.slug === slug)
    if (!entity) return NextResponse.json({ error: 'Entity not found' }, { status: 404 })

    if (!isAdmin(user)) {
      if (entity.department === 'sports' && !isSportsStaff(user)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      if (entity.department === 'tech' && !isTechStaff(user)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      if (entity.department === 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }

    const sort = validateMatrixSort(searchParams.get('sort'), entity)
    if (!sort) {
      return NextResponse.json({ error: 'Invalid sort field' }, { status: 400 })
    }

    const parsedFilters = parseMatrixFilters(searchParams, entity)
    if (!parsedFilters.ok) {
      return NextResponse.json(
        { error: `Unknown filter field: ${parsedFilters.invalidField}` },
        { status: 400 },
      )
    }

    const where: any = { ...parsedFilters.where }
    const filters = parsedFilters.filters
    if (q) {
      if (entity.collection === 'matches') {
        where.or = [
          { 'homeTeam.name': { like: q } },
          { 'awayTeam.name': { like: q } },
          { label: { like: q } },
        ]
      } else {
        const searchField = ['articles', 'jobs'].includes(entity.collection) ? 'title' : 'name'
        where[searchField] = { like: q }
      }
    }

    const result = await payload.find({
      collection: entity.collection as any,
      where,
      limit: format === 'csv' || format === 'pdf' ? 5000 : limit,
      page: format === 'csv' || format === 'pdf' ? 1 : page,
      depth: 1,
      overrideAccess: false,
      user,
      sort,
    })

    let finalDocs: any[] = result.docs
    let finalTotal = result.totalDocs

    if (format === 'pdf') {
      const doc = new jsPDF()

      doc.setFontSize(18)
      doc.text(`Kaskazini Intel - ${entity.name}`, 14, 22)

      doc.setFontSize(10)
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30)
      doc.text(`Total Records: ${finalTotal}`, 14, 35)

      const headers = [['ID', ...entity.defaultColumns.map((c) => c.toUpperCase())]]
      const body = finalDocs.map((rowDoc: any) => {
        return [
          rowDoc.id,
          ...entity.defaultColumns.map((col) => {
            let val = rowDoc[col]
            if (val && typeof val === 'object') {
              val = val.name || val.title || val.id || JSON.stringify(val)
            }
            return String(val || '-')
          }),
        ]
      })

      autoTable(doc, {
        head: headers,
        body,
        startY: 40,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [13, 20, 17], textColor: [131, 198, 142] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: { top: 40 },
      })

      const pdfBytes = doc.output('arraybuffer')

      return new Response(pdfBytes, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${entity.slug}-export.pdf"`,
        },
      })
    }

    // --- VIRTUAL ENTITIES LOGIC ---
    if (entity.slug === 'match-events') {
      const flatEvents: any[] = []
      result.docs.forEach((match: any) => {
        if (Array.isArray(match.events)) {
          match.events.forEach((ev: any, idx: number) => {
            if (filters.type && ev.type !== filters.type) return
            if (filters.type === 'assist' && !ev.assistRef) return

            if (filters.team) {
              const evTeamId = ev.teamRef?.id || ev.teamRef
              if (String(evTeamId) !== String(filters.team)) return
            }

            flatEvents.push({
              id: `${match.id}-${ev.id ?? idx}`,
              matchLabel: match.label || `${match.homeTeam?.name} v ${match.awayTeam?.name}`,
              team: ev.teamRef?.name || ev.team || '-',
              player: ev.playerRef?.name || ev.player || '-',
              type: ev.type || '-',
              minute: ev.minute || 0,
              _originalMatchId: match.id,
            })
          })
        }
      })

      let filteredEvents = flatEvents
      if (q) {
        const lowerQ = q.toLowerCase()
        filteredEvents = flatEvents.filter(
          (e) =>
            e.matchLabel.toLowerCase().includes(lowerQ) ||
            e.team.toLowerCase().includes(lowerQ) ||
            e.player.toLowerCase().includes(lowerQ) ||
            e.type.toLowerCase().includes(lowerQ),
        )
      }

      finalDocs = filteredEvents.sort((a, b) => a.minute - b.minute)
      finalTotal = finalDocs.length
    }

    if (entity.slug === 'player-minutes') {
      const playerMins: Record<string, { team: string; minutes: number }> = {}

      result.docs.forEach((match: any) => {
        if (match.status !== 'finished') return
        const maxMin = match.sport?.slug?.includes('rugby') ? 80 : 90

        if (Array.isArray(match.events)) {
          match.events.forEach((ev: any) => {
            const pName = ev.playerRef?.name || ev.player
            if (!pName) return

            if (ev.type === 'sub-on' || ev.type === 'substitution-on') {
              const startMin = ev.minute || 0
              const minsPlayed = maxMin - startMin
              if (!playerMins[pName]) playerMins[pName] = { team: ev.teamRef?.name || '', minutes: 0 }
              playerMins[pName].minutes += Math.max(0, minsPlayed)
            }
          })
        }

        if (Array.isArray(match.lineups)) {
          match.lineups.forEach((l: any) => {
            if (l.starter) {
              const pName = l.playerRef?.name || l.player
              if (!pName) return
              const subOffEv = match.events?.find(
                (e: any) =>
                  e.type === 'sub-off' &&
                  (e.playerRef?.id === l.playerRef?.id || e.player === l.player),
              )
              const redCardEv = match.events?.find(
                (e: any) =>
                  e.type === 'red-card' &&
                  (e.playerRef?.id === l.playerRef?.id || e.player === l.player),
              )

              let mins = maxMin
              if (subOffEv) mins = subOffEv.minute || 0
              if (redCardEv) mins = Math.min(mins, redCardEv.minute || 0)

              if (!playerMins[pName]) playerMins[pName] = { team: l.teamRef?.name || '', minutes: 0 }
              playerMins[pName].minutes += mins
            }
          })
        }
      })

      finalDocs = Object.entries(playerMins)
        .map(([player, data]) => ({
          id: player,
          player,
          team: data.team,
          minutesPlayed: data.minutes,
        }))
        .filter((d) => {
          if (!filters.team) return true
          return d.team.toLowerCase().includes(filters.team.toLowerCase())
        })
        .sort((a, b) => b.minutesPlayed - a.minutesPlayed)

      finalTotal = finalDocs.length
    }

    if (entity.slug === 'cleansheets') {
      let cleanSheets = result.docs.filter(
        (m: any) =>
          m.status === 'finished' &&
          m.resultType !== 'walkover' &&
          (m.homeScore === 0 || m.awayScore === 0),
      )
      if (q) {
        const lowerQ = q.toLowerCase()
        cleanSheets = cleanSheets.filter(
          (m) =>
            (m.homeTeam?.name || '').toLowerCase().includes(lowerQ) ||
            (m.awayTeam?.name || '').toLowerCase().includes(lowerQ) ||
            (m.label || '').toLowerCase().includes(lowerQ),
        )
      }
      finalDocs = cleanSheets
      finalTotal = finalDocs.length
    }

    if (format === 'csv') {
      const headers = ['ID', ...entity.defaultColumns]
      const rows = finalDocs.map((rowDoc: any) => {
        const row = [rowDoc.id]
        entity.defaultColumns.forEach((col) => {
          let val = rowDoc[col]
          if (val && typeof val === 'object') {
            val = val.name || val.title || val.id || JSON.stringify(val)
          }
          row.push(`"${String(val || '').replace(/"/g, '""')}"`)
        })
        return row.join(',')
      })

      const csv = [headers.join(','), ...rows].join('\n')
      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="${entity.slug}-export.csv"`,
        },
      })
    }

    return NextResponse.json({
      docs: finalDocs,
      totalDocs: finalTotal,
      totalPages: result.totalPages ?? 1,
      page: result.page ?? page,
    })
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.matrix.failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Matrix query failed', requestId }, { status: 500 })
  }
}
