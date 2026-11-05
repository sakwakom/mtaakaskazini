/**
 * chartTheme.ts
 * The one place chart colours, fonts and number formatting live. Every colour reads a --ki-* CSS
 * variable (defined for light and dark in styles.css) and falls back to the dark value. Fonts are
 * the site's own: Anton for display, Space Mono for data. Series A to D are cyan, mint, electric
 * blue and amber in dark mode (forest, blue, green and amber in light mode).
 */
export const T = {
  field: 'var(--ki-surface-field, #111714)',
  raised: 'var(--ki-surface-raised, #1a221e)',
  hover: 'var(--ki-surface-highlight, #222d27)',
  track: 'var(--ki-track, #161d19)',
  border: 'var(--ki-border, #27362e)',
  strong: 'var(--ki-border-strong, #34493d)',
  text: 'var(--ki-text, #f4f7f5)',
  text2: 'var(--ki-text-2, #8fa397)',
  text3: 'var(--ki-text-3, #7b8d83)',
  inverse: 'var(--ki-text-inverse, #070a08)',
  a: 'var(--ki-a, #00e5ff)',
  b: 'var(--ki-b, #4edea3)',
  c: 'var(--ki-c, #0a7cff)',
  d: 'var(--ki-d, #ffb020)',
  hot: 'var(--ki-hot, #4edea3)',
  bad: 'var(--ki-bad, #ff4b4b)',
  grid: 'var(--ki-grid, #1b2621)',
  glow: 'var(--ki-glow, rgba(0, 229, 255, 0.15))',
  display: 'var(--font-display, Impact, sans-serif)',
  mono: 'var(--font-mono, ui-monospace, monospace)',
} as const

export const SERIES = [T.a, T.b, T.c, T.d] as const

export const fmt = (v: number) =>
  Number.isInteger(v)
    ? v.toLocaleString('en-US')
    : v.toLocaleString('en-US', { maximumFractionDigits: 2 })
