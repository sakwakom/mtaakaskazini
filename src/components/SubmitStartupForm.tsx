'use client'

import { useState, type FormEvent } from 'react'
import { COUNTRY_OPTIONS } from '@/lib/countries'
import { ROUNDS } from '@/lib/raises'
import { TEAM_SIZES } from '@/collections/Startups'

type NicheOption = { id: number | string; title: string }

type FounderDraft = {
  name: string
  role: string
  bio: string
  linkedin: string
}

const inputCls =
  'min-h-11 w-full rounded-[8px] border border-[#83c68e]/35 bg-[#132218] px-3 py-2 text-sm text-[#eef4ef] placeholder:text-[#9eb0a4] focus-visible:outline-2 focus-visible:outline-[#83c68e]'

const labelCls =
  'mb-1.5 block font-mono text-xs font-semibold uppercase tracking-wider text-[#d5e0d8]'

const emptyFounder = (): FounderDraft => ({ name: '', role: '', bio: '', linkedin: '' })

export function SubmitStartupForm({ niches }: { niches: NicheOption[] }) {
  const [name, setName] = useState('')
  const [tagline, setTagline] = useState('')
  const [description, setDescription] = useState('')
  const [niche, setNiche] = useState<string>(niches[0] ? String(niches[0].id) : '')
  const [country, setCountry] = useState('Kenya')
  const [city, setCity] = useState('')
  const [website, setWebsite] = useState('https://')
  const [linkedin, setLinkedin] = useState('https://')
  const [xHandle, setXHandle] = useState('https://')
  const [foundedYear, setFoundedYear] = useState('')
  const [teamSize, setTeamSize] = useState('')
  const [stage, setStage] = useState('')
  const [bootstrapped, setBootstrapped] = useState(false)
  const [seeking, setSeeking] = useState(false)
  const [seekingNote, setSeekingNote] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [founders, setFounders] = useState<FounderDraft[]>([emptyFounder()])

  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null)

  const canSubmit = name.trim().length > 0 && tagline.trim().length > 0 && niche.length > 0

  const updateFounder = (idx: number, patch: Partial<FounderDraft>) => {
    setFounders((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)))
  }

  const resetForm = () => {
    setName('')
    setTagline('')
    setDescription('')
    setNiche(niches[0] ? String(niches[0].id) : '')
    setCountry('Kenya')
    setCity('')
    setWebsite('https://')
    setLinkedin('https://')
    setXHandle('https://')
    setFoundedYear('')
    setTeamSize('')
    setStage('')
    setBootstrapped(false)
    setSeeking(false)
    setSeekingNote('')
    setContactEmail('')
    setFounders([emptyFounder()])
    setFeedback(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (submitting || !canSubmit) return
    setSubmitting(true)
    setFeedback(null)

    try {
      const res = await fetch('/api/startups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          tagline: tagline.trim(),
          description: description.trim() || undefined,
          niche: Number(niche) || niche,
          country: country || undefined,
          city: city.trim() || undefined,
          website: website === 'https://' ? undefined : website.trim(),
          linkedin: linkedin === 'https://' ? undefined : linkedin.trim(),
          xHandle: xHandle === 'https://' ? undefined : xHandle.trim(),
          foundedYear: foundedYear ? Number(foundedYear) : undefined,
          teamSize: teamSize || undefined,
          stage: stage || undefined,
          bootstrapped,
          seeking,
          seekingNote: seeking && seekingNote.trim() ? seekingNote.trim() : undefined,
          contactEmail: contactEmail.trim() || undefined,
          founders: founders.filter((f) => f.name.trim()),
          status: 'pending',
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setFeedback({
          ok: false,
          message: data?.errors?.[0]?.message || data?.error || 'Could not submit startup profile.',
        })
      } else {
        setFeedback({
          ok: true,
          message: `"${name.trim()}" was submitted for review.`,
        })
      }
    } catch {
      setFeedback({ ok: false, message: 'Network error while submitting startup profile.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-[12px] border border-[#83c68e]/30 bg-[#132218]/65 p-5 text-[#eef4ef] shadow-card"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="startup-name" className={labelCls}>
            Startup name *
          </label>
          <input
            id="startup-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. SunCulture"
            required
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="startup-niche" className={labelCls}>
            Sector / Niche *
          </label>
          <select
            id="startup-niche"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            required
            className={inputCls}
          >
            {niches.map((n) => (
              <option key={n.id} value={String(n.id)} className="bg-[#132218] text-[#eef4ef]">
                {n.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="startup-tagline" className={labelCls}>
          One-line description *
        </label>
        <input
          id="startup-tagline"
          type="text"
          maxLength={160}
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          placeholder="Short summary (up to 160 characters)"
          required
          className={inputCls}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="startup-country" className={labelCls}>
            Country
          </label>
          <select
            id="startup-country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className={inputCls}
          >
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c.value} value={c.value} className="bg-[#132218] text-[#eef4ef]">
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="startup-city" className={labelCls}>
            City
          </label>
          <input
            id="startup-city"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Nairobi"
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="startup-website" className={labelCls}>
            Website
          </label>
          <input
            id="startup-website"
            type="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="startup-linkedin" className={labelCls}>
            LinkedIn
          </label>
          <input
            id="startup-linkedin"
            type="url"
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="startup-x" className={labelCls}>
            X link
          </label>
          <input
            id="startup-x"
            type="url"
            value={xHandle}
            onChange={(e) => setXHandle(e.target.value)}
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="startup-founded" className={labelCls}>
            Founded (year)
          </label>
          <input
            id="startup-founded"
            type="number"
            min={1990}
            max={2026}
            value={foundedYear}
            onChange={(e) => setFoundedYear(e.target.value)}
            placeholder="2020"
            className={`${inputCls} tabular-nums`}
          />
        </div>
        <div>
          <label htmlFor="startup-team" className={labelCls}>
            Team size
          </label>
          <select
            id="startup-team"
            value={teamSize}
            onChange={(e) => setTeamSize(e.target.value)}
            className={inputCls}
          >
            <option value="" className="bg-[#132218] text-[#eef4ef]">
              Select size
            </option>
            {TEAM_SIZES.map((sz) => (
              <option key={sz} value={sz} className="bg-[#132218] text-[#eef4ef]">
                {sz}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="startup-stage" className={labelCls}>
            Current stage
          </label>
          <select
            id="startup-stage"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className={inputCls}
          >
            <option value="" className="bg-[#132218] text-[#eef4ef]">
              Select stage
            </option>
            {ROUNDS.map((r) => (
              <option key={r.value} value={r.value} className="bg-[#132218] text-[#eef4ef]">
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="startup-about" className={labelCls}>
          About the startup (up to 1,200 characters)
        </label>
        <textarea
          id="startup-about"
          rows={4}
          maxLength={1200}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What problem do you solve and how does your product work?"
          className={inputCls}
        />
      </div>

      <div className="space-y-3 rounded-[12px] border border-[#83c68e]/25 bg-[#0b140e]/70 p-3">
        <div className="flex items-center justify-between">
          <span className={labelCls}>Founders</span>
          <button
            type="button"
            onClick={() => setFounders((prev) => [...prev, emptyFounder()])}
            className="inline-flex min-h-11 items-center rounded-[4px] border border-[#83c68e]/45 bg-[#132218] px-3 py-2 font-mono text-xs uppercase text-[#83c68e] hover:bg-[#83c68e]/15 focus-visible:outline-2 focus-visible:outline-[#83c68e]"
          >
            Add founder
          </button>
        </div>
        {founders.map((f, idx) => (
          <div
            key={idx}
            className="space-y-3 rounded-[8px] border border-[#83c68e]/25 bg-[#132218] p-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`founder-name-${idx}`} className={labelCls}>
                  Founder name
                </label>
                <input
                  id={`founder-name-${idx}`}
                  type="text"
                  value={f.name}
                  onChange={(e) => updateFounder(idx, { name: e.target.value })}
                  placeholder="Full name"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor={`founder-role-${idx}`} className={labelCls}>
                  Role
                </label>
                <input
                  id={`founder-role-${idx}`}
                  type="text"
                  value={f.role}
                  onChange={(e) => updateFounder(idx, { role: e.target.value })}
                  placeholder="e.g. CEO and co-founder"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label htmlFor={`founder-bio-${idx}`} className={labelCls}>
                Short bio
              </label>
              <textarea
                id={`founder-bio-${idx}`}
                rows={2}
                maxLength={600}
                value={f.bio}
                onChange={(e) => updateFounder(idx, { bio: e.target.value })}
                placeholder="Brief background"
                className={inputCls}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-[#eef4ef]">
          <input
            type="checkbox"
            checked={bootstrapped}
            onChange={(e) => setBootstrapped(e.target.checked)}
            className="h-5 w-5 rounded-[4px] border border-[#83c68e] accent-[#83c68e] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
          />
          <span>We are bootstrapped (no outside funding)</span>
        </label>

        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-[#eef4ef]">
          <input
            type="checkbox"
            checked={seeking}
            onChange={(e) => setSeeking(e.target.checked)}
            className="h-5 w-5 rounded-[4px] border border-[#83c68e] accent-[#83c68e] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
          />
          <span>We are actively raising</span>
        </label>

        {seeking && (
          <div>
            <label htmlFor="startup-seeking-note" className={labelCls}>
              If actively raising: what is the money for?
            </label>
            <input
              id="startup-seeking-note"
              type="text"
              maxLength={400}
              value={seekingNote}
              onChange={(e) => setSeekingNote(e.target.value)}
              placeholder="Expansion, inventory, or product milestones"
              className={inputCls}
            />
          </div>
        )}
      </div>

      <div>
        <label htmlFor="startup-contact-email" className={labelCls}>
          Contact email
        </label>
        <input
          id="startup-contact-email"
          type="email"
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          placeholder="team@startup.com"
          className={inputCls}
        />
        <p className="mt-1 text-xs text-[#9eb0a4]">Private: only staff see it.</p>
      </div>

      {feedback && (
        <p
          role={feedback.ok ? 'status' : 'alert'}
          className={`rounded-[8px] border p-3 text-sm ${
            feedback.ok
              ? 'border-[#83c68e] bg-[#83c68e]/15 text-[#eef4ef]'
              : 'border-red-400/70 bg-red-500/15 text-red-200'
          }`}
        >
          {feedback.message}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <span className="text-xs text-[#9eb0a4]">
          {!canSubmit
            ? 'Enter startup name, one-line description, and sector first.'
            : 'Ready to submit for review.'}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={resetForm}
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-[4px] border border-transparent px-4 py-2 font-mono text-xs uppercase tracking-wider text-[#c5d3c9] hover:border-[#83c68e]/40 hover:text-[#eef4ef] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
          >
            Clear form
          </button>
          <button
            type="submit"
            disabled={!canSubmit || submitting}
            aria-busy={submitting}
            className="inline-flex min-h-11 min-w-[200px] items-center justify-center gap-2 rounded-[4px] bg-[#83c68e] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0b140e] transition-opacity disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#eef4ef]"
          >
            {submitting ? (
              <>
                <span
                  aria-hidden="true"
                  className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#0b140e] border-t-transparent"
                />
                <span>Submitting…</span>
              </>
            ) : (
              <span>Publish startup profile</span>
            )}
          </button>
        </div>
      </div>
    </form>
  )
}
