/**
 * matchStats.ts
 * Team stats staff can enter per match, by sport. `of: true` means "made / attempted" (the page works
 * out the percentage). Basketball is slimmed down from the ESPN box score. No imports.
 */
export type StatDef = { key: string; label: string; of?: boolean }
export type StatKind = 'football' | 'rugby' | 'basketball'

export const STAT_DEFS: Record<StatKind, StatDef[]> = {
  football: [
    { key: 'possession', label: 'Possession (%)' },
    { key: 'shots-on-target', label: 'Attempts on target', of: true },
    { key: 'passes', label: 'Complete passes', of: true },
    { key: 'corners', label: 'Corner kicks' },
    { key: 'offsides', label: 'Offsides' },
    { key: 'fouls', label: 'Fouls' },
  ],
  rugby: [
    { key: 'possession', label: 'Possession (%)' },
    { key: 'entries-22', label: 'Visits in opposition 22' },
    { key: 'handling-errors', label: 'Handling errors' },
    { key: 'lineouts', label: 'Lineouts won / thrown', of: true },
    { key: 'scrums', label: 'Scrums won / fed', of: true },
    { key: 'turnovers-won', label: 'Turnovers won' },
    { key: 'penalties-conceded', label: 'Penalties conceded' },
  ],
  basketball: [
    { key: 'fg', label: 'Field goals', of: true },
    { key: 'three', label: 'Three-pointers', of: true },
    { key: 'ft', label: 'Free throws', of: true },
    { key: 'rebounds', label: 'Rebounds' },
    { key: 'assists', label: 'Assists' },
    { key: 'steals', label: 'Steals' },
    { key: 'blocks', label: 'Blocks' },
    { key: 'turnovers', label: 'Turnovers' },
    { key: 'fouls', label: 'Fouls' },
  ],
}

export const statKind = (slug: string): StatKind | null =>
  /^football/i.test(slug) ? 'football' : /rugby/i.test(slug) ? 'rugby' : /basket/i.test(slug) ? 'basketball' : null

/** Every key once, for the admin dropdown (the page filters by sport). */
export const STAT_OPTIONS = (() => {
  const seen = new Map<string, string>()
  for (const list of Object.values(STAT_DEFS)) for (const d of list) if (!seen.has(d.key)) seen.set(d.key, d.label)
  return [...seen.entries()].map(([value, label]) => ({ label, value }))
})()

export const PERIOD_OPTIONS = ['Q1', 'Q2', 'Q3', 'Q4', 'OT1', 'OT2', 'OT3'].map((v) => ({ label: v, value: v }))