/* eslint-disable @typescript-eslint/no-explicit-any */
import { isAgent, isEditorOrAdmin, isSuperAgent } from '@/access/roles'
import { CollectorHub } from '@/components/dataEngine/CollectorHub'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export default async function CollectPage() {
  const [payload, rawUser] = await Promise.all([getPayloadClient(), getCurrentUser()])
  const user: any = rawUser

  if (!user) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <p className="kicker">Kaskazini Data Engine</p>
        <h1 className="headline mb-6 text-5xl">Match Collector</h1>
        <CollectorHub
          user={null}
          sports={[]}
          teams={[]}
          globalComps={[]}
          agentComps={[]}
          matches={[]}
          invites={[]}
        />
      </div>
    )
  }

  const agent = isAgent(user)
  const superAgent = isSuperAgent(user)
  const admin = isEditorOrAdmin(user)

  const [sportsRes, teamsRes, gCompsRes, aCompsRes, matchesRes, invitesRes] = await Promise.all([
    payload.find({ collection: 'sports', limit: 50, depth: 0, overrideAccess: true }),
    agent
      ? payload.find({ collection: 'teams', sort: 'name', limit: 500, depth: 0, overrideAccess: true })
      : Promise.resolve({ docs: [] }),
    agent
      ? payload.find({
          collection: 'competitions',
          where: { active: { not_equals: false } },
          sort: 'name',
          limit: 200,
          depth: 0,
          overrideAccess: true,
        })
      : Promise.resolve({ docs: [] }),
    agent
      ? payload.find({
          collection: 'agent-competitions',
          where: admin
            ? undefined
            : ({ or: [{ owner: { equals: user.id } }, { invitedAgents: { equals: user.id } }] } as any),
          sort: '-createdAt',
          limit: 100,
          depth: 0,
          overrideAccess: true,
        })
      : Promise.resolve({ docs: [] }),
    agent
      ? payload.find({
          collection: 'agent-matches',
          where: admin
            ? undefined
            : ({
                or: [
                  { createdBy: { equals: user.id } },
                  { homeAgent: { equals: user.id } },
                  { awayAgent: { equals: user.id } },
                ],
              } as any),
          sort: '-kickoff',
          limit: 100,
          depth: 0,
          overrideAccess: true,
        })
      : Promise.resolve({ docs: [] }),
    superAgent
      ? payload.find({
          collection: 'agent-invites',
          where: admin ? undefined : ({ createdBy: { equals: user.id } } as any),
          sort: '-createdAt',
          limit: 50,
          depth: 0,
          overrideAccess: true,
        })
      : Promise.resolve({ docs: [] }),
  ])

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="kicker">Kaskazini Data Engine</p>
      <h1 className="headline mb-6 text-5xl">Match Collector</h1>
      <CollectorHub
        user={{
          id: user.id,
          name: user.name || user.email || 'Agent',
          isAgent: agent,
          isSuperAgent: superAgent,
          isAdmin: admin,
          verifiedAgent: Boolean(user.verifiedAgent),
          tier: String(user.agentTier || 'free'),
        }}
        sports={(sportsRes.docs as any[]).map((s) => ({ id: s.id, name: s.name, slug: s.slug }))}
        teams={(teamsRes.docs as any[]).map((t) => ({ id: t.id, name: t.name, sportId: idOf(t.sport) }))}
        globalComps={(gCompsRes.docs as any[]).map((c) => ({
          id: c.id,
          name: c.name,
          sportId: idOf(c.sport),
        }))}
        agentComps={(aCompsRes.docs as any[]).map((c) => ({
          id: c.id,
          name: c.name,
          sportId: idOf(c.sport),
          approvalStatus: c.approvalStatus || 'draft',
        }))}
        matches={(matchesRes.docs as any[]).map((m) => ({
          id: m.id,
          label: m.label || `${m.homeName} v ${m.awayName}`,
          sportKind: m.sportKind === 'rugby' ? 'rugby' : 'football',
          kickoff: m.kickoff,
          status: m.status || 'scheduled',
          homeScore: Number(m.homeScore ?? 0),
          awayScore: Number(m.awayScore ?? 0),
          collectionMode: m.collectionMode || 'single-agent',
          liveSyncApproved: Boolean(m.liveSyncApproved),
          approvalStatus: m.approvalStatus || 'draft',
          globalMatchId: idOf(m.globalMatch),
        }))}
        invites={(invitesRes.docs as any[]).map((i) => ({
          id: i.id,
          token: i.token,
          roleToGrant: i.roleToGrant,
          teamName: i.teamName || null,
          status: i.status || 'pending',
        }))}
      />
    </div>
  )
}