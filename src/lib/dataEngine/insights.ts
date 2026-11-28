import type { CompiledMatchResult } from './compiler'

export interface MatchInsightBundle {
  passMapTakeaway: string
  shotMomentumTakeaway: string
  territoryTakeaway: string
  disciplineOrBreakdownTakeaway: string
  all: string[]
}

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)

export function generateMatchInsights(
  compiled: CompiledMatchResult,
  homeName: string,
  awayName: string,
): MatchInsightBundle {
  const ht = compiled.sideTotals.home
  const at = compiled.sideTotals.away

  if (compiled.sportKind === 'rugby') {
    const hRuckFast = compiled.rugby.home.ruckSpeed.under3s
    const hRuckTotal = hRuckFast + compiled.rugby.home.ruckSpeed.over3s
    const aRuckFast = compiled.rugby.away.ruckSpeed.under3s
    const aRuckTotal = aRuckFast + compiled.rugby.away.ruckSpeed.over3s

    const passMapTakeaway =
      hRuckTotal + aRuckTotal > 0
        ? `Ruck tempo (<3s): ${homeName} ${pct(hRuckFast, hRuckTotal)}% vs ${awayName} ${pct(aRuckFast, aRuckTotal)}%.`
        : `Set-piece pass split (${homeName}): Forwards ${compiled.rugby.home.passUnits.forwards}, 9s ${compiled.rugby.home.passUnits.scrumhalf}, Backs ${compiled.rugby.home.passUnits.backs}.`

    const hTryTot = compiled.homeTries
    const aTryTot = compiled.awayTries
    const shotMomentumTakeaway =
      hTryTot + aTryTot > 0
        ? `Tries scored: ${homeName} ${hTryTot} (${compiled.rugby.home.tryOrigins.inside22} from inside 22m) vs ${awayName} ${aTryTot}.`
        : `Goal kicking: ${homeName} ${compiled.kickMap.filter((k) => k.teamSide === 'home' && k.made).length}/${compiled.kickMap.filter((k) => k.teamSide === 'home').length} made.`

    const territoryTakeaway = compiled.possession.tracked
      ? `Possession ${compiled.possession.homePossessionPct}%-${compiled.possession.awayPossessionPct}% · Territory ${compiled.possession.homeTerritoryPct}%-${compiled.possession.awayTerritoryPct}% (${Math.round(compiled.possession.ballInPlaySeconds / 60)}m ball-in-play).`
      : `22m entries: ${homeName} ${ht.entries22 ?? 0} vs ${awayName} ${at.entries22 ?? 0}.`

    const topPen = Object.entries({
      ...compiled.rugby.home.penaltyByFacet,
    }).sort((a, b) => b[1] - a[1])[0]
    const disciplineOrBreakdownTakeaway = topPen
      ? `Top ${homeName} penalty cause: ${topPen[0].replace(/-/g, ' ')} (${topPen[1]}). Scrums won: ${ht.scrumsWon ?? 0}/${ht.scrumsTotal ?? 0}.`
      : `Tackles won: ${homeName} ${pct(ht.tacklesWon ?? 0, ht.tacklesTotal ?? 0)}% vs ${awayName} ${pct(at.tacklesWon ?? 0, at.tacklesTotal ?? 0)}%.`

    return {
      passMapTakeaway,
      shotMomentumTakeaway,
      territoryTakeaway,
      disciplineOrBreakdownTakeaway,
      all: [
        passMapTakeaway,
        shotMomentumTakeaway,
        territoryTakeaway,
        disciplineOrBreakdownTakeaway,
      ],
    }
  }

  // Football insights
  const hFlanks = compiled.zones.home.attacks.flanks
  const hFlankTotal = hFlanks.left + hFlanks.center + hFlanks.right
  const hWidePct = pct(hFlanks.left + hFlanks.right, hFlankTotal)

  const h1PassPct = pct(compiled.halfSplits.home.first.passesComplete, compiled.halfSplits.home.first.passesTotal)
  const h2PassPct = pct(compiled.halfSplits.home.second.passesComplete, compiled.halfSplits.home.second.passesTotal)

  const passMapTakeaway =
    hFlankTotal > 0
      ? `${homeName} channeled ${hWidePct}% of tracked attacks down the wings (${100 - hWidePct}% central); pass accuracy ${h1PassPct}% (1H) vs ${h2PassPct}% (2H).`
      : `${homeName} pass completion: ${pct(ht.passesComplete ?? 0, ht.passesTotal ?? 0)}% (${ht.passesComplete ?? 0}/${ht.passesTotal ?? 0}); ${awayName}: ${pct(at.passesComplete ?? 0, at.passesTotal ?? 0)}%.`

  const hXg = (ht.xgTotal ?? 0).toFixed(2)
  const aXg = (at.xgTotal ?? 0).toFixed(2)
  const shotMomentumTakeaway = `Expected Goals (xG): ${homeName} ${hXg} (${ht.shotsTotal ?? 0} shots, ${ht.shotsOnTarget ?? 0} on target) vs ${awayName} ${aXg} (${at.shotsTotal ?? 0} shots).`

  const hThirds = compiled.zones.home.attacks.thirds
  const hThirdTot = hThirds.own + hThirds.middle + hThirds.final
  const territoryTakeaway =
    hThirdTot > 0
      ? `${homeName} action split: ${pct(hThirds.own, hThirdTot)}% Own 3rd · ${pct(hThirds.middle, hThirdTot)}% Mid 3rd · ${pct(hThirds.final, hThirdTot)}% Final 3rd.`
      : compiled.possession.tracked
        ? `Possession ${compiled.possession.homePossessionPct}%-${compiled.possession.awayPossessionPct}% · Territory ${compiled.possession.homeTerritoryPct}%-${compiled.possession.awayTerritoryPct}%.`
        : `Final-3rd & Set Pieces: ${homeName} ${ht.corners ?? 0} corners, ${ht.chancesCreated ?? 0} chances created.`

  const disciplineOrBreakdownTakeaway = `Recoveries vs Losses: ${homeName} ${ht.recoveries ?? 0}/${ht.losses ?? 0} (${ht.interceptions ?? 0} int) · ${awayName} ${at.recoveries ?? 0}/${at.losses ?? 0} · Fouls ${ht.fouls ?? 0}-${at.fouls ?? 0}.`

  return {
    passMapTakeaway,
    shotMomentumTakeaway,
    territoryTakeaway,
    disciplineOrBreakdownTakeaway,
    all: [
      passMapTakeaway,
      shotMomentumTakeaway,
      territoryTakeaway,
      disciplineOrBreakdownTakeaway,
    ],
  }
}
