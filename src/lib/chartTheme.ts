/**
 * chartTheme.ts
 * Pacer Dark Theme (Hardcoded to guarantee consistency).
 * Every chart imports this, so changing these values updates the whole site.
 */
export const T = {
  // Surfaces (Pacer deep greens)
  field: '#101a14', // The main canvas
  raised: 'rgba(255, 255, 255, 0.03)', // Slightly elevated
  hover: 'rgba(255, 255, 255, 0.06)', // Hover states
  track: 'rgba(255, 255, 255, 0.1)', // Empty bar tracks

  // Borders (Pacer dotted lines)
  border: 'rgba(255, 255, 255, 0.15)',
  strong: 'rgba(255, 255, 255, 0.3)',
  grid: 'rgba(255, 255, 255, 0.1)',

  // Typography
  text: '#ffffff', // Main text
  text2: 'rgba(255, 255, 255, 0.6)', // Secondary
  text3: 'rgba(255, 255, 255, 0.4)', // Muted/axes
  inverse: '#101a14',

  // Series Colors (Strictly Pacer Mint, White, Sage, Grey)
  a: '#83c68e', // Mint (Primary)
  b: '#ffffff', // White
  c: '#9fd0a3', // Sage
  d: '#d1d5db', // Light Grey

  hot: '#83c68e', // Highlight (Mint)
  bad: '#ef4444', // Negative/Loss (Red)
  glow: 'rgba(131, 198, 142, 0.2)',

  // Fonts
  display: 'var(--font-display, Impact, sans-serif)',
  mono: 'var(--font-mono, ui-monospace, monospace)',
} as const

export const SERIES = [T.a, T.b, T.c, T.d] as const

export const fmt = (v: number) =>
  Number.isInteger(v)
    ? v.toLocaleString('en-US')
    : v.toLocaleString('en-US', { maximumFractionDigits: 2 })
