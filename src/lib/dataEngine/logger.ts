import { randomUUID } from 'node:crypto'

export type LogLevel = 'info' | 'warn' | 'error'

export function createRequestId(): string {
  return randomUUID()
}

export function logDataEngine(
  level: LogLevel,
  scope: string,
  meta: Record<string, unknown> = {},
): void {
  const entry = {
    ts: new Date().toISOString(),
    subsystem: 'data-engine',
    level,
    scope,
    ...meta,
  }
  const line = JSON.stringify(entry)
  if (level === 'error') {
    console.error(line)
  } else if (level === 'warn') {
    console.warn(line)
  } else {
    console.log(line)
  }
}
