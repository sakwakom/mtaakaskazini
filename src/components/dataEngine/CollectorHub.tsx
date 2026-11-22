'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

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
}
export interface HubMatch {
  id: string | number
  label: string
  homeName: string
  awayName: string
  sportKind: 'football' | 'rugby'
  kickoff: string
  status: string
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

type NavTab = 'overview' | 'matches' | 'new' | 'film' | 'org'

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
    isAdmin: boolean
    verifiedAgent: boolean
    tier: string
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
  const [matchFilter, setMatchFilter] = useState<'all' | 'live' | 'pending' | 'approved'>('all')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  // New Match state
  const [sportKind, setSportKind] = useState<'football' | 'rugby'>('football')
  const [compChoice, setCompChoice] = useState('')
  const [homeTeamId, setHomeTeamId] = useState('')
  const [awayTeamId, setAwayTeamId] = useState('')
  const [homeName, setHomeName] = useState('')
  const [awayName, setAwayName] = useState('')
  const [collectionMode, setCollectionMode] = useState<'single-agent' | 'dual-agent'>('single-agent')
  const [kickoff, setKickoff] = useState(() => new Date().toISOString().slice(0, 16))
  const [globalMatchId, setGlobalMatchId] = useState('')

  // Tournaments & Invites state
  const [newCompName, setNewCompName] = useState('')
  const [newCompSeason, setNewCompSeason] = useState('2026/27')
  const [newCompGender, setNewCompGender] = useState<'men' | 'women' | 'mixed'>('men')
  const [invTeamName, setInvTeamName] = useState('')
  const [invEmail, setInvEmail] = useState('')
  const [invCompId, setInvCompId] = useState('')
  const [createdInviteUrl, setCreatedInviteUrl] = useState('')
  const [copiedInv, setCopiedInv] = useState(false)

  // Video Film Slot state
  const [filmUrl, setFilmUrl] = useState('')
  const [filmFormation, setFilmFormation] = useState('4-2-3-1')
  const [filmNotes, setFilmNotes] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw-collect.js', { scope: '/' }).catch(() => {})
    }
  }, [])

  const matchedSport =
    sports.find((s) =>
      sportKind === 'football' ? /^football/i.test(s.slug) : /rugby/i.test(s.slug),
    ) ?? sports[0]

  const [compType, compId] = compChoice.includes(':') ? compChoice.split(':') : ['', '']
  const pickedGlobalComp =
    compType === 'g' ? globalComps.find((c) => String(c.id) === compId) ?? null : null
  const pickedAgentComp =
    compType === 'a' ? agentComps.find((c) => String(c.id) === compId) ?? null : null

  const compGender = pickedGlobalComp?.gender || pickedAgentComp?.gender || null
  const lockedEntries =
    pickedGlobalComp && pickedGlobalComp.enteredTeamIds.length > 0
      ? new Set(pickedGlobalComp.enteredTeamIds)
      : null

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
    const finished = matches.filter((m) => m.status === 'finished')
    const live = matches.filter((m) => m.status === 'live' || m.status === 'halftime')
    const pendingReview = matches.filter((m) => !m.liveSyncApproved && m.approvalStatus === 'pending_review')
    const approved = matches.filter((m) => m.liveSyncApproved || m.approvalStatus === 'approved')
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
    if (matchFilter === 'live') return matches.filter((m) => m.status === 'live' || m.status === 'halftime')
    if (matchFilter === 'pending') return matches.filter((m) => !m.liveSyncApproved)
    if (matchFilter === 'approved') return matches.filter((m) => m.liveSyncApproved)
    return matches
  }, [matchFilter, matches])

  async function activateAgent() {
    setBusy(true)
    setErr('')
    const res = await fetch('/api/data-engine/onboard', { method: 'POST', credentials: 'include' })
    setBusy(false)
    if (!res.ok) {
      setErr('Failed to activate collector account.')
      return
    }
    router.refresh()
  }

  async function createMatch(e: React.FormEvent) {
    e.preventDefault()
    if (!matchedSport) {
      setErr('No Football or Rugby sport record found.')
      return
    }
    const pickedHome = teams.find((t) => String(t.id) === homeTeamId)
    const pickedAway = teams.find((t) => String(t.id) === awayTeamId)

    if (lockedEntries && (!pickedHome || !pickedAway)) {
      setErr('This competition locks entries: pick both Home and Away teams from the competition list.')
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

    setBusy(true)
    setErr('')
    const res = await fetch('/api/data-engine/matches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        sport: matchedSport.id,
        sportKind,
        kickoff: new Date(kickoff).toISOString(),
        homeTeam: pickedHome?.id || undefined,
        awayTeam: pickedAway?.id || undefined,
        homeName: finalHome,
        awayName: finalAway,
        competition: compType === 'g' ? compId : undefined,
        agentCompetition: compType === 'a' ? compId : undefined,
        globalMatch: globalMatchId.trim() || undefined,
        collectionMode,
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setErr(data.error || 'Could not create match.')
      return
    }
    router.push(`/collect/${data.match.id}`)
  }

  async function approveMatch(id: string | number) {
    setBusy(true)
    setErr('')
    setMsg('')
    const res = await fetch(`/api/data-engine/matches/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ liveSyncApproved: true }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setErr(data.error || 'Approval failed.')
      return
    }
    setMsg(`Approved & synced to Global Match #${data.promotedMatchId}`)
    router.refresh()
  }

  async function createCompetition(e: React.FormEvent) {
    e.preventDefault()
    if (!matchedSport) return
    setBusy(true)
    setErr('')
    setMsg('')
    const res = await fetch('/api/data-engine/competitions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        name: newCompName.trim(),
        sport: matchedSport.id,
        season: newCompSeason.trim(),
        gender: newCompGender,
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setErr(data.error || 'Could not create tournament.')
      return
    }
    setNewCompName('')
    setMsg(`Created tournament "${data.competition.name}".`)
    router.refresh()
  }

  async function createInvite(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    setCreatedInviteUrl('')
    const res = await fetch('/api/data-engine/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        teamName: invTeamName.trim() || undefined,
        invitedEmail: invEmail.trim() || undefined,
        agentCompetition: invCompId || undefined,
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setErr(data.error || 'Could not create invite.')
      return
    }
    const url =
      typeof window !== 'undefined' ? `${window.location.origin}${data.invitePath}` : data.invitePath
    setCreatedInviteUrl(url)
    setInvTeamName('')
    setInvEmail('')
    router.refresh()
  }

  const cardCls =
    'rounded-sm border border-neutral-300 bg-white text-neutral-900 dark:border-white/20 dark:bg-[#111714] dark:text-white'
  const inputCls =
    'w-full rounded-sm border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-[#0a7cff] focus:outline-none dark:border-white/20 dark:bg-[#0a0f0c] dark:text-white'
  const btnPrimary =
    'kicker rounded-sm bg-[#0a7cff] px-4 py-2.5 text-white transition-colors hover:bg-[#0866d6] disabled:opacity-50'
  const btnForest =
    'kicker rounded-sm bg-[#002d04] px-4 py-2.5 text-white border border-white/20 transition-colors hover:bg-[#004407] disabled:opacity-50'

  if (!user) {
    return (
      <div className={`${cardCls} p-6`}>
        <p className="kicker text-[#0a7cff] dark:text-[#83c68e]">Zero-Barrier Onboarding</p>
        <h2 className="headline mt-1 text-3xl">Sign in to open the Agent Workspace</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          Works offline on iOS, Android, macOS, and Windows. Log in or create a free account to collect match data and view team/player insights.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/login?next=/collect" className={btnPrimary}>
            Log in
          </Link>
          <Link
            href="/signup"
            className="kicker rounded-sm border border-neutral-300 px-4 py-2.5 dark:border-white/25"
          >
            Create account
          </Link>
        </div>
      </div>
    )
  }

  if (!user.isAgent) {
    return (
      <div className={`${cardCls} p-6`}>
        <p className="kicker text-[#0a7cff] dark:text-[#83c68e]">Instant Agent Onboarding</p>
        <h2 className="headline mt-1 text-3xl">Activate your Agent profile</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          Signed in as <strong>{user.name}</strong>. Activate your agent role to create fixtures, tag live events, and view your stats dashboard.
        </p>
        <button type="button" onClick={activateAgent} disabled={busy} className={`${btnPrimary} mt-5`}>
          {busy ? 'Activating...' : 'Activate Agent Account'}
        </button>
        {err && <p className="kicker mt-3 text-red-500">{err}</p>}
      </div>
    )
  }

  const scopeLabel = user.isAdmin
    ? 'Admin View (All Platform Data)'
    : user.isSuperAgent
      ? `Super Agent (${oversight.overseenAgents} overseen agent${oversight.overseenAgents === 1 ? '' : 's'})`
      : 'Team Agent Workspace'

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      {/* LEFT WORKSPACE SIDEBAR */}
      <aside className="flex flex-col justify-between rounded-sm border border-neutral-300 bg-[#0b110d] p-4 text-white dark:border-white/20">
        <div className="space-y-5">
          <div>
            <p className="kicker text-[#83c68e]">Kaskazini Engine</p>
            <h1 className="headline mt-0.5 text-3xl text-white">Agent Desk</h1>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-white/70">
              {scopeLabel}
            </p>
          </div>

          <nav className="flex flex-wrap gap-1.5 lg:flex-col">
            {[
              { id: 'overview' as const, label: 'Overview' },
              { id: 'matches' as const, label: `Matches & Tagger (${matches.length})` },
              { id: 'new' as const, label: '+ New Fixture' },
              { id: 'film' as const, label: 'Upload Film (Video)' },
              ...(user.isSuperAgent ? [{ id: 'org' as const, label: 'Leagues & Invites' }] : []),
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`kicker w-auto rounded-sm px-3 py-2 text-left text-xs transition-colors lg:w-full ${
                  tab === item.id
                    ? 'bg-[#83c68e] font-bold text-[#0a0f0c]'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="my-2 hidden border-t border-white/15 lg:block" />

            <Link
              href="/collect/analytics"
              className="kicker rounded-sm px-3 py-2 text-xs text-white/80 transition-colors hover:bg-white/10 hover:text-[#83c68e]"
            >
              Season &amp; Set-Piece Stats &rarr;
            </Link>
            <Link
              href="/collect/players"
              className="kicker rounded-sm px-3 py-2 text-xs text-white/80 transition-colors hover:bg-white/10 hover:text-[#83c68e]"
            >
              Player Profiles &rarr;
            </Link>
          </nav>
        </div>

        <div className="mt-6 space-y-2 border-t border-white/15 pt-4">
          <div className="flex flex-wrap gap-1.5">
            <span className="kicker rounded-sm bg-[#83c68e] px-2 py-0.5 text-[10px] font-bold text-[#0a0f0c]">
              Tier: {user.tier}
            </span>
            {user.verifiedAgent && (
              <span className="kicker rounded-sm bg-emerald-600 px-2 py-0.5 text-[10px] text-white">
                Verified Live
              </span>
            )}
          </div>
          <p className="truncate font-mono text-xs text-white/75">{user.name}</p>
        </div>
      </aside>

      {/* MAIN WORKSPACE CANVAS */}
      <main className="space-y-6">
        {msg && (
          <p className="kicker rounded-sm border border-emerald-500/40 bg-emerald-500/15 p-3 text-emerald-800 dark:text-emerald-200">
            {msg}
          </p>
        )}
        {err && (
          <p className="kicker rounded-sm border border-red-500/40 bg-red-500/15 p-3 text-red-700 dark:text-red-300">
            {err}
          </p>
        )}

        {/* TAB: OVERVIEW (Localss + Tisini Inspired) */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
              <div className="rounded-sm border border-neutral-300 bg-[#002d04] p-5 text-white dark:border-white/20">
                <p className="kicker text-[#83c68e]">Workspace Summary</p>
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
                    <Link
                      href={`/collect/${matches[0].id}`}
                      className="kicker rounded-sm bg-[#83c68e] px-4 py-2 font-bold text-[#0a0f0c] hover:opacity-90"
                    >
                      Open Pitch Tagger
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab('new')}
                    className={btnPrimary}
                  >
                    + New Match
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('film')}
                    className="kicker rounded-sm border border-white/30 px-4 py-2 text-white hover:bg-white/10"
                  >
                    Upload Film
                  </button>
                </div>
              </div>

              <div className={`${cardCls} p-5`}>
                <p className="kicker text-neutral-600 dark:text-neutral-300">Agent Desk</p>
                <div className="mt-3 space-y-2.5 text-sm">
                  <div className="flex justify-between border-b border-neutral-200 pb-1.5 dark:border-white/10">
                    <span>Matches Tracked</span>
                    <strong className="font-mono tabular-nums">{stats.total}</strong>
                  </div>
                  <div className="flex justify-between border-b border-neutral-200 pb-1.5 dark:border-white/10">
                    <span>Live Right Now</span>
                    <strong className="font-mono tabular-nums text-emerald-600 dark:text-[#83c68e]">{stats.liveCount}</strong>
                  </div>
                  <div className="flex justify-between border-b border-neutral-200 pb-1.5 dark:border-white/10">
                    <span>Approved / Public</span>
                    <strong className="font-mono tabular-nums">{stats.approvedCount}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Awaiting Review</span>
                    <strong className="font-mono tabular-nums text-amber-600 dark:text-amber-300">{stats.pendingCount}</strong>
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
                  <p className="kicker text-neutral-600 dark:text-neutral-300">{kpi.k}</p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{kpi.v}</p>
                </div>
              ))}
            </div>

            {/* Recent Fixtures List */}
            <div className={`${cardCls} p-5`}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="headline text-2xl">Recent Fixtures</h3>
                <button
                  type="button"
                  onClick={() => setTab('matches')}
                  className="kicker text-xs text-[#0a7cff] underline dark:text-[#83c68e]"
                >
                  View all &rarr;
                </button>
              </div>
              {!matches.length ? (
                <p className="text-sm text-neutral-600 dark:text-neutral-300">
                  No matches yet. Click <strong>+ New Match</strong> to start collecting.
                </p>
              ) : (
                <div className="divide-y divide-neutral-200 dark:divide-white/10">
                  {matches.slice(0, 6).map((m) => (
                    <div key={String(m.id)} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-semibold">{m.label}</p>
                        <p className="font-mono text-xs text-neutral-600 dark:text-neutral-300">
                          {m.sportKind.toUpperCase()} · {m.homeScore}-{m.awayScore} ({m.status}) · {m.liveSyncApproved ? 'LIVE PUBLIC' : m.approvalStatus}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/collect/${m.id}`}
                          className="kicker rounded-sm bg-[#83c68e] px-3 py-1.5 text-xs font-bold text-[#0a0f0c]"
                        >
                          Tagger
                        </Link>
                        <Link
                          href={`/collect/${m.id}/report`}
                          className="kicker rounded-sm border border-neutral-300 px-3 py-1.5 text-xs dark:border-white/25"
                        >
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
              {(['all', 'live', 'pending', 'approved'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setMatchFilter(f)}
                  className={`kicker rounded-sm px-3 py-1.5 text-xs ${
                    matchFilter === f
                      ? 'bg-[#83c68e] font-bold text-[#0a0f0c]'
                      : 'border border-neutral-300 bg-white text-neutral-900 dark:border-white/20 dark:bg-[#111714] dark:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {shownMatches.map((m) => (
                <div key={String(m.id)} className={`${cardCls} p-5`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="kicker text-neutral-600 dark:text-neutral-300">
                      {m.sportKind} · {m.collectionMode}
                    </span>
                    <span
                      className={`kicker rounded-sm px-2 py-0.5 text-[10px] ${
                        m.liveSyncApproved
                          ? 'bg-emerald-600 text-white'
                          : 'bg-neutral-200 text-neutral-800 dark:bg-white/15 dark:text-white'
                      }`}
                    >
                      {m.liveSyncApproved ? 'Live Approved' : m.approvalStatus}
                    </span>
                  </div>
                  <h3 className="headline mt-2 text-2xl">{m.label}</h3>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                    {m.homeScore} - {m.awayScore}{' '}
                    <span className="kicker ml-2 text-xs text-neutral-600 dark:text-neutral-300">
                      ({m.status})
                    </span>
                  </p>
                  <p className="mt-1 font-mono text-xs tabular-nums text-neutral-600 dark:text-neutral-300">
                    {new Date(m.kickoff).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={`/collect/${m.id}`} className={btnPrimary}>
                      Open Pitch Tagger
                    </Link>
                    <Link
                      href={`/collect/${m.id}/report`}
                      className="kicker rounded-sm border border-neutral-300 px-3 py-2 dark:border-white/25"
                    >
                      Report / PDF
                    </Link>
                    {user.isAdmin && !m.liveSyncApproved && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => approveMatch(m.id)}
                        className={btnForest}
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

        {/* TAB: NEW MATCH (Strict competition entryTeams + same-gender enforcement) */}
        {tab === 'new' && (
          <form onSubmit={createMatch} className={`${cardCls} p-6`}>
            <h2 className="headline mb-4 text-3xl">Create Collector Fixture</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="kicker mb-1 block">Sport</label>
                <select
                  value={sportKind}
                  onChange={(e) => {
                    setSportKind(e.target.value as 'football' | 'rugby')
                    setCompChoice('')
                    setHomeTeamId('')
                    setAwayTeamId('')
                  }}
                  className={inputCls}
                >
                  <option value="football">Football</option>
                  <option value="rugby">Rugby</option>
                </select>
              </div>
              <div>
                <label className="kicker mb-1 block">Collection Mode</label>
                <select
                  value={collectionMode}
                  onChange={(e) => setCollectionMode(e.target.value as any)}
                  className={inputCls}
                >
                  <option value="single-agent">Single Agent (one device logs both sides)</option>
                  <option value="dual-agent">Dual Agent (Home + Away live prompts)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="kicker mb-1 block">Competition (optional)</label>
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
                    .filter((c) => !matchedSport || !c.sportId || String(c.sportId) === String(matchedSport.id))
                    .map((c) => (
                      <option key={`a:${c.id}`} value={`a:${c.id}`}>
                        [Private] {c.name}
                      </option>
                    ))}
                  {globalComps
                    .filter((c) => !matchedSport || !c.sportId || String(c.sportId) === String(matchedSport.id))
                    .map((c) => (
                      <option key={`g:${c.id}`} value={`g:${c.id}`}>
                        {c.name} {c.enteredTeamIds.length ? `(${c.enteredTeamIds.length} entered teams)` : ''}
                      </option>
                    ))}
                </select>
                {lockedEntries && (
                  <p className="kicker mt-1.5 text-xs text-emerald-700 dark:text-[#83c68e]">
                    Showing only the {sportTeams.length} team(s) entered in {pickedGlobalComp?.name}. Non-entered teams are blocked.
                  </p>
                )}
              </div>

              <div>
                <label className="kicker mb-1 block">Home Team</label>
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
                  <option value="">{lockedEntries ? '-- Pick entered Home team --' : '-- Grassroots / custom name --'}</option>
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
                <label className="kicker mb-1 block">Away Team (same gender only)</label>
                <select
                  value={awayTeamId}
                  onChange={(e) => setAwayTeamId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">{lockedEntries ? '-- Pick entered Away team --' : '-- Grassroots / custom name --'}</option>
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
                <label className="kicker mb-1 block">Kickoff</label>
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
                  <label className="kicker mb-1 block">Global Match ID (optional, for live sync)</label>
                  <input
                    value={globalMatchId}
                    onChange={(e) => setGlobalMatchId(e.target.value)}
                    placeholder="Existing Global Match ID"
                    className={inputCls}
                  />
                </div>
              )}
            </div>
            <button type="submit" disabled={busy} className={`${btnPrimary} mt-5`}>
              {busy ? 'Creating...' : 'Create & Open Pitch Tagger'}
            </button>
          </form>
        )}

        {/* TAB: UPLOAD FILM / VIDEO ANALYSIS SLOT (Localss "Drop off a match" inspired) */}
        {tab === 'film' && (
          <div className={`${cardCls} p-6`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3 dark:border-white/15">
              <div>
                <p className="kicker text-[#0a7cff] dark:text-[#83c68e]">Phase 2 Ready</p>
                <h2 className="headline text-3xl">Drop Off a Match (Video Analysis)</h2>
              </div>
              <span className="kicker rounded-sm bg-[#83c68e] px-3 py-1 text-xs font-bold text-[#0a0f0c]">
                Video Tagger Queue
              </span>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-3">
                <p className="kicker text-neutral-600 dark:text-neutral-300">1. Match &amp; Film Source</p>
                <input
                  value={filmUrl}
                  onChange={(e) => setFilmUrl(e.target.value)}
                  placeholder="YouTube, Veo, or MP4 link"
                  className={inputCls}
                />
                <p className="text-xs text-neutral-600 dark:text-neutral-300">
                  Dense post-match metrics (11×11 pass matrix, pass sequences, xG/xA, PPDA, metres carried, ruck seconds) will ingest from tagged film directly into the same Match Event Ledger.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="kicker text-neutral-600 dark:text-neutral-300">2. Formation</p>
                  <select
                    value={filmFormation}
                    onChange={(e) => setFilmFormation(e.target.value)}
                    className="rounded-sm border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-900 dark:border-white/20 dark:bg-[#0a0f0c] dark:text-white"
                  >
                    <option value="4-2-3-1">4-2-3-1</option>
                    <option value="4-3-3">4-3-3</option>
                    <option value="4-4-2">4-4-2</option>
                    <option value="3-5-2">3-5-2</option>
                  </select>
                </div>
                <div className="flex h-52 flex-col items-center justify-between rounded-sm border border-white/20 bg-[#002d04] p-4 text-white">
                  <span className="kicker rounded-sm border border-white/30 px-2 py-0.5 text-[10px]">ATTACK</span>
                  <span className="font-mono text-sm text-[#83c68e]">{filmFormation} Tactical Shape</span>
                  <span className="kicker rounded-sm border border-white/30 px-2 py-0.5 text-[10px]">GK</span>
                </div>
              </div>

              <div className="space-y-3">
                <p className="kicker text-neutral-600 dark:text-neutral-300">3. Notes for Tagger</p>
                <textarea
                  rows={5}
                  value={filmNotes}
                  onChange={(e) => setFilmNotes(e.target.value)}
                  placeholder="Where the camera stood, kit colours, half-time side swap..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setMsg('Film upload queue connects in the Video Analysis Tool phase. Use + New Fixture for live stadium collection.')}
                  className={btnForest}
                >
                  Save Draft Note
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: LEAGUES & INVITES (Super Agent / Admin) */}
        {tab === 'org' && user.isSuperAgent && (
          <div className="grid gap-6 md:grid-cols-2">
            <form onSubmit={createCompetition} className={`${cardCls} p-5`}>
              <h2 className="headline mb-2 text-2xl">New Private Tournament</h2>
              <p className="mb-4 text-xs text-neutral-600 dark:text-neutral-300">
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
              <h2 className="headline mb-2 text-2xl">Invite Team Agent</h2>
              <p className="mb-4 text-xs text-neutral-600 dark:text-neutral-300">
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
              <button type="submit" disabled={busy} className={btnPrimary}>
                Generate Invite Link
              </button>

              {createdInviteUrl && (
                <div className="mt-4 rounded-sm border border-emerald-500/40 bg-emerald-500/10 p-3">
                  <p className="kicker mb-1 text-emerald-700 dark:text-[#83c68e]">Share this link</p>
                  <div className="flex gap-2">
                    <input
                      readOnly
                      value={createdInviteUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(createdInviteUrl).catch(() => {})
                        setCopiedInv(true)
                        setTimeout(() => setCopiedInv(false), 2000)
                      }}
                      className="kicker shrink-0 rounded-sm bg-[#83c68e] px-3 py-2 text-xs font-bold text-[#0a0f0c]"
                    >
                      {copiedInv ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}

              {invites.length > 0 && (
                <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-white/15">
                  <p className="kicker mb-2 text-neutral-600 dark:text-neutral-300">Recent Invites</p>
                  <ul className="space-y-1 text-xs">
                    {invites.slice(0, 6).map((inv) => (
                      <li key={String(inv.id)} className="flex justify-between font-mono">
                        <span>{inv.teamName || inv.roleToGrant}</span>
                        <span className={inv.status === 'accepted' ? 'text-emerald-600 dark:text-[#83c68e]' : ''}>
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
      </main>
    </div>
  )
}