/**
 * BuyTicketButton.tsx
 * The "Buy ticket" button on a fixture. It is a plain link to /go/ticket/[match], which counts the
 * click and sends the visitor to the ticket website, so the real link is never in the page. It
 * opens in a new tab and says plainly that it leads to an external site, naming the platform and
 * its website. A plain <a> (not next/link) so the browser never prefetches it: a prefetch would
 * count as a click. `source` says where the button is (livescores or competition).
 */
import type { BuyTicket } from '@/lib/ticketInfo'

export function BuyTicketButton({
  matchId,
  ticket,
  source,
  name,
}: {
  matchId: number
  ticket: BuyTicket
  source: 'livescores' | 'competition'
  name: string
}) {
  const where = ticket.platform ? `${ticket.platform} (${ticket.host})` : ticket.host
  return (
    <div className="text-center">
      <a
        href={`/go/ticket/${matchId}?from=${source}`}
        target="_blank"
        rel="noopener nofollow"
        aria-label={`Buy a ticket for ${name}. Opens ${where}, an external website, in a new tab.`}
        className="kicker inline-block border border-ink px-3 py-1 hover:bg-ink hover:text-white"
      >
        Buy ticket ↗
      </a>
      <span className="kicker mt-1 block text-neutral-400">External site: {where}</span>
    </div>
  )
}
