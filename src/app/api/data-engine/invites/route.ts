/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { isAdmin, isEditorOrAdmin, isSuperAgent } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { canCreateAgentInvite } from '@/lib/dataEngine/tiers'
import { validateMinorInviteRequirement } from '@/lib/dataEngine/minorSafeguarding'
import { SITE_NAME, getSiteUrl } from '@/lib/site'

const INVITABLE_ROLES = ['team-agent', 'individual-agent', 'player-viewer', 'super-agent'] as const

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export async function GET(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isSuperAgent(user)) return jsonError('Super Agent or Admin role required.', 403)

    const where = isEditorOrAdmin(user) ? undefined : { createdBy: { equals: user.id } }
    const res = await payload.find({
      collection: 'agent-invites',
      where: where as any,
      sort: '-createdAt',
      limit: 100,
      depth: 1,
      overrideAccess: true,
    })
    return NextResponse.json({ invites: res.docs })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list invites.'
    logDataEngine('error', 'invites.list_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isSuperAgent(user)) return jsonError('Super Agent or Admin role required.', 403)

    const check = await canCreateAgentInvite(payload, user)
    if (!check.ok) return jsonError(check.reason, 403)

    const body = await req.json().catch(() => ({}))
    const requestedRole = body.roleToGrant ? String(body.roleToGrant) : 'team-agent'
    if (!INVITABLE_ROLES.includes(requestedRole as any)) {
      return jsonError(`Unsupported roleToGrant "${requestedRole}".`, 400)
    }
    if (requestedRole === 'super-agent' && !isAdmin(user)) {
      return jsonError('Only admins may grant super-agent.', 403)
    }

    const canViewMinors = Boolean(body.canViewMinors)
    const invitedEmail = body.invitedEmail
      ? String(body.invitedEmail).trim().toLowerCase()
      : undefined
    const emailCheck = validateMinorInviteRequirement({
      canViewMinors,
      invitedEmail,
      requireEmailAlways: process.env.REQUIRE_INVITE_EMAIL === 'true',
    })
    if (!emailCheck.ok) {
      return jsonError(emailCheck.error, 400)
    }

    const accessScope = ['all', 'team', 'selected-matches'].includes(body.accessScope)
      ? body.accessScope
      : 'all'
    const allowedMatches = Array.isArray(body.allowedMatches) ? body.allowedMatches : undefined

    const token = crypto.randomBytes(24).toString('hex')
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
    const invitePath = `/agent/invite/${token}`

    const invite = await payload.create({
      collection: 'agent-invites',
      data: {
        token,
        roleToGrant: requestedRole,
        team: body.team || undefined,
        teamName: body.teamName || undefined,
        agentCompetition: body.agentCompetition || undefined,
        accessScope,
        allowedMatches,
        createdBy: user.id,
        invitedEmail,
        canViewMinors,
        emailStatus: invitedEmail ? 'pending' : 'not_configured',
        status: 'pending',
        expiresAt,
      } as any,
      overrideAccess: true,
    })

    let emailSent = false
    let emailStatus: 'sent' | 'not_configured' | 'failed' = 'not_configured'
    let emailError: string | undefined

    if (invitedEmail) {
      if (process.env.RESEND_API_KEY && typeof (payload as any).sendEmail === 'function') {
        const fullUrl = `${getSiteUrl()}${invitePath}`
        const minorLine = canViewMinors
          ? '<p>This invitation grants internal-only access to protected under-18 team records. Sign up or log in with this exact email address to activate access.</p>'
          : ''
        try {
          await (payload as any).sendEmail({
            to: invitedEmail,
            subject: `Your ${SITE_NAME} authorization link`,
            html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
<h2 style="color:#0a2a14">You have been invited to ${escapeHtml(SITE_NAME)}</h2>
<p>Role: <strong>${escapeHtml(requestedRole)}</strong></p>
${minorLine}
<p><a href="${escapeHtml(fullUrl)}" style="display:inline-block;padding:12px 20px;background:#0a2a14;color:#ffffff;text-decoration:none;border-radius:4px">Sign up / Accept Invite</a></p>
<p style="font-size:12px;color:#555">This link expires in 14 days. If you did not expect this email, you can ignore it.</p>
</div>`,
          })
          emailSent = true
          emailStatus = 'sent'
        } catch (err) {
          emailStatus = 'failed'
          emailError = err instanceof Error ? err.message : 'Failed to send invite email.'
          logDataEngine('error', 'invites.email_send_failed', {
            requestId,
            inviteId: (invite as any).id,
            error: emailError,
          })
        }
      } else {
        emailStatus = 'not_configured'
      }

      await payload.update({
        collection: 'agent-invites',
        id: (invite as any).id,
        data: {
          emailStatus,
          ...(emailSent ? { emailSentAt: new Date().toISOString() } : {}),
        } as any,
        overrideAccess: true,
      })
    }

    return NextResponse.json(
      {
        ok: true,
        invite: { ...(invite as any), emailStatus },
        invitePath,
        emailSent,
        emailStatus,
        ...(emailError ? { emailError } : {}),
      },
      { status: 201 },
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create invite.'
    logDataEngine('error', 'invites.create_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}