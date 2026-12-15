import { randomUUID } from 'node:crypto'

export type AppLogLevel = 'info' | 'warn' | 'error'

export function createRequestId(): string {
  return randomUUID()
}

export function logRouteEvent(
  level: AppLogLevel,
  scope: string,
  meta: Record<string, unknown> = {},
): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    scope,
    ...meta,
  })
  if (level === 'error') {
    console.error(line)
  } else if (level === 'warn') {
    console.warn(line)
  } else {
    console.log(line)
  }
}
