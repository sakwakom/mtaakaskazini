/**
 * schemaLock.ts
 * Pure helpers (no database). A "lock" is the list of field paths every collection and global has.
 * The test in tests/int/schemaLock.int.spec.ts fails when a locked field disappears from the code,
 * which is exactly what makes `payload migrate:create` write DROP COLUMN / DROP TABLE.
 * Adding fields is always allowed; removing one means regenerating the lock on purpose.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Lock = Record<string, string[]>

/** Field paths such as `rugbyPoints.bonusTries` or `entries.team`, UI-only fields skipped. */
export function fieldPaths(fields: any[] | undefined, prefix = ''): string[] {
  const out: string[] = []
  for (const f of fields ?? []) {
    if (!f || f.type === 'ui') continue
    if (Array.isArray(f.tabs)) {
      for (const t of f.tabs) {
        if (t.name) {
          out.push(prefix + t.name)
          out.push(...fieldPaths(t.fields, `${prefix}${t.name}.`))
        } else out.push(...fieldPaths(t.fields, prefix))
      }
      continue
    }
    if (f.name) {
      const p = prefix + f.name
      out.push(p)
      if (Array.isArray(f.fields)) out.push(...fieldPaths(f.fields, `${p}.`))
      if (Array.isArray(f.blocks))
        for (const b of f.blocks) out.push(...fieldPaths(b.fields, `${p}.${b.slug}.`))
    } else if (Array.isArray(f.fields)) out.push(...fieldPaths(f.fields, prefix))
  }
  return [...new Set(out)].sort()
}

export function snapshot(config: any): Lock {
  const lock: Lock = {}
  for (const c of config.collections ?? []) lock[`collection:${c.slug}`] = fieldPaths(c.fields)
  for (const g of config.globals ?? []) lock[`global:${g.slug}`] = fieldPaths(g.fields)
  return lock
}

export function diffLock(locked: Lock, current: Lock) {
  const missing: string[] = []
  const added: string[] = []
  for (const [k, paths] of Object.entries(locked)) {
    if (!current[k]) {
      missing.push(`${k} (the whole collection or global)`)
      continue
    }
    const have = new Set(current[k])
    for (const p of paths) if (!have.has(p)) missing.push(`${k} -> ${p}`)
  }
  for (const [k, paths] of Object.entries(current)) {
    const had = new Set(locked[k] ?? [])
    for (const p of paths) if (!had.has(p)) added.push(`${k} -> ${p}`)
  }
  return { missing, added }
}
