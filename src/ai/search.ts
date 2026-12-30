import {
  BOARD_SIZE,
  type AiLevel,
  type Cell,
  type GameSnapshot,
  type Player,
  type PlayerAction,
} from '@/lib/types'
import { legalTurns, applyAction } from '@/utils/rules'

export const budgets = { practice: 500, easy: 1000, middle: 2000, hard: 3500 }
const n = BOARD_SIZE
const unseen = n * n + 1
const win = 10000

// Multi-source distances measure both uncontested territory (one side can't
// reach it) and which side can reach a disputed square sooner.
function distance(board: Cell[][], player: Player) {
  const d = new Uint8Array(n * n).fill(unseen)
  const queue = new Uint8Array(n * n)
  let end = 0
  function add(id: number, depth: number) {
    if (d[id] !== unseen) return
    d[id] = depth
    queue[end++] = id
  }
  let mobility = 0
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (board[y][x].stone === player) add(y * n + x, 0)
  for (let i = 0; i < end; i++) {
    const id = queue[i],
      x = id % n,
      y = Math.floor(id / n),
      next = d[id] + 1
    if (d[id] === 1 && !board[y][x].stone) mobility++
    if (x && !board[y][x].wallLeft) add(id - 1, next)
    if (y && !board[y][x].wallTop) add(id - n, next)
    if (x < n - 1 && !board[y][x + 1].wallLeft) add(id + 1, next)
    if (y < n - 1 && !board[y + 1][x].wallTop) add(id + n, next)
  }
  return { d, mobility }
}

// All values have a fixed perspective. Consecutive blue placements do not
// invert the evaluation. A completed game always uses the real tiebreak.
export function evaluate(s: GameSnapshot) {
  if (s.result?.finished) return s.result.winner === 'R' ? win : s.result.winner === 'B' ? -win : 0
  const red = distance(s.board, 'R'),
    blue = distance(s.board, 'B')
  let score = (red.mobility - blue.mobility) * 0.35
  for (let i = 0; i < n * n; i++) {
    const a = red.d[i],
      b = blue.d[i]
    if (a === b) continue
    const margin = Math.abs(b - a)
    const weight = a === unseen || b === unseen ? 2 : 0.6 + 0.18 * Math.min(4, margin)
    score += Math.sign(b - a) * weight
  }
  return score
}

interface Candidate {
  action: PlayerAction
  state: GameSnapshot
  score: number
}

export function choose(
  s: GameSnapshot,
  level: AiLevel,
  random = Math.random,
  limit = budgets[level] * 0.75,
) {
  const deadline = performance.now() + limit
  const actions = legalTurns(s)
  const pick = (length: number) => Math.floor(random() * length)
  let best: PlayerAction | undefined = actions[pick(actions.length)]
  let depth = 0
  const report = (timedOut = false) => ({ action: best, depth, timedOut })
  if (!best || level === 'practice') return report()
  const stop = Symbol()
  function check() {
    if (performance.now() >= deadline) throw stop
  }
  // Cache ordered child lists, never alpha-beta bounds. Keep only the beam.
  const cache = new Map<string, Candidate[]>()
  function candidates(state: GameSnapshot, choices: PlayerAction[], width: number) {
    const key =
      state.turn +
      state.phase +
      state.board
        .map((row) =>
          row
            .map((c) =>
              String.fromCharCode(
                65 +
                  Number(!!c.wallTop) +
                  2 * Number(!!c.wallLeft) +
                  (c.stone === 'R' ? 4 : c.stone === 'B' ? 8 : 0),
              ),
            )
            .join(''),
        )
        .join('')
    const cached = cache.get(key)
    if (cached) return cached
    const children: Candidate[] = []
    for (const action of choices) {
      check()
      const next = applyAction(state, action)!
      const score = evaluate(next)
      children.push({ action, state: next, score })
    }
    const sign = state.turn === 'R' ? 1 : -1
    children.sort((a, b) => sign * (b.score - a.score))
    const top = children.slice(0, width)
    cache.set(key, top)
    return top
  }
  function search(node: Candidate, remaining: number, alpha: number, beta: number): number {
    check()
    if (!remaining || node.state.result) return node.score
    const max = node.state.turn === 'R'
    let value = max ? -Infinity : Infinity
    for (const child of candidates(node.state, legalTurns(node.state), 4)) {
      const v = search(child, remaining - 1, alpha, beta)
      value = max ? Math.max(v, value) : Math.min(v, value)
      if (max) alpha = Math.max(alpha, value)
      else beta = Math.min(beta, value)
      if (alpha >= beta) break
    }
    return value
  }
  try {
    // Easy samples a few options. Medium compares the whole board but
    // occasionally chooses a close alternative. Hard anticipates replies.
    if (level === 'easy') {
      const sample = Array.from({ length: 4 }, () => actions[pick(actions.length)])
      best = candidates(s, sample, 1)[0].action
      depth = 1
      return report()
    }
    const root = candidates(s, actions, 8)
    best = root[0].action
    depth = 1
    if (level === 'middle') {
      const close = root.filter((node) => Math.abs(node.score - root[0].score) < 3)
      best = close[pick(close.length)].action
      return report()
    }
    if (Math.abs(root[0].score) === win) return report()
    const max = s.turn === 'R'
    for (let target = 2; target <= 3; target++) {
      let value = max ? -Infinity : Infinity
      let choice: PlayerAction = best
      for (const node of root) {
        const score = search(node, target - 1, max ? value : -Infinity, max ? Infinity : value)
        if (max ? score > value : score < value) {
          value = score
          choice = node.action
        }
      }
      // Commit only after the entire iteration, even when the deeper score is worse.
      best = choice
      depth = target
      if (Math.abs(value) === win) break
    }
  } catch (error) {
    if (error !== stop) throw error
    return report(true)
  }
  return report()
}
