import { ALL_PLAYERS } from '@/lib/types'
import { placingTurnIndex } from '@/store/actions'

export default function PlacementSequence({ labels }: { labels: string[] }) {
  const count = labels.length
  const order = Array.from({ length: count * 2 }, (_, i) => placingTurnIndex(i, count))
  return (
    <>
      <span className="sequence seat-symbols" aria-hidden="true">
        {order.map((idx, turn) => (
          <span key={turn}>
            <i data-player={ALL_PLAYERS[idx]} />
          </span>
        ))}
      </span>
      <span className="sr-only">{order.map((idx) => labels[idx]).join(', ')}</span>
    </>
  )
}
