/**
 * notify.ts
 * Builds a user's notification digest. digestSections() picks, for one user's settings, the new
 * items since their last digest (events, quizzes, raises, data updates) and the matches of teams
 * they follow; buildDigest() turns the sections into an email (all text escaped).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { norm } from './quizCore'
import { roundOf, usdShort } from './raises'
import { SITE_NAME, absUrl } from './site'

export type Pool = {
  events: any[]
  quizzes: any[]
  raises: any[]
  visuals: any[]
  gates: any[]
  matches: any[]
}
export type Section = { title: string; lines: { text: string; href: string }[] }

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })
const teamList = (s?: string | null) => (s ?? '').split(/\r?\n/).map(norm).filter(Boolean)

export function digestSections(p: any, pool: Pool, since: number): Section[] {
  const fresh = (x: any) => new Date(x.createdAt).getTime() > since
  const teams = teamList(p.followedTeams)
  const followed = (m: any) =>
    teams.some((t) => norm(m.home).includes(t) || norm(m.away).includes(t))

  const all: (Section | null)[] = [
    p.events
      ? {
          title: 'New events',
          lines: pool.events
            .filter(fresh)
            .map((e) => ({
              text: `${e.title} · ${when(e.startsAt)}${e.city ? ` · ${e.city}` : ''}`,
              href: `/events/${e.slug}`,
            })),
        }
      : null,
    p.quizzes
      ? {
          title: 'New quizzes',
          lines: pool.quizzes
            .filter(fresh)
            .map((q) => ({ text: q.title, href: `/quiz/${q.slug}` })),
        }
      : null,
    p.raises
      ? {
          title: 'Startup raises',
          lines: pool.raises
            .filter(fresh)
            .map((r) => ({
              text: `${r.startup} raised ${usdShort(r.amount)} (${roundOf(r.round).label})`,
              href: '/startups',
            })),
        }
      : null,
    p.dataUpdates
      ? {
          title: 'Data updates',
          lines: [
            ...pool.visuals
              .filter(fresh)
              .map((v) => ({ text: v.title, href: '/data-trove/from-our-past' })),
            ...pool.gates
              .filter(fresh)
              .map((g) => ({
                text: `${g.club} gate collection v ${g.opponent}`,
                href: '/gate-tracker',
              })),
          ],
        }
      : null,
    p.matches && teams.length
      ? {
          title: 'Matches in the next 24 hours',
          lines: pool.matches
            .filter(followed)
            .map((m) => ({
              text: `${m.home} v ${m.away} · ${when(m.kickoff)}`,
              href: '/livescores',
            })),
        }
      : null,
  ]
  return all.filter((s): s is Section => !!s && s.lines.length > 0)
}

export function buildDigest(sections: Section[]) {
  const manage = absUrl('/account/notifications')
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
<h1 style="font-size:20px;color:#002d04">${esc(SITE_NAME)}: what's new for you</h1>
${sections.map((s) => `<h2 style="font-size:15px;margin:20px 0 6px">${esc(s.title)}</h2><ul style="padding-left:18px;margin:0">${s.lines.map((l) => `<li style="margin:4px 0"><a href="${esc(absUrl(l.href))}">${esc(l.text)}</a></li>`).join('')}</ul>`).join('')}
<p style="font-size:12px;color:#777;margin-top:24px">You asked for these notifications. <a href="${esc(manage)}">Change or stop them</a>.</p></div>`
  const text = [
    ...sections.flatMap((s) => [
      s.title,
      ...s.lines.map((l) => `- ${l.text}: ${absUrl(l.href)}`),
      '',
    ]),
    `Manage notifications: ${manage}`,
  ].join('\n')
  return { html, text }
}
