import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { InviteAcceptClient } from './InviteAcceptClient'

export const dynamic = 'force-dynamic'

function isInviteExpired(expiresAt: unknown): boolean {
  if (!expiresAt) return false
  return new Date(String(expiresAt)).getTime() < Date.now()
}

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const [payload, user] = await Promise.all([getPayloadClient(), getCurrentUser()])

  const res = await payload.find({
    collection: 'agent-invites',
    where: { token: { equals: token } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const inv: any = res.docs[0]

  let invalidReason: string | null = null
  if (!inv) invalidReason = 'This invite link is invalid.'
  else if (inv.status !== 'pending') invalidReason = `This invite has already been ${inv.status}.`
  else if (isInviteExpired(inv.expiresAt)) {
    invalidReason = 'This invite link has expired.'
  }

  const teamLabel =
    (inv?.team && typeof inv.team === 'object' ? inv.team.name : null) || inv?.teamName || null
  const compLabel =
    inv?.agentCompetition && typeof inv.agentCompetition === 'object'
      ? inv.agentCompetition.name
      : null
  const roleLabel =
    inv?.roleToGrant === 'super-agent'
      ? 'Super Agent'
      : inv?.roleToGrant === 'player-viewer'
        ? 'Player Viewer'
        : inv?.roleToGrant === 'individual-agent'
          ? 'Individual Agent'
          : 'Team Agent'

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <p className="kicker">Kaskazini Data Engine</p>
      <h1 className="headline mb-6 text-5xl">Agent Invite</h1>
      <InviteAcceptClient
        token={token}
        loggedIn={Boolean(user)}
        roleLabel={roleLabel}
        teamLabel={teamLabel}
        compLabel={compLabel}
        canViewMinors={Boolean(inv?.canViewMinors)}
        invitedEmailHint={typeof inv?.invitedEmail === 'string' ? inv.invitedEmail : null}
        invalidReason={invalidReason}
      />
    </div>
  )
}