import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { allowedHosts } from '../../src/lib/embeds'

describe('CSP frame-src', () => {
  it('next.config.ts lists every embed host from src/lib/embeds.ts', () => {
    const cfg = fs.readFileSync(path.resolve(process.cwd(), 'next.config.ts'), 'utf8')
    const missing = allowedHosts().filter((h) => !cfg.includes(`https://${h}`))
    expect(missing).toEqual([])
  })
})
