/**
 * quiz/leaderboard/page.tsx
 * 4-Layer Quiz Leaderboard Architecture:
 *  1. Site-Wide Solo Skill Rating (difficulty-adjusted, active Day 1) + Volume Points table
 *  2. Specific Quiz High Scores (raw score + fastest time tiebreaker)
 *  3. Group / League Standings & Aggregate Kenya Counties
 *  4. 1v1 Arena Elo (rolling 7-day active player unlock gate)
 * Displays public usernames only — unverified minors are strictly excluded.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { getPayloadClient } from '@/lib/articles'
import { fmtMs, resolveView } from '@/lib/quizCore'
import { LEADERBOARD_TABS, resolveLeaderboardTab } from '@/lib/quizRatings'
import {
  arenaEloRankings,
  countyGroupRankings,
  countyRankings,
  getEloActivationStatus,
  quizHighScoreIndex,
  sitewideRankings,
  sitewideSkillRankings,
} from '@/lib/quizRank'
import { LeaderTable, RankTabs } from '@/components/LeaderTable'
import { RankBadge } from '@/components/RankBadge'
import { QuizNav } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'

export const metadata = pageMeta({
  title: 'Quiz Leaderboards & Ratings',
  description:
    'Site-wide Solo Skill Rating, quiz high scores, group & Kenya county standings, and 1v1 Arena Elo on Kaskazini Intel.',
  path: '/quiz/leaderboard',
})

export const dynamic = 'force-dynamic'

export default async function SitewideLeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; r?: string; cat?: string }>
}) {
  const sp = await searchParams
  const activeTab = resolveLeaderboardTab(sp.tab)
  const v = resolveView(sp.r)
  const catId = Number(sp.cat) || null

  const payload = await getPayloadClient()
  const catsRes = await payload.find({
    collection: 'categories',
    where: { parent: { exists: false } },
    sort: 'title',
    limit: 50,
    depth: 0,
    overrideAccess: true,
  })
  const categories = catsRes.docs as any[]
  const activeCat = catId ? categories.find((c) => Number(c.id) === catId) : null

  const [skillRows, volumeRows, quizIndex, countyRows, groupRows, eloStatus, eloRows] =
    await Promise.all([
      activeTab === 'solo' ? sitewideSkillRankings() : Promise.resolve([]),
      activeTab === 'solo' ? sitewideRankings(v.period, v.key, catId) : Promise.resolve([]),
      activeTab === 'quizzes' ? quizHighScoreIndex() : Promise.resolve([]),
      activeTab === 'groups' ? countyRankings(v.period, v.key, catId) : Promise.resolve([]),
      activeTab === 'groups' ? countyGroupRankings(v.period, v.key) : Promise.resolve([]),
      getEloActivationStatus(),
      activeTab === 'arena' ? arenaEloRankings() : Promise.resolve([]),
    ])

  const base = catId
    ? `/quiz/leaderboard?tab=${activeTab}&cat=${catId}`
    : `/quiz/leaderboard?tab=${activeTab}`

  const chip = (on: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'}`

  return (
    <div className="mx-auto max-w-4xl py-10">
      <p className="kicker">Rankings</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">
        Quiz Leaderboards &amp; Ratings
      </h1>
      <QuizNav />

      {/* 4-Layer Tab Bar */}
      <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {LEADERBOARD_TABS.map((t) => {
          const on = t.id === activeTab
          return (
            <Link
              key={t.id}
              href={`/quiz/leaderboard?tab=${t.id}`}
              className={`border p-3 transition-colors ${
                on
                  ? 'border-ink bg-ink text-white'
                  : 'border-rule bg-paper hover:border-ink'
              }`}
            >
              <span className="kicker block font-bold">{t.label}</span>
              <span className={`mt-1 block text-[11px] ${on ? 'text-neutral-200' : 'text-neutral-500'}`}>
                {t.subtitle}
              </span>
            </Link>
          )
        })}
      </div>

      <ShareBar
        path={`/quiz/leaderboard?tab=${activeTab}${catId ? `&cat=${catId}` : ''}`}
        title={
          activeCat
            ? `${activeCat.title} Quiz Leaderboard — Kaskazini Intel`
            : 'Quiz Leaderboards & Ratings — Kaskazini Intel'
        }
      />

      {activeTab === 'solo' && (
        <div className="space-y-8">
          <section>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-1">
              <h2 className="kicker font-bold">Solo Skill Rating (Difficulty-Adjusted)</h2>
              <span className="text-[11px] text-neutral-500">Live from Play #1 · Starts at 1200</span>
            </div>
            {skillRows.length === 0 ? (
              <p className="kicker text-neutral-500">
                No rated solo plays yet. Complete any quiz while logged in to claim #1.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-sm border border-rule">
                <table className="w-full text-[13px]">
                  <thead className="bg-neutral-50 dark:bg-neutral-900">
                    <tr className="border-b border-rule text-left">
                      <th className="kicker px-4 py-3 text-neutral-500">#</th>
                      <th className="kicker px-4 py-3 text-neutral-500">Player</th>
                      <th className="kicker px-4 py-3 text-right text-neutral-500">Skill</th>
                      <th className="kicker px-4 py-3 text-right text-neutral-500">Rated</th>
                      <th className="kicker px-4 py-3 text-right text-neutral-500">Streak</th>
                    </tr>
                  </thead>
                  <tbody>
                    {skillRows.map((r, i) => (
                      <tr key={r.playerId} className="border-b border-rule last:border-0">
                        <td className="px-4 py-3 font-bold tabular-nums">{i + 1}</td>
                        <td className="px-4 py-3 font-bold">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link href={`/quiz/u/${encodeURIComponent(r.username)}`} className="hover:underline">
                              {r.username}
                            </Link>
                            <RankBadge rank={r.rank} />
                            <span className="text-[11px] font-normal text-neutral-500">{r.country}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums">
                          {r.soloRating}
                          {r.provisional && (
                            <span className="ml-1 text-[10px] font-normal text-neutral-500">prov</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-neutral-500">
                          {r.soloMatches}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-neutral-500">
                          {r.streakCount}d
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-1">
              <h2 className="kicker font-bold">Volume Points Board (Daily · Weekly · Monthly · Year Wrap)</h2>
              <span className="text-[11px] text-neutral-500">Public usernames only</span>
            </div>
            {categories.length > 0 && (
              <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
                <Link href={`/quiz/leaderboard?tab=solo&r=${v.id}`} className={chip(!catId)}>
                  All categories
                </Link>
                {categories.map((c) => (
                  <Link
                    key={c.id}
                    href={`/quiz/leaderboard?tab=solo&cat=${c.id}&r=${v.id}`}
                    className={chip(catId === Number(c.id))}
                  >
                    {c.title}
                  </Link>
                ))}
              </div>
            )}
            <RankTabs base={base} current={v.id} />
            <LeaderTable rows={volumeRows} showWon={false} />
          </section>
        </div>
      )}

      {activeTab === 'quizzes' && (
        <section>
          <p className="mb-4 text-sm text-neutral-700 dark:text-neutral-300">
            Every quiz tracks its own high-score board — highest score first, fastest completion
            time breaks ties. Open any quiz below to beat the mark.
          </p>
          {quizIndex.length === 0 ? (
            <p className="kicker text-neutral-500">No public quizzes published yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-sm border border-rule">
              <table className="w-full text-[13px]">
                <thead className="bg-neutral-50 dark:bg-neutral-900">
                  <tr className="border-b border-rule text-left">
                    <th className="kicker px-4 py-3 text-neutral-500">Quiz</th>
                    <th className="kicker px-4 py-3 text-right text-neutral-500">Avg %</th>
                    <th className="kicker px-4 py-3 text-right text-neutral-500">Plays</th>
                    <th className="kicker px-4 py-3 text-right text-neutral-500">Top score</th>
                  </tr>
                </thead>
                <tbody>
                  {quizIndex.map((q) => (
                    <tr key={q.quizId} className="border-b border-rule last:border-0">
                      <td className="px-4 py-3 font-bold">
                        <Link href={`/quiz/${q.slug}`} className="hover:underline">
                          {q.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-neutral-500">
                        {q.avgAccuracyPct}%
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-neutral-500">
                        {q.playCount}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {q.topUsername ? (
                          <span>
                            <strong>{q.topScore}</strong> · {fmtMs(q.topMs)} · {q.topUsername}
                          </span>
                        ) : (
                          <span className="text-neutral-500">No record yet</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'groups' && (
        <div className="space-y-8">
          <div className="flex flex-wrap gap-3">
            <Link href="/quiz/counties" className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">
              Full County Leaderboard →
            </Link>
            <Link href="/quiz/competitions" className="kicker border border-ink px-4 py-2 hover:bg-neutral-100">
              Leagues &amp; Tournaments →
            </Link>
            <Link href="/quiz/groups" className="kicker border border-ink px-4 py-2 hover:bg-neutral-100">
              Manage Groups →
            </Link>
          </div>

          <section>
            <h2 className="kicker mb-2 border-b border-ink pb-1 font-bold">
              Aggregate Kenya Counties (no individual profiles)
            </h2>
            <RankTabs base={base} current={v.id} />
            {countyRows.length === 0 ? (
              <p className="kicker text-neutral-500">No confirmed county scores for this period yet.</p>
            ) : (
              <div className="overflow-x-auto rounded-sm border border-rule">
                <table className="w-full text-[13px]">
                  <thead className="bg-neutral-50 dark:bg-neutral-900">
                    <tr className="border-b border-rule text-left">
                      <th className="kicker px-4 py-3 text-neutral-500">#</th>
                      <th className="kicker px-4 py-3 text-neutral-500">County</th>
                      <th className="kicker px-4 py-3 text-right text-neutral-500">Total pts</th>
                      <th className="kicker px-4 py-3 text-right text-neutral-500">Avg</th>
                      <th className="kicker px-4 py-3 text-right text-neutral-500">Players</th>
                    </tr>
                  </thead>
                  <tbody>
                    {countyRows.slice(0, 20).map((c, i) => (
                      <tr key={c.county} className="border-b border-rule last:border-0">
                        <td className="px-4 py-3 font-bold tabular-nums">{i + 1}</td>
                        <td className="px-4 py-3 font-bold">{c.county}</td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums">{c.totalScore}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-neutral-500">{c.avgScore}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-neutral-500">{c.playerCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <h2 className="kicker mb-2 border-b border-ink pb-1 font-bold">
              Opted-in Groups by County
            </h2>
            {groupRows.length === 0 ? (
              <p className="kicker text-neutral-500">No groups have opted into the county board yet.</p>
            ) : (
              <div className="overflow-x-auto rounded-sm border border-rule">
                <table className="w-full text-[13px]">
                  <thead className="bg-neutral-50 dark:bg-neutral-900">
                    <tr className="border-b border-rule text-left">
                      <th className="kicker px-4 py-3 text-neutral-500">#</th>
                      <th className="kicker px-4 py-3 text-neutral-500">Group</th>
                      <th className="kicker px-4 py-3 text-neutral-500">County</th>
                      <th className="kicker px-4 py-3 text-right text-neutral-500">Total pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupRows.slice(0, 20).map((g, i) => (
                      <tr key={g.groupId} className="border-b border-rule last:border-0">
                        <td className="px-4 py-3 font-bold tabular-nums">{i + 1}</td>
                        <td className="px-4 py-3 font-bold">{g.name}</td>
                        <td className="px-4 py-3 text-neutral-500">{g.county}</td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums">{g.totalScore}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'arena' && (
        <section className="space-y-4">
          <div className="border border-rule bg-neutral-50 p-4 dark:bg-neutral-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="kicker text-neutral-500">1v1 Arena Elo</p>
                <p className="text-sm text-neutral-700 dark:text-neutral-300">
                  {eloStatus.active
                    ? 'Head-to-head Elo is live. Ratings auto-update the moment both players finish a 1v1 challenge.'
                    : `Arena Elo unlocks once ${eloStatus.minThreshold} players are active in a rolling 7-day window. Right now: ${eloStatus.activeLast7Days}/${eloStatus.minThreshold}. Meanwhile, your Solo Skill Rating is live from Day 1!`}
                </p>
              </div>
              <Link href="/quiz/challenge" className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">
                Play 1v1 →
              </Link>
            </div>
            {!eloStatus.active && (
              <div className="mt-3 h-2 w-full bg-neutral-200 dark:bg-neutral-800">
                <div
                  className="h-2 bg-accent"
                  style={{
                    width: `${Math.min(100, Math.round((eloStatus.activeLast7Days / eloStatus.minThreshold) * 100))}%`,
                  }}
                />
              </div>
            )}
          </div>

          {eloRows.length === 0 ? (
            <p className="kicker text-neutral-500">No rated 1v1 matches completed yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-sm border border-rule">
              <table className="w-full text-[13px]">
                <thead className="bg-neutral-50 dark:bg-neutral-900">
                  <tr className="border-b border-rule text-left">
                    <th className="kicker px-4 py-3 text-neutral-500">#</th>
                    <th className="kicker px-4 py-3 text-neutral-500">Player</th>
                    <th className="kicker px-4 py-3 text-right text-neutral-500">Elo</th>
                    <th className="kicker px-4 py-3 text-right text-neutral-500">Matches</th>
                  </tr>
                </thead>
                <tbody>
                  {eloRows.map((r, i) => (
                    <tr key={r.playerId} className="border-b border-rule last:border-0">
                      <td className="px-4 py-3 font-bold tabular-nums">{i + 1}</td>
                      <td className="px-4 py-3 font-bold">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/quiz/u/${encodeURIComponent(r.username)}`} className="hover:underline">
                            {r.username}
                          </Link>
                          <RankBadge rank={r.rank} />
                          <span className="text-[11px] font-normal text-neutral-500">{r.country}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {r.eloRating}
                        {r.provisional && (
                          <span className="ml-1 text-[10px] font-normal text-neutral-500">prov</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-neutral-500">
                        {r.eloMatches}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <div className="mt-8 border-t border-rule pt-4">
        <Link href="/quiz" className="kicker underline">
          Play a quiz to climb the board →
        </Link>
      </div>
    </div>
  )
}
