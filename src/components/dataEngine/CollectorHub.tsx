'use client'
import { useEffect, useState } from 'react'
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
}
export interface HubComp {
  id: string | number
  name: string
  sportId: string | number | null
}
export interface HubAgentComp {
  id: string | number
  name: string
  sportId: string | number | null
  approvalStatus: string
}
export interface HubMatch {
  id: string | number
  label: string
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

export function CollectorHub({
  user,
  sports,
  teams,
  globalComps,
  agentComps,
  matches,
  invites,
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
}) {
  const router = useRouter()
  const [tab, setTab] = useState<'matches' | 'new' | 'org'>('matches')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const [sportKind, setSportKind] = useState<'football' | 'rugby'>('football')
  const [homeTeamId, setHomeTeamId] = useState('')
  const [awayTeamId, setAwayTeamId] = useState('')
  const [homeName, setHomeName] = useState('')
  const [awayName, setAwayName] = useState('')
  const [compChoice, setCompChoice] = useState('')
  const [collectionMode, setCollectionMode] = useState<'single-agent' | 'dual-agent'>('single-agent')
  const [kickoff, setKickoff] = useState(() => new Date().toISOString().slice(0, 16))
  const [globalMatchId, setGlobalMatchId] = useState('')

  const [newCompName, setNewCompName] = useState('')
  const [newCompSeason, setNewCompSeason] = useState('2026/27')
  const [invTeamName, setInvTeamName] = useState('')
  const [invEmail, setInvEmail] = useState('')
  const [invCompId, setInvCompId] = useState('')
  const [createdInviteUrl, setCreatedInviteUrl] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw-collect.js', { scope: '/' }).catch(() => {})
    }
  }, [])

  const matchedSport =
    sports.find((s) =>
      sportKind === 'football' ? /^football/i.test(s.slug) : /rugby/i.test(s.slug),
    ) ?? sports[0]

  const sportTeams = matchedSport
    ? teams.filter((t) => !t.sportId || String(t.sportId) === String(matchedSport.id))
    : teams

  async function activateAgent() {
    setBusy(true)
    setErr('')
    const res = await fetch('/api/data-engine/onboard', {
      method: 'POST',
      credentials: 'include',
    })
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
    setBusy(true)
    setErr('')
    const pickedHome = teams.find((t) => String(t.id) === homeTeamId)
    const pickedAway = teams.find((t) => String(t.id) === awayTeamId)
    const finalHome = homeName.trim() || pickedHome?.name || ''
    const finalAway = awayName.trim() || pickedAway?.name || ''
    if (!finalHome || !finalAway) {
      setBusy(false)
      setErr('Enter or pick both Home and Away teams.')
      return
    }

    const [compType, compId] = compChoice.includes(':') ? compChoice.split(':') : ['', '']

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
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setErr(data.error || 'Could not create tournament.')
      return
    }
    setNewCompName('')
    setMsg(`Created "${data.competition.name}".`)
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

  if (!user) {
    return (
      <div className="rounded-sm border border-rule bg-paper p-6">
        <p className="kicker text-accent">Zero-Barrier Onboarding</p>
        <h2 className="headline mt-1 text-3xl">Sign in to start collecting match data</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          Works offline on iOS, Android, macOS, and Windows. Log in or create a free account to open the stadium pitch collector.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/login?next=/collect"
            className="kicker rounded-sm bg-accent px-4 py-3 text-white transition-colors hover:opacity-90"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="kicker rounded-sm border border-rule px-4 py-3 transition-colors hover:border-accent hover:text-accent"
          >
            Create account
          </Link>
        </div>
      </div>
    )
  }

  if (!user.isAgent) {
    return (
      <div className="rounded-sm border border-rule bg-paper p-6">
        <p className="kicker text-accent">Instant Collector Access</p>
        <h2 className="headline mt-1 text-3xl">Activate your Data Agent profile</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
          Signed in as <strong className="text-text">{user.name}</strong>. Activate your collector role to create fixtures and record live Football or Rugby events.
        </p>
        <button
          type="button"
          onClick={activateAgent}
          disabled={busy}
          className="kicker mt-5 rounded-sm bg-accent px-5 py-3 text-white transition-colors hover:opacity-90 disabled:opacity-50"
        >
          {busy ? 'Activating...' : 'Activate Collector Account'}
        </button>
        {err && <p className="kicker mt-3 text-red-600">{err}</p>}
      </div>
    )
  }

  const inputCls =
    'w-full rounded-sm border border-rule bg-paper px-3 py-2 text-sm focus:border-accent focus:outline-none'

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="kicker rounded-sm bg-brand px-2.5 py-1 text-white">
            Tier: {user.tier}
          </span>
          {user.verifiedAgent && (
            <span className="kicker rounded-sm bg-emerald-600 px-2.5 py-1 text-white">
              Verified Live Agent
            </span>
          )}
          {user.isSuperAgent && (
            <span className="kicker rounded-sm border border-rule px-2.5 py-1">
              Super Agent
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('matches')}
            className={`kicker rounded-sm px-3 py-2 transition-colors ${
              tab === 'matches' ? 'bg-brand text-white' : 'border border-rule hover:border-accent'
            }`}
          >
            Matches ({matches.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('new')}
            className={`kicker rounded-sm px-3 py-2 transition-colors ${
              tab === 'new' ? 'bg-accent text-white' : 'border border-rule hover:border-accent'
            }`}
          >
            + New Match
          </button>
          {user.isSuperAgent && (
            <button
              type="button"
              onClick={() => setTab('org')}
              className={`kicker rounded-sm px-3 py-2 transition-colors ${
                tab === 'org' ? 'bg-brand text-white' : 'border border-rule hover:border-accent'
              }`}
            >
              Leagues &amp; Invites
            </button>
          )}
        </div>
      </div>

      {msg && <p className="kicker mb-4 rounded-sm border border-emerald-600/40 bg-emerald-500/10 p-3 text-emerald-700 dark:text-emerald-300">{msg}</p>}
      {err && <p className="kicker mb-4 rounded-sm border border-red-600/40 bg-red-500/10 p-3 text-red-600">{err}</p>}

      {tab === 'matches' && (
        <div className="grid gap-4 md:grid-cols-2">
          {!matches.length && (
            <div className="rounded-sm border border-rule bg-paper p-6 md:col-span-2">
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                No agent matches yet. Click <strong>+ New Match</strong> to start collecting.
              </p>
            </div>
          )}
          {matches.map((m) => (
            <div key={String(m.id)} className="rounded-sm border border-rule bg-paper p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="kicker text-neutral-600 dark:text-neutral-300">
                  {m.sportKind} · {m.collectionMode}
                </span>
                <span
                  className={`kicker rounded-sm px-2 py-0.5 ${
                    m.liveSyncApproved
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  {m.liveSyncApproved ? 'Live Approved' : m.approvalStatus}
                </span>
              </div>
              <h3 className="headline mt-2 text-2xl">{m.label}</h3>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                {m.homeScore} - {m.awayScore}{' '}
                <span className="kicker ml-2 text-neutral-600 dark:text-neutral-300">
                  ({m.status})
                </span>
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-neutral-600 dark:text-neutral-300">
                {new Date(m.kickoff).toLocaleString('en-KE', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={`/collect/${m.id}`}
                  className="kicker rounded-sm bg-accent px-4 py-2 text-white transition-colors hover:opacity-90"
                >
                  Open Pitch Collector
                </Link>
                {user.isAdmin && !m.liveSyncApproved && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => approveMatch(m.id)}
                    className="kicker rounded-sm bg-brand px-3 py-2 text-white transition-colors hover:opacity-90 disabled:opacity-50"
                  >
                    Approve &amp; Push Live
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'new' && (
        <form onSubmit={createMatch} className="rounded-sm border border-rule bg-paper p-6">
          <h2 className="headline mb-4 text-3xl">Create Collector Fixture</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="kicker mb-1 block">Sport</label>
              <select
                value={sportKind}
                onChange={(e) => setSportKind(e.target.value as 'football' | 'rugby')}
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

            <div>
              <label className="kicker mb-1 block">Home Team (pick or type below)</label>
              <select
                value={homeTeamId}
                onChange={(e) => setHomeTeamId(e.target.value)}
                className={inputCls}
              >
                <option value="">-- Grassroots / custom name --</option>
                {sportTeams.map((t) => (
                  <option key={String(t.id)} value={String(t.id)}>
                    {t.name}
                  </option>
                ))}
              </select>
              <input
                value={homeName}
                onChange={(e) => setHomeName(e.target.value)}
                placeholder="Or type Home Team name"
                className={`${inputCls} mt-2`}
              />
            </div>

            <div>
              <label className="kicker mb-1 block">Away Team (pick or type below)</label>
              <select
                value={awayTeamId}
                onChange={(e) => setAwayTeamId(e.target.value)}
                className={inputCls}
              >
                <option value="">-- Grassroots / custom name --</option>
                {sportTeams.map((t) => (
                  <option key={String(t.id)} value={String(t.id)}>
                    {t.name}
                  </option>
                ))}
              </select>
              <input
                value={awayName}
                onChange={(e) => setAwayName(e.target.value)}
                placeholder="Or type Away Team name"
                className={`${inputCls} mt-2`}
              />
            </div>

            <div>
              <label className="kicker mb-1 block">Competition (optional)</label>
              <select
                value={compChoice}
                onChange={(e) => setCompChoice(e.target.value)}
                className={inputCls}
              >
                <option value="">-- Friendly / Standalone --</option>
                {agentComps.map((c) => (
                  <option key={`a:${c.id}`} value={`a:${c.id}`}>
                    [Private] {c.name}
                  </option>
                ))}
                {globalComps.map((c) => (
                  <option key={`g:${c.id}`} value={`g:${c.id}`}>
                    {c.name}
                  </option>
                ))}
              </select>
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
              <div className="md:col-span-2">
                <label className="kicker mb-1 block">Global Match ID (optional, for trained live sync)</label>
                <input
                  value={globalMatchId}
                  onChange={(e) => setGlobalMatchId(e.target.value)}
                  placeholder="Existing Global Match ID to link"
                  className={inputCls}
                />
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="kicker mt-5 rounded-sm bg-accent px-5 py-3 text-white transition-colors hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Creating...' : 'Create & Open Collector'}
          </button>
        </form>
      )}

      {tab === 'org' && user.isSuperAgent && (
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={createCompetition} className="rounded-sm border border-rule bg-paper p-5">
            <h2 className="headline mb-3 text-2xl">New Private Tournament</h2>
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
            <input
              value={newCompSeason}
              onChange={(e) => setNewCompSeason(e.target.value)}
              placeholder="Season (e.g. 2026/27)"
              className={`${inputCls} mb-3`}
            />
            <button
              type="submit"
              disabled={busy}
              className="kicker rounded-sm bg-brand px-4 py-2.5 text-white transition-colors hover:opacity-90 disabled:opacity-50"
            >
              Create Tournament
            </button>
          </form>

          <form onSubmit={createInvite} className="rounded-sm border border-rule bg-paper p-5">
            <h2 className="headline mb-3 text-2xl">Invite Team Agent</h2>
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
            <button
              type="submit"
              disabled={busy}
              className="kicker rounded-sm bg-accent px-4 py-2.5 text-white transition-colors hover:opacity-90 disabled:opacity-50"
            >
              Generate Invite Link
            </button>
            {createdInviteUrl && (
              <div className="mt-4 rounded-sm border border-rule p-3">
                <p className="kicker mb-1 text-emerald-600">Share this link</p>
                <input
                  readOnly
                  value={createdInviteUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className={inputCls}
                />
              </div>
            )}
            {invites.length > 0 && (
              <div className="mt-4 border-t border-rule pt-3">
                <p className="kicker mb-2 text-neutral-600 dark:text-neutral-300">Recent Invites</p>
                <ul className="space-y-1 text-xs">
                  {invites.slice(0, 5).map((inv) => (
                    <li key={String(inv.id)} className="flex justify-between font-mono">
                      <span>{inv.teamName || inv.roleToGrant}</span>
                      <span>{inv.status}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  )
}