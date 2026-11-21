import { describe, expect, it, vi } from 'vitest'
import { canCreateAgentCompetition, canCreateAgentInvite, getTierLimits } from '@/lib/dataEngine/tiers'

describe('Data Engine Pay Tiers', () => {
  it('enforces competition and invite limits per tier', async () => {
    expect(getTierLimits({ role: 'reader', agentTier: 'free' }).canExportCsv).toBe(false)
    expect(getTierLimits({ role: 'reader', agentTier: 'pro' }).canExportCsv).toBe(true)
    expect(getTierLimits({ role: 'admin', agentTier: 'free' }).maxCompetitions).toBe(Infinity)

    const payloadMock = { count: vi.fn().mockResolvedValue({ totalDocs: 1 }) } as any
    const freeComp = await canCreateAgentCompetition(payloadMock, { id: 1, role: 'reader', agentTier: 'free' })
    expect(freeComp.ok).toBe(false)

    const proComp = await canCreateAgentCompetition(payloadMock, { id: 1, role: 'reader', agentTier: 'pro' })
    expect(proComp.ok).toBe(true)

    const freeInv = await canCreateAgentInvite({ count: vi.fn().mockResolvedValue({ totalDocs: 2 }) } as any, { id: 1, role: 'reader', agentTier: 'free' })
    expect(freeInv.ok).toBe(false)
  })
})