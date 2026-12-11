import { describe, expect, it, vi } from 'vitest'
import { DataEngineTimeoutError, withTimeout } from '@/lib/dataEngine/resilience'

describe('withTimeout — DE-07 orphan logging', () => {
  it('resolves when the operation finishes in time', async () => {
    const result = await withTimeout(async () => 'ok', 500, 'fast')
    expect(result).toBe('ok')
  })

  it('rejects with DataEngineTimeoutError and logs an orphan on timeout', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      await expect(
        withTimeout(() => new Promise((r) => setTimeout(r, 500)), 10, 'slow-op'),
      ).rejects.toBeInstanceOf(DataEngineTimeoutError)
      expect(warn).toHaveBeenCalledWith(
        '[dataEngine.withTimeout] operation timed out and was abandoned',
        expect.objectContaining({ label: 'slow-op', timeoutMs: 10 }),
      )
    } finally {
      warn.mockRestore()
    }
  })

  it('does not log when the operation wins the race', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      await withTimeout(async () => 'fast', 100, 'fast-op')
      expect(warn).not.toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })

  it('propagates a rejection from the operation without logging', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      await expect(
        withTimeout(
          async () => {
            throw new Error('boom')
          },
          500,
          'reject-op',
        ),
      ).rejects.toThrow('boom')
      expect(warn).not.toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })
})
