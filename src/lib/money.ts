/**
 * money.ts
 * Kenyan shilling helpers. parseMoney() reads an amount typed with or without commas, spaces or
 * "KES" ("1,250,000", "KES 85000") and returns whole shillings, or null if it is not an amount.
 * formatMoney() writes it with commas; kesText() adds the KES prefix.
 */
export const parseMoney = (s: string): number | null => {
  const t = s.replace(/kes|ksh|\s|,/gi, '')
  return /^\d{1,12}$/.test(t) ? Number(t) : null
}
export const formatMoney = (n: number) => Math.round(n).toLocaleString('en-US')
export const kesText = (n: number) => `KES ${formatMoney(n)}`
