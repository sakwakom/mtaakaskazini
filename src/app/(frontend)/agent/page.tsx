/* eslint-disable @typescript-eslint/no-explicit-any */
import { isAgent, isEditorOrAdmin, isIndividualAgent, isSuperAgent } from '@/access/roles'
import { CollectorHub } from '@/components/dataEngine/CollectorHub'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getScopedMatchesWhere, getSuperAgentOversight } from '@/lib/dataEngine/scope'

export const dynamic = 'force-dynamic'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export default async function CollectPage() {
  const [payload, rawUser] = await Promise.all([getPayloadClient(), getCurrentUser()])
  const user: any = rawUser

  if (!user) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="kicker">Kaskazini Data Engine</p>
        <h1 className="headline mb-6 text-5xl">Agent Workspace</h1>
        <CollectorHub
          user={null}
          sports={[]}
          teams={[]}
          globalComps={[]}
          agentComps={[]}
          matches={[]}
          invites={[]}
          oversight={{ overseenAgents: 0, ownedComps: 0 }}
        />
      </div>
    )
  }

  const agent = isAgent(user)
  const superAgent = isSuperAgent(user)
  const admin = isEditorOrAdmin(user)

  const [scopedWhere, oversight] = agent
    ? await Promise.all([
        getScopedMatchesWhere(payload, user),
        getSuperAgentOversight(payload, user),
      ])
    : [undefined, { overseenAgentIds: [], ownedCompIds: [] }]

  const [sportsRes, teamsRes, gCompsRes, aCompsRes, matchesRes, invitesRes] = await Promise.all([
    payload.find({ collection: 'sports', limit: 50, depth: 0, overrideAccess: true }),
    agent
      ? payload.find({ collection: 'teams', sort: 'name', limit: 1000, depth: 0, overrideAccess: true })
      : Promise.resolve({ docs: [] }),
    agent
      ? payload.find({
          collection: 'competitions',
          where: { active: { not_equals: false } },
          sort: 'name',
          limit: 300,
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
          where: scopedWhere as any,
          sort: '-kickoff',
          limit: 150,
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
    <div className="mx-auto max-w-6xl px-4 py-8">
      <CollectorHub
        user={{
          id: user.id,
          name: user.name || user.email || 'Agent',
          isAgent: agent,
          isSuperAgent: superAgent,
          isIndividualAgent: isIndividualAgent(user),
          isAdmin: admin,
          verifiedAgent: Boolean(user.verifiedAgent),
          tier: String(user.agentTier || 'free'),
          creditBalance: Number(user.creditBalance ?? 1),
        }}
        sports={(sportsRes.docs as any[]).map((s) => ({ id: s.id, name: s.name, slug: s.slug }))}
        teams={(teamsRes.docs as any[]).map((t) => ({
          id: t.id,
          name: t.name,
          sportId: idOf(t.sport),
          gender: t.gender === 'women' ? 'women' : t.gender === 'men' ? 'men' : null,
        }))}
        globalComps={(gCompsRes.docs as any[]).map((c) => {
          const et = Array.isArray(c.entryTeams) ? c.entryTeams.map(idOf).filter(Boolean) : []
          const er = Array.isArray(c.entries)
            ? c.entries.filter((e: any) => !e?.eliminated).map((e: any) => idOf(e?.team)).filter(Boolean)
            : []
          const enteredTeamIds = Array.from(new Set([...et, ...er].map(String)))
          return {
            id: c.id,
            name: c.name,
            sportId: idOf(c.sport),
            gender: c.gender === 'women' ? 'women' : c.gender === 'men' ? 'men' : 'mixed',
            enteredTeamIds,
          }
        })}
        agentComps={(aCompsRes.docs as any[]).map((c) => ({
          id: c.id,
          name: c.name,
          sportId: idOf(c.sport),
          gender: c.gender === 'women' ? 'women' : c.gender === 'men' ? 'men' : 'mixed',
          approvalStatus: c.approvalStatus || 'draft',
          autoPublishOnComplete: Boolean(c.autoPublishOnComplete),
          creditBalance: Number(c.creditBalance ?? 0),
          seatQuota: Number(c.seatQuota ?? 5),
        }))}
        matches={(matchesRes.docs as any[]).map((m) => ({
          id: m.id,
          label: m.label || `${m.homeName} v ${m.awayName}`,
          sportKind: m.sportKind === 'rugby' ? 'rugby' : 'football',
          kickoff: m.kickoff,
          status: m.status || 'scheduled',
          taggingState: m.taggingState || 'queued',
          isSandbox: Boolean(m.isSandbox),
          filmUrl: m.filmUrl || '',
          filmFormation: m.filmFormation || '4-2-3-1',
          filmNotes: m.filmNotes || '',
          homeScore: Number(m.homeScore ?? 0),
          awayScore: Number(m.awayScore ?? 0),
          collectionMode: m.collectionMode || 'single-agent',
          liveSyncApproved: Boolean(m.liveSyncApproved),
          approvalStatus: m.approvalStatus || 'draft',
          globalMatchId: idOf(m.globalMatch),
          homeName: m.homeName,
          awayName: m.awayName,
        }))}
        invites={(invitesRes.docs as any[]).map((i) => ({
          id: i.id,
          token: i.token,
          roleToGrant: i.roleToGrant,
          teamName: i.teamName || null,
          status: i.status || 'pending',
        }))}
        oversight={{
          overseenAgents: oversight.overseenAgentIds.length,
          ownedComps: oversight.ownedCompIds.length,
        }}
      />
    </div>
  )
}