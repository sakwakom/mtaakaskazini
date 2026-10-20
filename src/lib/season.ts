/**
 * season.ts
 * seasonOf(): the football season a date falls in, in Nairobi time. July to December belong to the
 * season that starts that year ("2026/27"); January to June to the season that started the year
 * before ("2025/26"). Used when a competition has no season set.
 */
export function seasonOf(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 3 * 3_600_000)
  const y = d.getUTCFullYear()
  const start = d.getUTCMonth() + 1 >= 7 ? y : y - 1
  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`
}
