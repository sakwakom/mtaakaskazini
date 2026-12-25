'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { apiFetch } from '@/lib/dataEngine/apiClient'
import { TIMING } from '@/lib/dataEngine/pitchGeometry'

export interface HubSport {
  id: string | number
  name: string
  slug: string
}
export interface HubTeam {
  id: string | number
  name: string
  sportId: string | number | null
  gender: 'men' | 'women' | null
}
export interface HubComp {
  id: string | number
  name: string
  sportId: string | number | null
  gender: 'men' | 'women' | 'mixed'
  enteredTeamIds: string[]
}
export interface HubAgentComp {
  id: string | number
  name: string
  sportId: string | number | null
  gender: 'men' | 'women' | 'mixed'
  approvalStatus: string
  autoPublishOnComplete?: boolean
  creditBalance?: number
  seatQuota?: number
}
export interface HubMatch {
  id: string | number
  label: string
  homeName: string
  awayName: string
  sportKind: 'football' | 'rugby'
  kickoff: string
  status: string
  taggingState?: string
  isSandbox?: boolean
  filmUrl?: string
  filmFormation?: string
  filmNotes?: string
  homeScore: number
  awayScore: number
  collectionMode: string
  liveSyncApproved: boolean
  approvalStatus: string
  globalMatchId: string | number | null
}
export interface HubInvite {
  id: string | number
  token: string
  roleToGrant: string
  teamName: string | null
  status: string
}

type NavTab = 'overview' | 'matches' | 'new' | 'film' | 'org' | 'review'

interface AdminUserRow {
  id: string | number
  name: string
  email: string
  agentTier: 'free' | 'pro' | 'enterprise'
  verifiedAgent: boolean
  creditBalance: number
  roles: string[]
}

function localDatetimeInputDefault(): string {
  const d = new Date()
  const offMs = d.getTimezoneOffset() * 60_000
  return new Date(d.getTime() - offMs).toISOString().slice(0, 16)
}

function defaultFormationForSport(sport: 'football' | 'rugby'): string {
  return sport === 'rugby' ? '15s-standard' : '4-2-3-1'
}

function isPendingReviewMatch(m: HubMatch): boolean {
  return !m.isSandbox && !m.liveSyncApproved && m.approvalStatus !== 'rejected'
}

export function CollectorHub({
  user,
  sports,
  teams,
  globalComps,
  agentComps,
  matches,
  invites,
  oversight,
}: {
  user: {
    id: string | number
    name: string
    isAgent: boolean
    isSuperAgent: boolean
    isIndividualAgent?: boolean
    isAdmin: boolean
    verifiedAgent: boolean
    tier: string
    creditBalance?: number
  } | null
  sports: HubSport[]
  teams: HubTeam[]
  globalComps: HubComp[]
  agentComps: HubAgentComp[]
  matches: HubMatch[]
  invites: HubInvite[]
  oversight: { overseenAgents: number; ownedComps: number }
}) {
  const router = useRouter()
  const [tab, setTab] = useState<NavTab>('overview')
  const [matchFilter, setMatchFilter] = useState<'all' | 'live' | 'pending' | 'approved' | 'training'>('all')
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const busy = busyKey !== null
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const clearFeedback = () => {
    setMsg('')
    setErr('')
  }

  // New Match state
  const [sportKind, setSportKind] = useState<'football' | 'rugby'>('football')
  const [compChoice, setCompChoice] = useState('')
  const [homeTeamId, setHomeTeamId] = useState('')
  const [awayTeamId, setAwayTeamId] = useState('')
  const [homeName, setHomeName] = useState('')
  const [awayName, setAwayName] = useState('')
  const [collectionMode, setCollectionMode] = useState<'single-agent' | 'dual-agent'>(
    'single-agent',
  )
  const [kickoff, setKickoff] = useState(() => localDatetimeInputDefault())
  const [globalMatchId, setGlobalMatchId] = useState('')

  // Tournaments & Invites state
  const [newCompName, setNewCompName] = useState('')
  const [newCompSeason, setNewCompSeason] = useState('2026/27')
  const [newCompGender, setNewCompGender] = useState<'men' | 'women' | 'mixed'>('men')
  const [invTeamName, setInvTeamName] = useState('')
  const [invEmail, setInvEmail] = useState('')
  const [invCompId, setInvCompId] = useState('')
  const [invScope, setInvScope] = useState<'all' | 'team' | 'selected-matches'>('all')
  const [invAllowedMatches, setInvAllowedMatches] = useState<string[]>([])
  const [createdInviteUrl, setCreatedInviteUrl] = useState('')
  const [copiedInv, setCopiedInv] = useState(false)
  const copyInvTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Sandbox & Video Film Slot state
  const [isSandboxMatch, setIsSandboxMatch] = useState(Boolean(user?.isIndividualAgent && !user?.isSuperAgent))
  const [filmMatchId, setFilmMatchId] = useState<string>(matches[0] ? String(matches[0].id) : 'new-sandbox')
  const [filmHomeName, setFilmHomeName] = useState('')
  const [filmAwayName, setFilmAwayName] = useState('')
  const [filmUrl, setFilmUrl] = useState(matches[0]?.filmUrl || '')
  const [filmFormation, setFilmFormation] = useState(
    matches[0]?.filmFormation || defaultFormationForSport(matches[0]?.sportKind ?? 'football'),
  )
  const [filmNotes, setFilmNotes] = useState(matches[0]?.filmNotes || '')
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({})

  // Admin User Tier & Credit Upgrade state
  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([])
  const [adminUserFilter, setAdminUserFilter] = useState('')
  const [adminUsersLoaded, setAdminUsersLoaded] = useState(false)
  const [userDrafts, setUserDrafts] = useState<
    Record<string, { agentTier: 'free' | 'pro' | 'enterprise'; verifiedAgent: boolean; creditDelta: string }>
  >({})

  useEffect(() => {
    return () => {
      if (copyInvTimerRef.current) clearTimeout(copyInvTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
    const host = window.location.hostname
    const isDevOrPreview =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('ais-dev-') ||
      host.endsWith('.run.app')
    if (isDevOrPreview) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {})
      if ('caches' in window) {
        caches
          .keys()
          .then((keys) =>
            Promise.all(keys.filter((k) => k.startsWith('ki-collect-')).map((k) => caches.delete(k))),
          )
          .catch(() => {})
      }
      return
    }
    navigator.serviceWorker
      .register('/sw-collect.js', { scope: '/', updateViaCache: 'none' })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (filmMatchId === 'new-sandbox') return
    const cur = matches.find((m) => String(m.id) === filmMatchId) ?? matches[0]
    if (!cur) return
    setFilmMatchId(String(cur.id))
    setFilmUrl(cur.filmUrl || '')
    setFilmFormation(cur.filmFormation || defaultFormationForSport(cur.sportKind))
    setFilmNotes(cur.filmNotes || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matches])

  const loadAdminUsers = useCallback(async () => {
    if (!user?.isAdmin) return
    const res = await apiFetch<{ users: AdminUserRow[] }>(
      '/api/data-engine/admin/upgrade-user',
      {},
      { onBusy: (b) => setBusyKey(b ? 'load-users' : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Could not load users.')
      return
    }
    const list = res.data?.users ?? []
    setAdminUsers(list)
    setAdminUsersLoaded(true)
    setUserDrafts((prev) => {
      const next = { ...prev }
      for (const u of list) {
        const k = String(u.id)
        if (!next[k]) {
          next[k] = {
            agentTier: u.agentTier,
            verifiedAgent: u.verifiedAgent,
            creditDelta: '',
          }
        }
      }
      return next
    })
  }, [user?.isAdmin])

  useEffect(() => {
    if (tab === 'review' && user?.isAdmin && !adminUsersLoaded) {
      loadAdminUsers()
    }
  }, [tab, user?.isAdmin, adminUsersLoaded, loadAdminUsers])

  const matchedSport =
    sports.find((s) =>
      sportKind === 'football' ? /^football/i.test(s.slug) : /rugby/i.test(s.slug),
    ) ?? sports[0]

  const [compType, compId] = compChoice.includes(':') ? compChoice.split(':') : ['', '']
  const pickedGlobalComp =
    compType === 'g' ? (globalComps.find((c) => String(c.id) === compId) ?? null) : null
  const pickedAgentComp =
    compType === 'a' ? (agentComps.find((c) => String(c.id) === compId) ?? null) : null

  const compGender = pickedGlobalComp?.gender || pickedAgentComp?.gender || null
  const lockedEntries = useMemo(
    () =>
      pickedGlobalComp && pickedGlobalComp.enteredTeamIds.length > 0
        ? new Set(pickedGlobalComp.enteredTeamIds)
        : null,
    [pickedGlobalComp],
  )

  const sportTeams = useMemo(() => {
    return teams.filter((t) => {
      if (matchedSport && t.sportId && String(t.sportId) !== String(matchedSport.id)) return false
      if (lockedEntries && !lockedEntries.has(String(t.id))) return false
      if (compGender && compGender !== 'mixed' && t.gender && t.gender !== compGender) return false
      return true
    })
  }, [compGender, lockedEntries, matchedSport, teams])

  const pickedHomeTeam = teams.find((t) => String(t.id) === homeTeamId) ?? null
  const awayTeamOptions = useMemo(() => {
    return sportTeams.filter((t) => {
      if (homeTeamId && String(t.id) === homeTeamId) return false
      if (pickedHomeTeam?.gender && t.gender && t.gender !== pickedHomeTeam.gender) return false
      return true
    })
  }, [homeTeamId, pickedHomeTeam, sportTeams])

  const stats = useMemo(() => {
    const official = matches.filter((m) => !m.isSandbox)
    const finished = official.filter((m) => m.status === 'finished')
    const live = official.filter((m) => m.status === 'live' || m.status === 'halftime')
    const pendingReview = official.filter(isPendingReviewMatch)
    const approved = official.filter((m) => m.liveSyncApproved || m.approvalStatus === 'approved')
    const totalGoalsFor = finished.reduce((s, m) => s + m.homeScore, 0)
    const totalGoalsAgainst = finished.reduce((s, m) => s + m.awayScore, 0)
    return {
      total: matches.length,
      liveCount: live.length,
      finishedCount: finished.length,
      pendingCount: pendingReview.length,
      approvedCount: approved.length,
      avgFor: finished.length ? (totalGoalsFor / finished.length).toFixed(2) : '0.00',
      avgAgainst: finished.length ? (totalGoalsAgainst / finished.length).toFixed(2) : '0.00',
    }
  }, [matches])

  const shownMatches = useMemo(() => {
    if (matchFilter === 'live')
      return matches.filter((m) => !m.isSandbox && (m.status === 'live' || m.status === 'halftime'))
    if (matchFilter === 'pending') return matches.filter(isPendingReviewMatch)
    if (matchFilter === 'approved') return matches.filter((m) => !m.isSandbox && m.liveSyncApproved)
    if (matchFilter === 'training') return matches.filter((m) => Boolean(m.isSandbox))
    return matches
  }, [matchFilter, matches])

  const reviewMatches = useMemo(
    () => matches.filter(isPendingReviewMatch),
    [matches],
  )
  const reviewComps = useMemo(
    () =>
      agentComps.filter((c) => c.approvalStatus !== 'approved' && c.approvalStatus !== 'rejected'),
    [agentComps],
  )

  async function activateAgent(mode: 'team' | 'individual' = 'team') {
    if (busyKey) return
    clearFeedback()
    const res = await apiFetch(
      '/api/data-engine/onboard',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      },
      { onBusy: (b) => setBusyKey(b ? 'activate' : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Failed to activate collector account.')
      return
    }
    router.refresh()
  }

  async function createMatch(e: React.FormEvent) {
    e.preventDefault()
    if (busyKey) return
    clearFeedback()
    if (!matchedSport) {
      setErr('No Football or Rugby sport record found.')
      return
    }
    const pickedHome = teams.find((t) => String(t.id) === homeTeamId)
    const pickedAway = teams.find((t) => String(t.id) === awayTeamId)

    if (lockedEntries && (!pickedHome || !pickedAway)) {
      setErr(
        'This competition locks entries: pick both Home and Away teams from the competition list.',
      )
      return
    }
    if (pickedHome && pickedAway && String(pickedHome.id) === String(pickedAway.id)) {
      setErr('Home and Away cannot be the same team.')
      return
    }
    if (pickedHome?.gender && pickedAway?.gender && pickedHome.gender !== pickedAway.gender) {
      setErr('Cannot create a match between teams of different genders.')
      return
    }

    const finalHome = pickedHome?.name || homeName.trim()
    const finalAway = pickedAway?.name || awayName.trim()
    if (!finalHome || !finalAway) {
      setErr('Pick or enter both Home and Away teams.')
      return
    }

    const res = await apiFetch(
      '/api/data-engine/matches',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sport: matchedSport.id,
          sportKind,
          kickoff: new Date(kickoff).toISOString(),
          homeTeam: pickedHome?.id || undefined,
          awayTeam: pickedAway?.id || undefined,
          homeName: finalHome,
          awayName: finalAway,
          isSandbox: isSandboxMatch,
          competition: !isSandboxMatch && compType === 'g' ? compId : undefined,
          agentCompetition: !isSandboxMatch && compType === 'a' ? compId : undefined,
          globalMatch: !isSandboxMatch ? globalMatchId.trim() || undefined : undefined,
          collectionMode: isSandboxMatch ? 'single-agent' : collectionMode,
        }),
      },
      { onBusy: (b) => setBusyKey(b ? 'create-match' : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Could not create match.')
      return
    }
    router.push(isSandboxMatch ? `/agent/${res.data.match.id}/film` : `/agent/${res.data.match.id}`)
  }

  async function saveAndOpenFilm() {
    if (busyKey) return
    clearFeedback()
    if (filmMatchId === 'new-sandbox') {
      if (!matchedSport) {
        setErr('No Football or Rugby sport record found.')
        return
      }
      const h = filmHomeName.trim() || 'Home Side'
      const a = filmAwayName.trim() || 'Away Side'
      const res = await apiFetch(
        '/api/data-engine/matches',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sport: matchedSport.id,
            sportKind,
            kickoff: new Date().toISOString(),
            homeName: h,
            awayName: a,
            isSandbox: true,
            filmUrl: filmUrl.trim() || undefined,
            filmFormation,
            filmNotes: filmNotes.trim() || undefined,
          }),
        },
        { onBusy: (b) => setBusyKey(b ? 'save-film' : null) },
      )
      if (!res.ok) {
        setErr(res.error || 'Could not create video analysis match.')
        return
      }
      router.push(`/agent/${res.data.match.id}/film`)
      return
    }

    const res = await apiFetch(
      `/api/data-engine/matches/${filmMatchId}/state`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filmUrl: filmUrl.trim(),
          filmFormation,
          filmNotes: filmNotes.trim(),
          taggingState: 'tagging',
        }),
      },
      { onBusy: (b) => setBusyKey(b ? 'save-film' : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Could not save film metadata.')
      return
    }
    router.push(`/agent/${filmMatchId}/film`)
  }

  async function submitMatchForReview(id: string | number) {
    if (busyKey) return
    clearFeedback()
    const res = await apiFetch(
      `/api/data-engine/matches/${id}/state`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvalStatus: 'pending_review' }),
      },
      { onBusy: (b) => setBusyKey(b ? `submit:${id}` : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Could not submit match for review.')
      return
    }
    setMsg('Match submitted for editor/admin review.')
    router.refresh()
  }

  async function approveMatch(id: string | number) {
    if (busyKey) return
    clearFeedback()
    const res = await apiFetch(
      `/api/data-engine/matches/${id}/approve`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          liveSyncApproved: true,
          reviewNote: reviewNotes[`m:${id}`]?.trim() || undefined,
        }),
      },
      { onBusy: (b) => setBusyKey(b ? `approve-m:${id}` : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Approval failed.')
      return
    }
    setMsg(`Approved & synced to Global Match #${res.data?.promotedMatchId ?? "pending"}`)
    router.refresh()
  }

  async function rejectMatch(id: string | number) {
    if (busyKey) return
    clearFeedback()
    const res = await apiFetch(
      `/api/data-engine/matches/${id}/approve`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reject',
          reviewNote: reviewNotes[`m:${id}`]?.trim() || undefined,
        }),
      },
      { onBusy: (b) => setBusyKey(b ? `reject-m:${id}` : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Rejection failed.')
      return
    }
    setMsg('Match marked as rejected.')
    router.refresh()
  }

  async function reviewComp(id: string | number, action: 'approve' | 'reject') {
    if (busyKey) return
    clearFeedback()
    const res = await apiFetch(
      `/api/data-engine/competitions/${id}/approve`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          reviewNote: reviewNotes[`c:${id}`]?.trim() || undefined,
        }),
      },
      { onBusy: (b) => setBusyKey(b ? `comp:${action}:${id}` : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Competition review failed.')
      return
    }
    setMsg(
      action === 'approve'
        ? `Approved tournament -> Global Competition #${res.data?.promotedCompetitionId ?? "pending"}`
        : 'Tournament marked as rejected.',
    )
    router.refresh()
  }

  async function createCompetition(e: React.FormEvent) {
    e.preventDefault()
    if (busyKey || !matchedSport) return
    clearFeedback()
    const res = await apiFetch(
      '/api/data-engine/competitions',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCompName.trim(),
          sport: matchedSport.id,
          season: newCompSeason.trim(),
          gender: newCompGender,
        }),
      },
      { onBusy: (b) => setBusyKey(b ? 'create-comp' : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Could not create tournament.')
      return
    }
    setNewCompName('')
    setMsg(`Created tournament "${res.data.competition.name}".`)
    router.refresh()
  }

  async function createInvite(e: React.FormEvent) {
    e.preventDefault()
    if (busyKey) return
    clearFeedback()
    setCreatedInviteUrl('')
    const res = await apiFetch(
      '/api/data-engine/invites',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamName: invTeamName.trim() || undefined,
          invitedEmail: invEmail.trim() || undefined,
          agentCompetition: invCompId || undefined,
          accessScope: invScope,
          allowedMatches: invScope === 'selected-matches' ? invAllowedMatches : undefined,
        }),
      },
      { onBusy: (b) => setBusyKey(b ? 'create-invite' : null) },
    )
    if (!res.ok) {
      setErr(res.error || 'Could not create invite.')
      return
    }
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}${res.data.invitePath}`
        : res.data.invitePath
    setCreatedInviteUrl(url)
    setInvTeamName('')
    setInvEmail('')
    setInvCompId('')
    setInvScope('all')
    setInvAllowedMatches([])
    setCopiedInv(false)
    setMsg('Invite link generated.')
    router.refresh()
  }

  async function saveAdminUserUpgrade(u: AdminUserRow) {
    if (busyKey) return
    clearFeedback()
    const draft = userDrafts[String(u.id)] ?? {
      agentTier: u.agentTier,
      verifiedAgent: u.verifiedAgent,
      creditDelta: '',
    }
    const rawDelta = draft.creditDelta.trim()
    let creditDelta = 0
    if (rawDelta !== '') {
      const parsed = Number(rawDelta)
      if (!Number.isInteger(parsed)) {
        setErr('Credit delta must be a whole integer (e.g. 5 or -1).')
        return
      }
      creditDelta = parsed
    }

    const res = await apiFetch<{
      updated: boolean
      userId: string | number
      agentTier: 'free' | 'pro' | 'enterprise'
      verifiedAgent: boolean
      creditBalance: number
    }>(
      '/api/data-engine/admin/upgrade-user',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: u.id,
          agentTier: draft.agentTier,
          verifiedAgent: draft.verifiedAgent,
          creditDelta,
        }),
      },
      { onBusy: (b) => setBusyKey(b ? `upgrade:${u.id}` : null) },
    )
    if (!res.ok || !res.data) {
      setErr(res.error || 'Could not update user.')
      return
    }
    const updated = res.data
    setAdminUsers((prev) =>
      prev.map((row) =>
        String(row.id) === String(u.id)
          ? {
              ...row,
              agentTier: updated.agentTier,
              verifiedAgent: updated.verifiedAgent,
              creditBalance: updated.creditBalance,
            }
          : row,
      ),
    )
    setUserDrafts((prev) => ({
      ...prev,
      [String(u.id)]: {
        agentTier: updated.agentTier,
        verifiedAgent: updated.verifiedAgent,
        creditDelta: '',
      },
    }))
    setMsg(
      `Updated ${u.name}: tier=${updated.agentTier}, verified=${updated.verifiedAgent ? 'yes' : 'no'}, credits=${updated.creditBalance}`,
    )
    if (String(u.id) === String(user?.id)) router.refresh()
  }

  const cardCls = 'rounded-sm border border-white/15 bg-[#0a0f0c] text-white'
  const inputCls =
    'w-full rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#83c68e] focus:outline-none'

  // Solid Lime CTA (Rule 1: 44px, Rule 3: Primary, Rule 5: Focus ring)
  const btnPrimary =
    'btn-cta inline-flex min-h-[44px] items-center justify-center rounded-sm bg-[#83c68e] px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] transition-colors hover:opacity-90 disabled:opacity-50'

  // Secondary Action (visible dark-green pill with white text; lime hover; blue active)
  const btnForest =
    'inline-flex min-h-[44px] items-center justify-center rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-4 py-2.5 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e] hover:bg-[#83c68e] hover:text-[#101a14] disabled:opacity-50'

  // Text Link CTA
  const linkCTA =
    'inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#83c68e] hover:underline transition-all'

  if (!user) {
    return (
      <div className={`${cardCls} p-6`}>
        <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
          Zero-Barrier Onboarding
        </p>
        <h2 className="headline mt-1 text-3xl text-white">Sign in to open the Agent Workspace</h2>
        <p className="mt-2 text-sm text-white/60">
          Log in or create a free account to collect Match Stats, Do Analysis on team/player
          insights.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/login?next=/agent" className={btnPrimary}>
            Log in
          </Link>
          <Link href="/signup" className={btnForest}>
            Create account
          </Link>
        </div>
      </div>
    )
  }

  if (!user.isAgent) {
    return (
      <div className={`${cardCls} p-6`}>
        <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
          Instant Agent Onboarding
        </p>
        <h2 className="headline mt-1 text-3xl text-white">Activate your Agent profile</h2>
        <p className="mt-2 text-sm text-white/60">
          Signed in as <strong className="text-white">{user.name}</strong>. Activate your agent role
          to create fixtures, tag live events, and view your stats dashboard.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={() => activateAgent('team')} disabled={busy} className={btnPrimary}>
            {busy ? 'Activating...' : 'Activate Team Agent Account'}
          </button>
          <button type="button" onClick={() => activateAgent('individual')} disabled={busy} className={btnForest}>
            Activate Solo Video Sandbox
          </button>
        </div>
        {err && (
          <p className="mt-3 font-mono text-xs uppercase tracking-widest text-red-400">{err}</p>
        )}
      </div>
    )
  }

  const scopeLabel = user.isAdmin
    ? 'Admin View (All Platform Data)'
    : user.isSuperAgent
      ? `Super Agent (${oversight.overseenAgents} overseen agent${oversight.overseenAgents === 1 ? '' : 's'})`
      : 'Team Agent Workspace'

  return (
    <div className="collect-page grid gap-6 lg:grid-cols-[240px_1fr]">
      {/* LEFT WORKSPACE SIDEBAR */}
      <aside className="flex flex-col justify-between rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
        <div className="space-y-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#83c68e]">
              Kaskazini Engine
            </p>
            <h1 className="headline mt-0.5 text-3xl text-white">Agent Desk</h1>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-white/60">
              {scopeLabel}
            </p>
          </div>

          <nav role="tablist" aria-label="Agent Workspace" className="flex flex-wrap gap-1.5 lg:flex-col">
            {[
              { id: 'overview' as const, label: 'Overview' },
              { id: 'matches' as const, label: `Matches & Tagger (${matches.length})` },
              { id: 'new' as const, label: '+ New Fixture' },
              { id: 'film' as const, label: 'Upload Film (Video)' },
              ...(user.isSuperAgent ? [{ id: 'org' as const, label: 'Leagues & Invites' }] : []),
              ...(user.isAdmin
                ? [
                    {
                      id: 'review' as const,
                      label: `Review Queue (${reviewMatches.length + reviewComps.length})`,
                    },
                  ]
                : []),
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`w-auto rounded-sm px-3 py-2 text-left font-mono text-xs uppercase tracking-widest transition-colors lg:w-full ${
                  tab === item.id
                    ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="my-2 hidden border-t border-white/15 lg:block" />

            <Link
              href="/agent/analytics"
              className={`${linkCTA} px-3 py-2 rounded-sm hover:bg-white/5`}
            >
              Season &amp; Set-Piece Stats &rarr;
            </Link>
            <Link
              href="/agent/players"
              className={`${linkCTA} px-3 py-2 rounded-sm hover:bg-white/5`}
            >
              Player Profiles &rarr;
            </Link>
            <Link
              href="/agent/visuals"
              className={`${linkCTA} px-3 py-2 rounded-sm hover:bg-white/5`}
            >
              Visuals &amp; Share Cards &rarr;
            </Link>
          </nav>
        </div>

        <div className="mt-6 space-y-2 border-t border-white/15 pt-4">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-sm bg-[#83c68e] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#101a14]">
              Tier: {user.tier}
            </span>
            <span className="rounded-sm border border-white/20 bg-[#101a14] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-white/80">
              Credits: {user.creditBalance ?? 1}
            </span>
            {user.verifiedAgent && (
              <span className="rounded-sm border border-[#83c68e]/40 bg-[#83c68e]/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#83c68e]">
                Verified Live
              </span>
            )}
          </div>
          <p className="truncate font-mono text-xs text-white/60">{user.name}</p>
        </div>
      </aside>

      {/* MAIN WORKSPACE CANVAS */}
      <main className="min-w-0 space-y-6">
        {msg && (
          <p role="status" className="rounded-sm border border-[#83c68e]/40 bg-[#83c68e]/15 p-3 font-mono text-xs uppercase tracking-widest text-[#83c68e]">
            {msg}
          </p>
        )}
        {err && (
          <p role="alert" className="rounded-sm border border-red-400/40 bg-red-500/15 p-3 font-mono text-xs uppercase tracking-widest text-red-300">
            {err}
          </p>
        )}

        {/* TAB: OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-5 text-white">
                <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Workspace Summary
                </p>
                <h2 className="headline mt-1 text-3xl text-white">
                  {matches[0] ? `Latest: ${matches[0].label}` : 'Ready to collect your first game'}
                </h2>
                <p className="mt-1 font-mono text-sm text-white/80">
                  {matches[0]
                    ? `${matches[0].homeScore} - ${matches[0].awayScore} (${matches[0].status}) · ${matches[0].sportKind.toUpperCase()}`
                    : 'Create a fixture or open the offline stadium tagger.'}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {matches[0] && (
                    <>
                      <Link href={`/agent/${matches[0].id}`} className={btnPrimary}>
                        Open Pitch Tagger
                      </Link>
                      <Link href={`/agent/${matches[0].id}/film`} className={btnForest}>
                        Open Film Room
                      </Link>
                    </>
                  )}
                  <button type="button" onClick={() => setTab('new')} className={btnForest}>
                    + New Match
                  </button>
                  <button type="button" onClick={() => setTab('film')} className={btnForest}>
                    Upload Film / Training
                  </button>
                </div>
              </div>

              <div className={`${cardCls} p-5`}>
                <p className="font-mono text-xs uppercase tracking-widest text-white/60">
                  Agent Desk
                </p>
                <div className="mt-3 space-y-2.5 text-sm">
                  <div className="flex justify-between border-b border-white/10 pb-1.5">
                    <span className="text-white/75">Matches Tracked</span>
                    <strong className="font-mono tabular-nums text-white">{stats.total}</strong>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-1.5">
                    <span className="text-white/75">Live Right Now</span>
                    <strong className="font-mono tabular-nums text-[#83c68e]">
                      {stats.liveCount}
                    </strong>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-1.5">
                    <span className="text-white/75">Approved / Public</span>
                    <strong className="font-mono tabular-nums text-white">
                      {stats.approvedCount}
                    </strong>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-1.5">
                    <span className="text-white/75">Awaiting Review</span>
                    <strong className="font-mono tabular-nums text-amber-300">
                      {stats.pendingCount}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/75">With the Crew (Active)</span>
                    <strong className="font-mono tabular-nums text-[#83c68e]">
                      {matches.filter((m) => m.taggingState === 'tagging' || m.taggingState === 'in_review').length}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { k: 'Completed Games', v: String(stats.finishedCount) },
                { k: 'Avg Home Score', v: stats.avgFor },
                { k: 'Avg Away Score', v: stats.avgAgainst },
                { k: 'Private Leagues', v: String(agentComps.length) },
              ].map((kpi) => (
                <div key={kpi.k} className={`${cardCls} p-4`}>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">
                    {kpi.k}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
                    {kpi.v}
                  </p>
                </div>
              ))}
            </div>

            {/* Recent Fixtures List */}
            <div className={`${cardCls} p-5`}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="headline text-2xl text-white">Recent Fixtures</h3>
                <button type="button" onClick={() => setTab('matches')} className={linkCTA}>
                  View all &rarr;
                </button>
              </div>
              {!matches.length ? (
                <p className="text-sm text-white/60">
                  No matches yet. Click <strong className="text-white">+ New Match</strong> to start
                  collecting.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {matches.slice(0, 6).map((m) => (
                    <div
                      key={String(m.id)}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-white">{m.label}</p>
                          {m.isSandbox && (
                            <span className="rounded-sm border border-amber-400/50 bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                              Training
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-xs text-white/60">
                          {m.sportKind.toUpperCase()} · {m.homeScore}-{m.awayScore} ({m.status}) ·{' '}
                          {m.liveSyncApproved ? 'LIVE PUBLIC' : m.isSandbox ? 'TRAINING ONLY' : m.approvalStatus}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/agent/${m.id}`} className={btnPrimary}>
                          Tagger
                        </Link>
                        <Link href={`/agent/${m.id}/film`} className={btnForest}>
                          Film Room
                        </Link>
                        <Link href={`/agent/${m.id}/report`} className={btnForest}>
                          Report
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: MATCHES & TAGGER */}
        {tab === 'matches' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(['all', 'live', 'pending', 'approved', 'training'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setMatchFilter(f)}
                  className={`rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest transition-colors ${
                    matchFilter === f
                      ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                      : 'border border-white/20 bg-[#0a0f0c] text-white/75 hover:border-[#83c68e] hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {shownMatches.map((m) => (
                <div key={String(m.id)} className={`${cardCls} p-5`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-white/60">
                      {m.sportKind} · {m.collectionMode}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {m.isSandbox && (
                        <span className="rounded-sm border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                          Training
                        </span>
                      )}
                      <span
                        className={`rounded-sm px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest ${
                          m.liveSyncApproved
                            ? 'border border-[#83c68e]/40 bg-[#83c68e]/15 text-[#83c68e]'
                            : 'bg-white/10 text-white/75'
                        }`}
                      >
                        {m.liveSyncApproved ? 'Live Approved' : m.isSandbox ? 'Training Only' : m.approvalStatus}
                      </span>
                    </div>
                  </div>
                  <h3 className="headline mt-2 text-2xl">{m.label}</h3>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                    {m.homeScore} - {m.awayScore}{' '}
                    <span className="ml-2 font-mono text-xs uppercase tracking-widest text-white/60">
                      ({m.status})
                    </span>
                  </p>
                  <p className="mt-1 font-mono text-xs tabular-nums text-white/60">
                    {new Date(m.kickoff).toLocaleString('en-KE', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/agent/${m.id}`} className={btnPrimary}>
                      Open Pitch Tagger
                    </Link>
                    <Link href={`/agent/${m.id}/film`} className={btnForest}>
                      Film Room
                    </Link>
                    <Link href={`/agent/${m.id}/report`} className={btnForest}>
                      Report / PDF
                    </Link>
                    {!m.isSandbox && m.approvalStatus === 'draft' && !m.liveSyncApproved && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => submitMatchForReview(m.id)}
                        className={btnForest}
                      >
                        Submit for Review
                      </button>
                    )}
                    {user.isAdmin && !m.isSandbox && !m.liveSyncApproved && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => approveMatch(m.id)}
                        className={btnPrimary}
                      >
                        Approve &amp; Push Live
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: NEW MATCH */}
        {tab === 'new' && (
          <form onSubmit={createMatch} className={`${cardCls} p-6`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="headline text-3xl text-white">Create Collector Fixture</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setIsSandboxMatch(false)}
                  className={!isSandboxMatch ? btnPrimary : btnForest}
                >
                  League / Club Match
                </button>
                <button
                  type="button"
                  onClick={() => setIsSandboxMatch(true)}
                  className={isSandboxMatch ? btnPrimary : btnForest}
                >
                  + New Training Match
                </button>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Sport
                </label>
                <select
                  value={sportKind}
                  onChange={(e) => {
                    const nextSport = e.target.value as 'football' | 'rugby'
                    setSportKind(nextSport)
                    setCompChoice('')
                    setHomeTeamId('')
                    setAwayTeamId('')
                    if (filmMatchId === 'new-sandbox') {
                      setFilmFormation(defaultFormationForSport(nextSport))
                    }
                  }}
                  className={inputCls}
                >
                  <option value="football">Football</option>
                  <option value="rugby">Rugby</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Collection Mode
                </label>
                <select
                  value={isSandboxMatch ? 'single-agent' : collectionMode}
                  disabled={isSandboxMatch}
                  onChange={(e) => setCollectionMode(e.target.value as any)}
                  className={`${inputCls} disabled:opacity-50`}
                >
                  <option value="single-agent">Single Agent (one device logs both sides)</option>
                  <option value="dual-agent">Dual Agent (Home + Away live prompts)</option>
                </select>
              </div>

              {!isSandboxMatch ? (
              <div className="md:col-span-2">
                <label className="mb-1 block font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Competition (optional)
                </label>
                <select
                  value={compChoice}
                  onChange={(e) => {
                    setCompChoice(e.target.value)
                    setHomeTeamId('')
                    setAwayTeamId('')
                  }}
                  className={inputCls}
                >
                  <option value="">-- Friendly / Standalone --</option>
                  {agentComps
                    .filter(
                      (c) =>
                        !matchedSport ||
                        !c.sportId ||
                        String(c.sportId) === String(matchedSport.id),
                    )
                    .map((c) => (
                      <option key={`a:${c.id}`} value={`a:${c.id}`}>
                        [Private] {c.name}
                      </option>
                    ))}
                  {globalComps
                    .filter(
                      (c) =>
                        !matchedSport ||
                        !c.sportId ||
                        String(c.sportId) === String(matchedSport.id),
                    )
                    .map((c) => (
                      <option key={`g:${c.id}`} value={`g:${c.id}`}>
                        {c.name}{' '}
                        {c.enteredTeamIds.length
                          ? `(${c.enteredTeamIds.length} entered teams)`
                          : ''}
                      </option>
                    ))}
                </select>
                {lockedEntries && (
                  <p className="mt-1.5 font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                    Showing only the {sportTeams.length} team(s) entered in {pickedGlobalComp?.name}
                    . Non-entered teams are blocked.
                  </p>
                )}
              </div>
              ) : (
                <p className="md:col-span-2 rounded-sm border border-[#83c68e]/30 bg-[#101a14] px-3 py-2 font-mono text-xs text-[#83c68e]">
                  Training Match opens directly in single-agent Film Room mode without league binding and is excluded from the official review queue.
                </p>
              )}

              <div>
                <label className="mb-1 block font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Home Team
                </label>
                <select
                  value={homeTeamId}
                  onChange={(e) => {
                    setHomeTeamId(e.target.value)
                    const nextHome = teams.find((t) => String(t.id) === e.target.value)
                    const curAway = teams.find((t) => String(t.id) === awayTeamId)
                    if (
                      awayTeamId === e.target.value ||
                      (nextHome?.gender && curAway?.gender && nextHome.gender !== curAway.gender)
                    ) {
                      setAwayTeamId('')
                    }
                  }}
                  className={inputCls}
                >
                  <option value="">
                    {lockedEntries
                      ? '-- Pick entered Home team --'
                      : '-- Grassroots / custom name --'}
                  </option>
                  {sportTeams.map((t) => (
                    <option key={String(t.id)} value={String(t.id)}>
                      {t.name} {t.gender ? `(${t.gender})` : ''}
                    </option>
                  ))}
                </select>
                {!lockedEntries && (
                  <input
                    value={homeName}
                    onChange={(e) => setHomeName(e.target.value)}
                    placeholder="Or type Home Team name"
                    className={`${inputCls} mt-2`}
                  />
                )}
              </div>

              <div>
                <label className="mb-1 block font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Away Team (same gender only)
                </label>
                <select
                  value={awayTeamId}
                  onChange={(e) => setAwayTeamId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">
                    {lockedEntries
                      ? '-- Pick entered Away team --'
                      : '-- Grassroots / custom name --'}
                  </option>
                  {awayTeamOptions.map((t) => (
                    <option key={String(t.id)} value={String(t.id)}>
                      {t.name} {t.gender ? `(${t.gender})` : ''}
                    </option>
                  ))}
                </select>
                {!lockedEntries && (
                  <input
                    value={awayName}
                    onChange={(e) => setAwayName(e.target.value)}
                    placeholder="Or type Away Team name"
                    className={`${inputCls} mt-2`}
                  />
                )}
              </div>

              <div>
                <label className="mb-1 block font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Kickoff
                </label>
                <input
                  type="datetime-local"
                  value={kickoff}
                  onChange={(e) => setKickoff(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>

              {user.isAdmin && (
                <div>
                  <label className="mb-1 block font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                    Global Match ID (optional, for live sync)
                  </label>
                  <input
                    value={globalMatchId}
                    onChange={(e) => setGlobalMatchId(e.target.value)}
                    placeholder="Existing Global Match ID"
                    className={inputCls}
                  />
                </div>
              )}
            </div>
            <button
              type="submit"
              aria-busy={busy}
              disabled={busy || (!homeTeamId && !homeName.trim()) || (!awayTeamId && !awayName.trim())}
              className={`${btnPrimary} mt-5 w-full sm:w-auto sm:min-w-[230px]`}
            >
              <span>{busy ? 'Creating...' : 'Create & Open Pitch Tagger'}</span>
            </button>
            {((!homeTeamId && !homeName.trim()) || (!awayTeamId && !awayName.trim())) && (
              <p className="btn-reason">Pick or type both Home and Away team names to create this fixture.</p>
            )}
          </form>
        )}

        {/* TAB: UPLOAD FILM */}
        {tab === 'film' && (
          <div className={`${cardCls} p-6`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Film Room &amp; Training Ready
                </p>
                <h2 className="headline text-3xl text-white">Drop Off a Match (Video Analysis)</h2>
              </div>
              <span className="rounded-sm bg-[#83c68e] px-3 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14]">
                Local MP4 or Stream Link
              </span>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-3">
                <p className="font-mono text-xs uppercase tracking-widest text-white/60">
                  1. Match &amp; Film Source
                </p>
                <select
                  value={filmMatchId}
                  onChange={(e) => {
                    const val = e.target.value
                    setFilmMatchId(val)
                    if (val === 'new-sandbox') {
                      setFilmUrl('')
                      setFilmFormation(defaultFormationForSport(sportKind))
                      setFilmNotes('')
                      return
                    }
                    const m = matches.find((x) => String(x.id) === val)
                    if (m) {
                      setFilmUrl(m.filmUrl || '')
                      setFilmFormation(m.filmFormation || defaultFormationForSport(m.sportKind))
                      setFilmNotes(m.filmNotes || '')
                    }
                  }}
                  className={inputCls}
                >
                  <option value="new-sandbox">+ New Training Match</option>
                  {matches.map((m) => (
                    <option key={String(m.id)} value={String(m.id)}>
                      {m.label} ({m.sportKind})
                    </option>
                  ))}
                </select>
                {filmMatchId === 'new-sandbox' && (
                  <div className="space-y-2">
                    <select
                      value={sportKind}
                      onChange={(e) => {
                        const nextSport = e.target.value as 'football' | 'rugby'
                        setSportKind(nextSport)
                        setFilmFormation(defaultFormationForSport(nextSport))
                      }}
                      className={inputCls}
                    >
                      <option value="football">Football</option>
                      <option value="rugby">Rugby</option>
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={filmHomeName}
                        onChange={(e) => setFilmHomeName(e.target.value)}
                        placeholder="Home team"
                        className={inputCls}
                      />
                      <input
                        value={filmAwayName}
                        onChange={(e) => setFilmAwayName(e.target.value)}
                        placeholder="Away team"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
                <input
                  value={filmUrl}
                  onChange={(e) => setFilmUrl(e.target.value)}
                  placeholder="Optional YouTube, Veo, or MP4 link (or drop local file in Film Room)"
                  className={inputCls}
                />
                <p className="text-xs text-white/60">
                  Local MP4/MOV files stay on your device via URL.createObjectURL with zero upload delay.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-xs uppercase tracking-widest text-white/60">
                    2. Formation
                  </p>
                  <select
                    value={filmFormation}
                    onChange={(e) => setFilmFormation(e.target.value)}
                    className="rounded-sm border border-white/20 bg-[#101a14] px-2 py-1 text-xs text-white focus:border-[#83c68e] focus:outline-none"
                  >
                    <option value="4-2-3-1">4-2-3-1</option>
                    <option value="4-3-3">4-3-3</option>
                    <option value="4-4-2">4-4-2</option>
                    <option value="3-5-2">3-5-2</option>
                    <option value="15s-standard">Rugby 15s</option>
                  </select>
                </div>
                <div className="flex h-52 flex-col items-center justify-between rounded-sm border border-white/20 bg-[#101a14] p-4 text-white">
                  <span className="rounded-sm border border-white/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-white/75">
                    ATTACK
                  </span>
                  <span className="font-mono text-sm text-[#83c68e]">
                    {filmFormation} Tactical Shape
                  </span>
                  <span className="rounded-sm border border-white/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-white/75">
                    GK / 22m
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <p className="font-mono text-xs uppercase tracking-widest text-white/60">
                  3. Notes for Tagger
                </p>
                <textarea
                  rows={5}
                  value={filmNotes}
                  onChange={(e) => setFilmNotes(e.target.value)}
                  placeholder="Where the camera stood, kit colours, half-time side swap..."
                  className={inputCls}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveAndOpenFilm}
                  className={btnPrimary}
                >
                  {busy ? 'Saving...' : 'Save & Open Film Room'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: LEAGUES & INVITES */}
        {tab === 'org' && user.isSuperAgent && (
          <div className="grid gap-6 md:grid-cols-2">
            <form onSubmit={createCompetition} className={`${cardCls} p-5`}>
              <h2 className="headline mb-2 text-2xl text-white">New Private Tournament</h2>
              <p className="mb-4 text-xs text-white/60">
                Appears under &ldquo;Other leagues&rdquo; on Livescores once approved by an admin.
              </p>
              <input
                value={newCompName}
                onChange={(e) => setNewCompName(e.target.value)}
                placeholder="Tournament name (e.g. Kaskazini 7s)"
                required
                className={`${inputCls} mb-3`}
              />
              <div className="mb-3 grid grid-cols-2 gap-2">
                <input
                  value={newCompSeason}
                  onChange={(e) => setNewCompSeason(e.target.value)}
                  placeholder="Season (e.g. 2026/27)"
                  className={inputCls}
                />
                <select
                  value={newCompGender}
                  onChange={(e) => setNewCompGender(e.target.value as any)}
                  className={inputCls}
                >
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
              <button type="submit" disabled={busy} className={btnForest}>
                Create Tournament
              </button>
            </form>

            <form onSubmit={createInvite} className={`${cardCls} p-5`}>
              <h2 className="headline mb-2 text-2xl text-white">Invite Team Agent</h2>
              <p className="mb-4 text-xs text-white/60">
                Generate a link for a collector to join your team or competition.
              </p>
              <input
                value={invTeamName}
                onChange={(e) => setInvTeamName(e.target.value)}
                placeholder="Team name (optional)"
                className={`${inputCls} mb-3`}
              />
              <input
                type="email"
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                placeholder="Restrict to email (optional)"
                className={`${inputCls} mb-3`}
              />
              <select
                value={invCompId}
                onChange={(e) => setInvCompId(e.target.value)}
                className={`${inputCls} mb-3`}
              >
                <option value="">-- Any tournament --</option>
                {agentComps.map((c) => (
                  <option key={String(c.id)} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={invScope}
                onChange={(e) => setInvScope(e.target.value as any)}
                className={`${inputCls} mb-3`}
              >
                <option value="all">Access: All Competition Videos</option>
                <option value="team">Access: Team Videos Only</option>
                <option value="selected-matches">Access: Selected Videos Only</option>
              </select>
              {invScope === 'selected-matches' && matches.length > 0 && (
                <div className="mb-3 max-h-32 space-y-1 overflow-y-auto rounded-sm border border-white/15 bg-[#101a14] p-2 text-xs">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#83c68e]">
                    Restrict to specific match videos:
                  </p>
                  {matches.map((m) => (
                    <label key={String(m.id)} className="flex items-center gap-2 text-white/85">
                      <input
                        type="checkbox"
                        checked={invAllowedMatches.includes(String(m.id))}
                        onChange={(e) => {
                          const sid = String(m.id)
                          setInvAllowedMatches((prev) =>
                            e.target.checked ? [...prev, sid] : prev.filter((x) => x !== sid),
                          )
                        }}
                      />
                      <span>{m.label}</span>
                    </label>
                  ))}
                </div>
              )}
              <button type="submit" disabled={busy} className={btnPrimary}>
                Generate Invite Link
              </button>

              {createdInviteUrl && (
                <div className="mt-4 rounded-sm border border-[#83c68e]/40 bg-[#83c68e]/10 p-3">
                  <p className="mb-1 font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                    Share this link
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      readOnly
                      value={createdInviteUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className={`${inputCls} min-w-0 flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard
                          ?.writeText(createdInviteUrl)
                          .then(() => {
                            setCopiedInv(true)
                            if (copyInvTimerRef.current) clearTimeout(copyInvTimerRef.current)
                            copyInvTimerRef.current = setTimeout(() => setCopiedInv(false), TIMING.COPY_FLASH_MS)
                          })
                          .catch(() => {
                            setErr('Clipboard access denied - copy the invite link manually.')
                          })
                      }}
                      className={btnPrimary}
                    >
                      {copiedInv ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}

              {invites.length > 0 && (
                <div className="mt-4 border-t border-white/15 pt-3">
                  <p className="mb-2 font-mono text-xs uppercase tracking-widest text-white/60">
                    Recent Invites
                  </p>
                  <ul className="space-y-1 text-xs text-white/80">
                    {invites.slice(0, 6).map((inv) => (
                      <li key={String(inv.id)} className="flex justify-between font-mono">
                        <span>{inv.teamName || inv.roleToGrant}</span>
                        <span
                          className={inv.status === 'accepted' ? 'text-[#83c68e]' : 'text-white/60'}
                        >
                          {inv.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </form>
          </div>
        )}

        {/* TAB: ADMIN REVIEW QUEUE */}
        {tab === 'review' && user.isAdmin && (
          <div className="space-y-6">
            <div className={`${cardCls} p-5`}>
              <div className="mb-4 flex items-center justify-between border-b border-white/15 pb-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                    Editor &amp; Admin Desk
                  </p>
                  <h2 className="headline text-3xl text-white">
                    Pending Fixtures ({reviewMatches.length})
                  </h2>
                </div>
              </div>
              {!reviewMatches.length ? (
                <p className="text-sm text-white/60">
                  No unapproved fixtures waiting in the queue.
                </p>
              ) : (
                <div className="space-y-4">
                  {reviewMatches.map((m) => (
                    <div
                      key={String(m.id)}
                      className="rounded-sm border border-white/15 bg-[#101a14] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="headline text-2xl text-white">{m.label}</h3>
                          <p className="font-mono text-xs text-white/60">
                            {m.sportKind.toUpperCase()} - {m.homeScore}-{m.awayScore} ({m.status}) -{' '}
                            {m.approvalStatus}
                          </p>
                        </div>
                        <Link href={`/agent/${m.id}/report`} className={btnForest}>
                          Inspect Report
                        </Link>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <input
                          value={reviewNotes[`m:${m.id}`] ?? ''}
                          onChange={(e) =>
                            setReviewNotes((p) => ({ ...p, [`m:${m.id}`]: e.target.value }))
                          }
                          placeholder="Optional review note"
                          className={`${inputCls} min-w-0 flex-1 sm:min-w-[200px]`}
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => approveMatch(m.id)}
                          className={btnPrimary}
                        >
                          Approve &amp; Push Live
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => rejectMatch(m.id)}
                          className="rounded-sm border border-red-400/40 px-4 py-2.5 font-mono text-xs uppercase tracking-widest text-red-300 hover:border-red-400 hover:bg-red-500/15 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`${cardCls} p-5`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                    Billing &amp; Access Controls
                  </p>
                  <h2 className="headline text-3xl text-white">
                    Admin User Tier &amp; Credit Upgrade
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={adminUserFilter}
                    onChange={(e) => setAdminUserFilter(e.target.value)}
                    placeholder="Filter by name or email..."
                    className={`${inputCls} w-full sm:w-56`}
                  />
                  <button
                    type="button"
                    aria-busy={busyKey === 'load-users'}
                    disabled={busy}
                    onClick={loadAdminUsers}
                    className={btnForest}
                  >
                    {busyKey === 'load-users' ? 'Loading...' : 'Refresh Users'}
                  </button>
                </div>
              </div>

              {!adminUsersLoaded ? (
                <p className="text-sm text-white/60">Loading registered accounts...</p>
              ) : !adminUsers.length ? (
                <p className="text-sm text-white/60">No users found.</p>
              ) : (
                <div className="space-y-2.5">
                  {adminUsers
                    .filter((u) => {
                      const q = adminUserFilter.trim().toLowerCase()
                      if (!q) return true
                      return (
                        u.name.toLowerCase().includes(q) ||
                        u.email.toLowerCase().includes(q)
                      )
                    })
                    .slice(0, 25)
                    .map((u) => {
                      const k = String(u.id)
                      const draft = userDrafts[k] ?? {
                        agentTier: u.agentTier,
                        verifiedAgent: u.verifiedAgent,
                        creditDelta: '',
                      }
                      const rowBusy = busyKey === `upgrade:${u.id}`
                      return (
                        <div
                          key={k}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-white/15 bg-[#101a14] p-3"
                        >
                          <div className="min-w-0 flex-1 sm:min-w-[200px]">
                            <p className="font-semibold text-white">{u.name}</p>
                            <p className="font-mono text-xs text-white/60">
                              {u.email} · Balance: <strong className="text-[#83c68e]">{u.creditBalance}</strong>
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              aria-label={`Tier for ${u.name}`}
                              value={draft.agentTier}
                              onChange={(e) =>
                                setUserDrafts((prev) => ({
                                  ...prev,
                                  [k]: {
                                    ...draft,
                                    agentTier: e.target.value as 'free' | 'pro' | 'enterprise',
                                  },
                                }))
                              }
                              className="rounded-sm border border-white/20 bg-[#0a0f0c] px-2.5 py-2 font-mono text-xs uppercase text-white focus:border-[#83c68e] focus:outline-none"
                            >
                              <option value="free">Free</option>
                              <option value="pro">Pro</option>
                              <option value="enterprise">Enterprise</option>
                            </select>
                            <label className="flex cursor-pointer items-center gap-1.5 rounded-sm border border-white/20 bg-[#0a0f0c] px-2.5 py-2 font-mono text-xs uppercase text-white/85">
                              <input
                                type="checkbox"
                                checked={draft.verifiedAgent}
                                onChange={(e) =>
                                  setUserDrafts((prev) => ({
                                    ...prev,
                                    [k]: { ...draft, verifiedAgent: e.target.checked },
                                  }))
                                }
                              />
                              Verified
                            </label>
                            <input
                              type="number"
                              step="1"
                              value={draft.creditDelta}
                              onChange={(e) =>
                                setUserDrafts((prev) => ({
                                  ...prev,
                                  [k]: { ...draft, creditDelta: e.target.value },
                                }))
                              }
                              placeholder="+/- Credits"
                              aria-label={`Credit delta for ${u.name}`}
                              className="w-28 rounded-sm border border-white/20 bg-[#0a0f0c] px-2.5 py-2 font-mono text-xs text-white placeholder:text-white/40 focus:border-[#83c68e] focus:outline-none"
                            />
                            <button
                              type="button"
                              aria-busy={rowBusy}
                              disabled={busy}
                              onClick={() => saveAdminUserUpgrade(u)}
                              className={btnPrimary}
                            >
                              {rowBusy ? 'Saving...' : 'Apply'}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                </div>
              )}
            </div>

            <div className={`${cardCls} p-5`}>
              <h2 className="headline mb-4 border-b border-white/15 pb-3 text-3xl text-white">
                Private Tournaments Queue ({reviewComps.length})
              </h2>
              {!reviewComps.length ? (
                <p className="text-sm text-white/60">
                  No unapproved private tournaments waiting in the queue.
                </p>
              ) : (
                <div className="space-y-4">
                  {reviewComps.map((c) => (
                    <div
                      key={String(c.id)}
                      className="rounded-sm border border-white/15 bg-[#101a14] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="headline text-2xl text-white">{c.name}</h3>
                          <p className="font-mono text-xs uppercase tracking-widest text-white/60">
                            {c.gender} - {c.approvalStatus}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <input
                          value={reviewNotes[`c:${c.id}`] ?? ''}
                          onChange={(e) =>
                            setReviewNotes((p) => ({ ...p, [`c:${c.id}`]: e.target.value }))
                          }
                          placeholder="Optional review note"
                          className={`${inputCls} min-w-0 flex-1 sm:min-w-[200px]`}
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => reviewComp(c.id, 'approve')}
                          className={btnPrimary}
                        >
                          Approve to Other Leagues
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => reviewComp(c.id, 'reject')}
                          className="rounded-sm border border-red-400/40 px-4 py-2.5 font-mono text-xs uppercase tracking-widest text-red-300 hover:border-red-400 hover:bg-red-500/15 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
