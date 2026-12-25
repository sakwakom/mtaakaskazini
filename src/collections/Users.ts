/**
 * Users.ts
 * Everyone with an account: readers (comment), authors, editors and admins. Staff-only
 * admin panel access, email verification, and the profile fields shown in the author box
 * and on author pages: name, bio, photo and social accounts (X/Twitter, LinkedIn,
 * Facebook, Bluesky). Only admins can change roles.
 */
import { APIError, type CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin, isStaff } from '../access/roles'
import { usersCreate, usersDelete, usersUnlock, usersUpdate } from '../access/userAccess'
import { BSKY_RE, TWITTER_RE, blueskyHandle, httpsOn, twitterHandle } from '../lib/social'
import { SITE_NAME, getSiteUrl } from '@/lib/site'
import { getClientIp } from '../lib/requestIp'
import { RateLimitError, enforceRateLimit } from '../lib/rateLimit'
import { isValidBrandHttpsUrl } from '../lib/dataEngine/scoutingPermissions'

const clean = (s: string) => s.replace(/[<>&"']/g, '')

const siteLink = (hosts: string[]) => (v: unknown) =>
  !String(v ?? '').trim() || httpsOn(v, hosts) ? true : `Use a full https:// link on ${hosts[0]}.`

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role'],
  },
  access: {
    admin: ({ req: { user } }) => isAdmin(user),
    // Payload's default lets ANY signed-in user update or delete ANY account; sign-up uses the Local API and is not limited by these
    create: usersCreate,
    update: usersUpdate,
    delete: usersDelete,
    unlock: usersUnlock,
    // staff see everyone; a reader sees only themselves
    read: ({ req }) => {
      if (isStaff(req.user)) return true
      if (req.user) return { id: { equals: req.user.id } }
      return false
    },
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 14, // stay signed in for 14 days
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000, // lock for 15 minutes after 5 failed attempts
    verify: {
      generateEmailSubject: () => `Verify your ${SITE_NAME} account`,
      generateEmailHTML: ({ token, user }) => {
        const url = `${getSiteUrl()}/verify-email?token=${encodeURIComponent(String(token ?? ''))}`
        return `<p>Hi ${clean(String(user?.name ?? ''))},</p>
<p>Confirm your email so you can comment on ${SITE_NAME}:</p>
<p><a href="${url}">Verify my email</a></p>
<p>If you didn't sign up, ignore this message.</p>`
      },
    },
    forgotPassword: {
      expiration: 60 * 60 * 1000, // 1 hour
      generateEmailSubject: () => `Reset your ${SITE_NAME} password`,
      generateEmailHTML: (args) => {
        const url = `${getSiteUrl()}/reset-password?token=${encodeURIComponent(String(args?.token ?? ''))}`
        return `<p>Hi ${clean(String(args?.user?.name ?? ''))},</p>
<p>We received a request to reset your ${SITE_NAME} password. Click the link below to choose a new password (valid for 1 hour):</p>
<p><a href="${url}">Reset my password</a></p>
<p>If you did not request this, you can safely ignore this email.</p>`
      },
    },
  },
  hooks: {
    beforeOperation: [
      ({ operation, req }) => {
        if (operation === 'login' && !req.context?.loginRateChecked) {
          const ip = getClientIp(req.headers)
          try {
            enforceRateLimit(`login:${ip}`, 5, 60_000)
          } catch (err) {
            if (err instanceof RateLimitError) {
              throw new APIError(err.message, 429)
            }
            throw err
          }
        }
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        if (!data) return data
        const primary = String(data.role ?? originalDoc?.role ?? 'reader')
        const existing = Array.isArray(data.roles)
          ? data.roles
          : Array.isArray(originalDoc?.roles)
            ? originalDoc.roles
            : []
        data.roles = Array.from(new Set([primary, ...existing.filter(Boolean)]))
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'departments',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'Sports Data', value: 'sports' },
        { label: 'Tech & Business', value: 'tech' },
        { label: 'Editorial & News', value: 'news' },
      ],
      access: {
        update: ({ req }) => isAdmin(req.user),
        create: ({ req }) => isAdmin(req.user),
      },
      admin: {
        description: 'Limits what this user can see in the custom Admin Dashboard.',
      },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'reader',
      options: [
        { label: 'Reader', value: 'reader' },
        { label: 'Author', value: 'author' },
        { label: 'Editor', value: 'editor' },
        { label: 'Admin', value: 'admin' },
      ],
      access: {
        update: ({ req }) => isAdmin(req.user),
        create: ({ req }) => isAdmin(req.user),
      },
    },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      defaultValue: ['reader'],
      options: [
        { label: 'Reader', value: 'reader' },
        { label: 'Author', value: 'author' },
        { label: 'Editor', value: 'editor' },
        { label: 'Admin', value: 'admin' },
        { label: 'Club Data Operator', value: 'team-agent' },
        { label: 'Lead Data Supervisor', value: 'super-agent' },
        { label: 'Data Tagging Operator', value: 'individual-agent' },
        { label: 'Player Viewer', value: 'player-viewer' },
        { label: 'Player Scout', value: 'player-scout' },
        { label: 'Player Agent', value: 'player-agent' },
      ],
      access: {
        update: ({ req }) => isAdmin(req.user),
        create: ({ req }) => isAdmin(req.user),
      },
      admin: {
        description:
          'Additive roles. Commercial roles (Player Scout / Player Agent) grant read-only Lab visuals access without video-tagging pipelines.',
      },
    },
    {
      name: 'agentTier',
      type: 'select',
      defaultValue: 'free',
      options: [
        { label: 'Free Agent', value: 'free' },
        { label: 'Pro Agent', value: 'pro' },
        { label: 'Enterprise (Club / League)', value: 'enterprise' },
      ],
      access: {
        update: ({ req }) => isAdmin(req.user),
        create: ({ req }) => isAdmin(req.user),
      },
    },
    {
      name: 'verifiedAgent',
      type: 'checkbox',
      defaultValue: false,
      label: 'Verified live data agent',
      access: {
        update: ({ req }) => isEditorOrAdmin(req.user),
        create: ({ req }) => isEditorOrAdmin(req.user),
      },
      admin: {
        description: 'Trained/approved Kaskazini data collector.',
      },
    },
    {
      name: 'scoutingTier',
      type: 'select',
      defaultValue: 'free',
      label: 'Scouting tier',
      options: [
        { label: 'Free Tier', value: 'free' },
        { label: 'Pro Tier', value: 'pro' },
        { label: 'Enterprise Tier', value: 'enterprise' },
      ],
      access: {
        update: ({ req }) => isAdmin(req.user),
        create: ({ req }) => isAdmin(req.user),
      },
      admin: {
        description:
          'Controls commercial Lab visual capabilities from the Scouting Tier Permissions global. Never bypasses minor safeguarding.',
      },
    },
    {
      name: 'verifiedPro',
      type: 'checkbox',
      defaultValue: false,
      label: 'Verified pro scout / agent',
      access: {
        update: ({ req }) => isEditorOrAdmin(req.user),
        create: ({ req }) => isEditorOrAdmin(req.user),
      },
      admin: {
        description:
          'Required alongside team authorization before viewing under-18 player stats. Paid tier alone never grants access.',
      },
    },
    {
      name: 'brandDisplayName',
      type: 'text',
      maxLength: 60,
      label: 'Co-brand display name',
      admin: {
        description: 'Optional name displayed in the co-brand bar on exported Lab visuals.',
      },
    },
    {
      name: 'brandHandle',
      type: 'text',
      maxLength: 40,
      label: 'Co-brand handle',
      admin: {
        description: 'e.g. @scoutke',
      },
    },
    {
      name: 'brandUrl',
      type: 'text',
      maxLength: 160,
      label: 'Co-brand HTTPS URL',
      admin: {
        description: 'Optional https:// website shown on exported cards.',
      },
      validate: (v: unknown) =>
        isValidBrandHttpsUrl(v) ? true : 'Use a valid public https:// URL.',
    },
    {
      name: 'brandLogo',
      type: 'upload',
      relationTo: 'media',
      label: 'Co-brand logo (PNG, JPG, or WebP, max 1 MB)',
      admin: {
        description: 'Small square logo shown in exported Lab visual co-brand bars.',
      },
    },
    {
      name: 'canViewMinors',
      type: 'checkbox',
      defaultValue: false,
      label: 'Authorized to view under-18 player data (internal only)',
      access: {
        update: ({ req }) => isAdmin(req.user),
        create: ({ req }) => isAdmin(req.user),
      },
      admin: {
        description:
          'Granted only to authorized internal personnel or via an accepted email-bound invite link. Under-18 data is never public.',
      },
    },
    {
      name: 'authorizedMinorTeams',
      type: 'relationship',
      relationTo: 'teams',
      hasMany: true,
      label: 'Authorized youth teams (under-18 scope)',
      access: {
        update: ({ req }) => isAdmin(req.user),
        create: ({ req }) => isAdmin(req.user),
      },
      admin: {
        description:
          'If set, restricts under-18 player visibility strictly to these teams.',
      },
    },
    {
      name: 'creditBalance',
      type: 'number',
      min: 0,
      defaultValue: 1,
      access: {
        update: ({ req }) => isAdmin(req.user),
        create: ({ req }) => isAdmin(req.user),
      },
      admin: {
        description: 'One-off individual video analysis credits (exact integer balance).',
      },
    },
    { name: 'bio', type: 'textarea', admin: { description: "Shown under the author's articles." } },
    { name: 'avatar', type: 'upload', relationTo: 'media' },

    // Social accounts, shown as clickable badges in the author box
    {
      name: 'twitter',
      type: 'text',
      label: 'X (Twitter) handle',
      admin: { description: 'e.g. Kaskazini Intel (no @ needed)' },
      validate: (v: unknown) =>
        !String(v ?? '').trim() || TWITTER_RE.test(twitterHandle(v))
          ? true
          : 'Enter just the handle, e.g. kaskazini.',
    },
    {
      name: 'linkedin',
      type: 'text',
      label: 'LinkedIn link',
      admin: { description: 'Full link, e.g. https://www.linkedin.com/in/your-name' },
      validate: siteLink(['linkedin.com']),
    },
    {
      name: 'facebook',
      type: 'text',
      label: 'Facebook link',
      admin: {
        description: 'Full link to your profile or page, e.g. https://www.facebook.com/yourname',
      },
      validate: siteLink(['facebook.com', 'fb.com']),
    },
    {
      name: 'bluesky',
      type: 'text',
      label: 'Bluesky handle',
      admin: { description: 'e.g. yourname.bsky.social' },
      validate: (v: unknown) =>
        !String(v ?? '').trim() || BSKY_RE.test(blueskyHandle(v))
          ? true
          : 'Enter a handle such as yourname.bsky.social.',
    },
  ],
}
