import {
  BOARD_SIZE,
  type AiLevel,
  type GameSnapshot,
  type Player,
  type PlayerAction,
} from '@/lib/types'
import { applyAction, legalTurns } from '@/utils/rules'
import { distanceGrid, size, unreachable } from './distances'
import { WIN } from './evaluation'

// Each component belongs to the corresponding seat in players. Only a
// tied leader draws. The remaining players still lose when the leaders tie.
export function multiplayerScorer(players: Player[]) {
  const grid = distanceGrid()
  const sources = players.map(() => [] as number[])
  const distances = players.map(() => new Uint8Array(size))
  const count = players.length
  return (s: GameSnapshot): number[] => {
    if (s.result) {
      const { winner, score, largest } = s.result
      if (winner) return players.map((p) => (p === winner ? WIN : -WIN))
      const total = Math.max(...players.map((p) => score[p]!))
      const biggest = Math.max(...players.filter((p) => score[p] === total).map((p) => largest[p]!))
      return players.map((p) => (score[p] === total && largest[p] === biggest ? 0 : -WIN))
    }
    grid.load(s.board)
    for (const stones of sources) stones.length = 0
    for (let y = 0; y < BOARD_SIZE; y++)
      for (let x = 0; x < BOARD_SIZE; x++) {
        const player = s.board[y][x].stone
        if (player) sources[players.indexOf(player)].push(y * BOARD_SIZE + x)
      }
    for (let j = 0; j < count; j++) grid.distances(sources[j], distances[j])

    // Divide contested ground between the closest colors. Enclosed ground
    // earns a premium but can still be reopened by an unused break.
    const value = players.map((p) => (s.breaksUsed.includes(p) ? 0 : 1.5))
    for (let i = 0; i < size; i++) {
      let nearest = unreachable,
        tied = 0,
        reachable = 0
      for (let j = 0; j < count; j++) {
        const d = distances[j][i]
        if (d === unreachable) continue
        reachable++
        if (d < nearest) {
          nearest = d
          tied = 1
        } else if (d === nearest) tied++
      }
      if (!reachable) continue
      const share = (reachable === 1 && s.phase === 'playing' ? 1.45 : 1) / tied
      for (let j = 0; j < count; j++) {
        const d = distances[j][i]
        if (d === nearest) value[j] += share
        if (d === 1 && nearest > 0) value[j] += 0.16
        // In setup a lone color reaches every square. Prefer central coverage.
        if (s.phase === 'placing' && d <= 2) value[j] += 0.12
      }
    }
    return value.map((own, j) => {
      let strongest = 0,
        others = 0
      for (let k = 0; k < count; k++)
        if (k !== j) {
          strongest = Math.max(strongest, value[k])
          others += value[k]
        }
      return own - 0.6 * strongest - (0.4 * others) / (count - 1)
    })
  }
}

interface Node {
  action: PlayerAction
  state: GameSnapshot
  value: number[]
  replies?: Node[]
}

export function chooseMultiplayer(
  s: GameSnapshot,
  level: AiLevel,
  random: () => number,
  deadline: number,
) {
  const actions = legalTurns(s)
  const pick = (n: number) => Math.floor(random() * n)
  let best: PlayerAction | undefined = actions[pick(actions.length)]
  let depth = 0
  const report = (timedOut = false) => ({ action: best, depth, timedOut })
  if (!best) return report()
  const evaluate = multiplayerScorer(s.players)
  const stop = Symbol()
  function check() {
    if (performance.now() >= deadline) throw stop
  }

  // Rank for the player actually on turn, including repeated placements
  // and skipped seats. Keep only the shortlisted positions between iterations.
  function rank(state: GameSnapshot, choices: PlayerAction[]) {
    const seat = state.players.indexOf(state.turn)
    const nodes: Node[] = []
    for (const action of choices) {
      check()
      const next = applyAction(state, action)!
      const node = { action, state: next, value: evaluate(next) }
      if (node.value[seat] === WIN) return [node]
      nodes.push(node)
    }
    return nodes.sort((a, b) => b.value[seat] - a.value[seat])
  }

  // Maxⁿ propagates the entire vector of the acting player's preferred
  // continuation. A rival never chooses a move on behalf of another seat.
  function search(node: Node, remaining: number): number[] {
    check()
    if (!remaining || node.state.result) return node.value
    const next = node.state
    const replies = (node.replies ??= rank(next, legalTurns(next)).slice(0, 3))
    if (!replies.length) return node.value
    return bestLine(replies, next.players.indexOf(next.turn), remaining).value
  }
  function bestLine(nodes: Node[], seat: number, plies: number) {
    let choice = nodes[0]
    let value = search(choice, plies - 1)
    for (let i = 1; i < nodes.length && value[seat] !== WIN; i++) {
      const v = search(nodes[i], plies - 1)
      if (v[seat] > value[seat]) {
        choice = nodes[i]
        value = v
      }
    }
    return { choice, value }
  }
  try {
    const choices =
      level === 'beginner'
        ? Array.from({ length: 4 }, () => actions[pick(actions.length)])
        : actions
    const ordered = rank(s, choices)
    const root = ordered.slice(0, level === 'hard' ? 10 : 8)
    const seat = s.players.indexOf(s.turn)
    best = root[0].action
    depth = 1
    if (level === 'beginner' || root[0].value[seat] === WIN) return report()
    if (level === 'easy') {
      const close = root.filter((n) => root[0].value[seat] - n.value[seat] < 3)
      best = close[pick(close.length)].action
      return report()
    }
    const horizon = level === 'hard' ? 4 : 2
    for (let target = 2; target <= horizon; target++) {
      const result = bestLine(root, seat, target)
      if (result.value[seat] > -WIN) {
        best = result.choice.action
      } else if (target === 2) {
        // If every shortlisted move concedes immediately, try lower-ranked
        // defenses. Keep this escape even if deeper play predicts a loss.
        for (const extra of ordered.slice(root.length)) {
          if (search(extra, 1)[seat] > -WIN) {
            root.push(extra)
            best = extra.action
            break
          }
        }
      }
      depth = target
    }
  } catch (error) {
    if (error !== stop) throw error
    return report(true)
  }
  return report()
}
