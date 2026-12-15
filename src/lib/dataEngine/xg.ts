/**
 * Illustrative geometric distance/angle heuristic for shot xG estimates.
 * NOT an empirically calibrated expected-goals model trained on historical shot outcomes.
 */
export const XG_MODEL_VERSION = 'kaskazini-xg-heuristic-v0'

export function computeShotXg(params: {
  x?: number | null
  y?: number | null
  subType?: string | null
}): { xgValue: number; xgModelVersion: string; xgHeuristic: true } {
  const x = typeof params.x === 'number' ? Math.max(0, Math.min(100, params.x)) : 84
  const y = typeof params.y === 'number' ? Math.max(0, Math.min(100, params.y)) : 50
  const sub = String(params.subType ?? '').toLowerCase()

  if (sub === 'penalty') {
    return { xgValue: 0.76, xgModelVersion: XG_MODEL_VERSION, xgHeuristic: true }
  }
  const dx = Math.max(1, 100 - x)
  const dy = Math.abs(50 - y)
  const dist = Math.hypot(dx * 1.05, dy * 0.68)
  const centralBonus = dy <= 14 ? 0.08 : 0
  const headerPenalty = sub === 'header' ? -0.05 : 0
  const raw = 0.62 * Math.exp(-0.085 * dist) + centralBonus + headerPenalty
  const clamped = Math.max(0.01, Math.min(0.95, raw))
  return {
    xgValue: Math.round(clamped * 10000) / 10000,
    xgModelVersion: XG_MODEL_VERSION,
    xgHeuristic: true,
  }
}
