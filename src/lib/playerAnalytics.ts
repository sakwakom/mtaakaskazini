/**
 * playerAnalytics.ts
 * Pure maths for advanced player statistics.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

// 1. CLUTCH PROFILE (Goals when winning, drawing, losing)
export function calculateClutch(matches: any[], lineups: any[]) {
  const playerStates = new Map<
    string,
    { winning: number; drawing: number; losing: number; name: string }
  >()

  for (const m of matches) {
    if (m.status !== 'finished') continue
    let h = 0,
      a = 0
    const events = (m.events || []).sort((x: any, y: any) => (x.minute || 0) - (y.minute || 0))

    for (const e of events) {
      if (!['goal', 'penalty'].includes(e.type)) continue
      const isHome = e.team === 'home'
      const pId = String(idOf(e.playerRef) || e.player)
      const pName = String(e.player || 'Unknown')

      if (!playerStates.has(pId))
        playerStates.set(pId, { winning: 0, drawing: 0, losing: 0, name: pName })
      const state = playerStates.get(pId)!

      const myScore = isHome ? h : a
      const oppScore = isHome ? a : h
      if (myScore > oppScore) {
        state.winning++
      } else if (myScore === oppScore) {
        state.drawing++
      } else {
        state.losing++
      }

      if (isHome) {
        h++
      } else {
        a++
      }
    }
  }
  return [...playerStates.values()]
    .sort((a, b) => b.winning + b.drawing + b.losing - (a.winning + a.drawing + a.losing))
    .slice(0, 10)
}

// 2. IRON MAN (Minutes vs Age)
export function calculateIronMan(players: any[], lineups: any[]) {
  const minutesMap = new Map<string, number>()
  for (const l of lineups) {
    if (l.starting) {
      l.starting.forEach((p: any) => {
        const id = String(idOf(p.player))
        minutesMap.set(id, (minutesMap.get(id) || 0) + 90)
      })
    }
  }
  return players
    .map((p) => {
      const age = p.dateOfBirth
        ? new Date().getFullYear() - new Date(p.dateOfBirth).getFullYear()
        : 25
      return { id: String(p.id), name: p.name, age, minutes: minutesMap.get(String(p.id)) || 0 }
    })
    .filter((p) => p.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 30)
}

// 3. PPG WITH vs WITHOUT (Diverging Bar)
export function calculatePPGImpact(matches: any[], lineups: any[]) {
  const playerPoints = new Map<
    string,
    { with: number; withP: number; without: number; withoutP: number; name: string }
  >()

  for (const l of lineups) {
    const allP = [...(l.starting || []), ...(l.substitutes || [])]
    for (const p of allP) {
      const id = String(idOf(p.player))
      if (!playerPoints.has(id))
        playerPoints.set(id, {
          with: 0,
          withP: 0,
          without: 0,
          withoutP: 0,
          name: p.player?.name || 'Unknown',
        })
    }
  }

  for (const m of matches) {
    if (m.status !== 'finished' || m.homeScore == null) continue
    const homePts = m.homeScore > m.awayScore ? 3 : m.homeScore === m.awayScore ? 1 : 0
    const awayPts = m.awayScore > m.homeScore ? 3 : m.homeScore === m.awayScore ? 1 : 0

    const lineup = lineups.find((l) => idOf(l.match) === m.id)
    const startedIds = new Set((lineup?.starting || []).map((s: any) => String(idOf(s.player))))

    for (const [id, stat] of playerPoints) {
      const teamIsHome = lineup?.side === 'home'
      const pts = teamIsHome ? homePts : awayPts
      if (startedIds.has(id)) {
        stat.with++
        stat.withP += pts
      } else {
        stat.without++
        stat.withoutP += pts
      }
    }
  }

  return [...playerPoints.values()]
    .filter((p) => p.with >= 5 && p.without >= 5)
    .map((p) => {
      const ppgW = p.withP / p.with
      const ppgWO = p.withoutP / p.without
      return { name: p.name, diff: ppgW - ppgWO, ppgW, ppgWO }
    })
    .sort((a, b) => b.diff - a.diff)
    .slice(0, 15)
}

// 4. SUPER SUB (Impact from bench)
export function calculateSuperSubs(matches: any[]) {
  const subs = new Map<string, { name: string; goals: number; assists: number; count: number }>()
  for (const m of matches) {
    const events = m.events || []
    const subOns = events.filter((e: any) => e.type === 'sub' && e.playerRef)
    for (const sub of subOns) {
      const pId = String(idOf(sub.playerRef))
      if (!subs.has(pId))
        subs.set(pId, { name: sub.playerRef.name, goals: 0, assists: 0, count: 0 })
      const s = subs.get(pId)!
      s.count++
      const afterEvents = events.filter(
        (e: any) =>
          (e.minute || 0) > (sub.minute || 0) && idOf(e.playerRef) === idOf(sub.playerRef),
      )
      s.goals += afterEvents.filter((e: any) => e.type === 'goal' || e.type === 'penalty').length
      s.assists += afterEvents.filter((e: any) => e.type === 'assist').length
    }
  }
  return [...subs.values()]
    .filter((s) => s.count >= 3)
    .sort((a, b) => b.goals + b.assists - (a.goals + a.assists))
    .slice(0, 10)
}

// 5. CARD DANGER ZONE (Cumulative line chart data)
export function calculateCardTimeline(matches: any[]) {
  // Track both the card count and the earliest kickoff time for sorting
  const timeline = new Map<string, { count: number; ms: number }>()

  for (const m of matches) {
    const r = String(m.round || 'Unknown').trim()
    if (r === 'Unknown') continue

    const cards = (m.events || []).filter((e: any) => ['yellow', 'red'].includes(e.type)).length
    const ms = new Date(m.kickoff).getTime()

    const existing = timeline.get(r) || { count: 0, ms: Infinity }
    timeline.set(r, {
      count: existing.count + cards,
      ms: Math.min(existing.ms, ms), // Keep the earliest date for this round
    })
  }

  let run = 0
  return [...timeline.entries()]
    .sort((a, b) => a[1].ms - b[1].ms) // Sort chronologically by the match date
    .map(([round, data]) => {
      run += data.count
      return { round, count: data.count, cumulative: run }
    })
}

// 6. DISCIPLINE EFFICIENCY (Minutes vs Cards)
export function calculateDiscipline(players: any[], lineups: any[], matches: any[]) {
  const cards = new Map<string, number>()
  for (const m of matches) {
    for (const e of m.events || []) {
      if (['yellow', 'red'].includes(e.type) && e.playerRef) {
        const id = String(idOf(e.playerRef))
        cards.set(id, (cards.get(id) || 0) + (e.type === 'red' ? 2 : 1))
      }
    }
  }
  const iron = calculateIronMan(players, lineups)
  return iron
    .map((p) => {
      const c = cards.get(p.id) || 0
      return { name: p.name, minutes: p.minutes, cards: c }
    })
    .filter((p) => p.cards > 0)
    .sort((a, b) => a.minutes / a.cards - b.minutes / b.cards)
}

// 7. INJURY GANTT (Days out)
export function calculateInjuries(players: any[]) {
  const injuries: any[] = []
  for (const p of players) {
    if (!p.injuries) continue
    for (const inj of p.injuries) {
      if (!inj.reportedOn) continue
      const start = new Date(inj.reportedOn).getTime()
      const end = inj.returnedOn ? new Date(inj.returnedOn).getTime() : Date.now()
      const days = Math.max(1, Math.floor((end - start) / (1000 * 60 * 60 * 24)))
      injuries.push({ name: p.name, type: inj.type?.name || 'Injury', days, start, end })
    }
  }
  return injuries.sort((a, b) => b.days - a.days).slice(0, 15)
}

// 8. GOALKEEPER PROFILE (Goals Conceded vs Clean Sheets)
export function calculateGKProfile(matches: any[], lineups: any[]) {
  const gks = new Map<
    string,
    { name: string; conceded: number; cleanSheets: number; games: number }
  >()
  for (const m of matches) {
    if (m.status !== 'finished') continue
    const l = lineups.find((x) => idOf(x.match) === m.id)
    if (!l) continue
    const gk = (l.starting || []).map((s: any) => s.player).find((p: any) => p?.position === 'GK')
    if (!gk) continue

    const id = String(idOf(gk))
    if (!gks.has(id)) gks.set(id, { name: gk.name, conceded: 0, cleanSheets: 0, games: 0 })
    const s = gks.get(id)!
    const conceded = l.side === 'home' ? m.awayScore : m.homeScore
    s.games++
    s.conceded += conceded
    if (conceded === 0) s.cleanSheets++
  }
  return [...gks.values()].filter((g) => g.games >= 3)
}
