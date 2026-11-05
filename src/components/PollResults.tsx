/**
 * PollResults.tsx
 * The results of a poll: for every question, the winner (or joint winners), the branded chart
 * (SVG with the Kaskazini Intel wordmark), a "Download image" link, and a table of answers with
 * votes and percentages. Open questions show the top 10 answers and say how many more exist.
 */
import { pollChartSvg } from '@/lib/pollChart'
import { winnerText, type Tally } from '@/lib/polls'

export function PollResults({
  poll,
  tallies,
  host,
}: {
  poll: any
  tallies: Tally[]
  host: string
}) {
  return (
    <div>
      {tallies.map((t, i) => {
        const shown = t.rows.slice(0, 10)
        const more = Math.max(0, t.rows.length - shown.length)
        const svg = pollChartSvg({
          pollTitle: poll.title,
          question: t.prompt,
          rows: shown,
          respondents: t.respondents,
          winnerKeys: t.winners.map((w) => w.key),
          host,
          more,
        })
        return (
          <section key={t.key} className="mb-10 border-t-4 border-ink pt-3">
            <p className="kicker text-neutral-500">
              Question {i + 1} of {tallies.length}
            </p>
            <h3 className="headline text-3xl">{t.prompt}</h3>
            <p className="kicker mb-3 mt-1 inline-block bg-accent px-2 py-1 text-white">
              {winnerText(t)}
            </p>

            <div
              className="overflow-hidden border border-rule bg-white"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <p className="kicker mt-2">
              <a href={`/polls/${poll.slug}/chart/${t.key}?download=1`} className="underline">
                Download image
              </a>
            </p>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-1 pr-3">Answer</th>
                    <th className="py-1 pr-3 text-right">Votes</th>
                    <th className="py-1 text-right">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.key} className="border-b border-rule">
                      <td className="py-2 pr-3">
                        {r.label}
                        {t.winners.some((w) => w.key === r.key) && (
                          <span className="kicker ml-2 text-accent">Winner</span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-right">{r.count}</td>
                      <td className="py-2 text-right">{r.pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {more > 0 && <p className="kicker mt-2 text-neutral-500">+ {more} more answers</p>}
              {shown.length === 0 && <p className="kicker text-neutral-500">No answers yet.</p>}
            </div>
          </section>
        )
      })}
    </div>
  )
}
