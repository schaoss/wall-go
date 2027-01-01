import type { TFunction } from 'i18next'
import { colorName } from '@/lib/playerNames'
import type { Cell as Square, GameSnapshot, Player, Pos, WallDir } from '@/lib/types'
import { squareName } from '@/utils/region'
import { getLegalWallActions } from '@/utils/wall'
import type { BoardInput } from './Board'
import WallButton from './WallButton'

interface CellProps extends BoardInput, Pick<GameSnapshot, 'board' | 'phase' | 'turn'> {
  t: TFunction
  keyboard: boolean
  cell: Square
  pos: Pos
  selected: boolean
  canBreak: boolean
  legal: boolean
  territory: Player | null
  guide: boolean
  guideDirs?: WallDir[]
}

export default function Cell({
  t,
  keyboard,
  board,
  cell,
  pos,
  phase,
  turn,
  selected,
  canBreak,
  legal,
  territory,
  guide,
  guideDirs,
  selectStone,
  placeStone,
  moveTo,
  buildWall,
}: CellProps) {
  const { x, y } = pos
  const square = squareName(pos)
  const { stone } = cell
  const builds = stone === turn && phase === 'playing' ? getLegalWallActions(board, x, y) : []
  const canSelect = !!selectStone && (builds.length > 0 || canBreak)
  const color = (side: Player) => colorName(t, side)
  const walls = {
    top: cell.wallTop,
    left: cell.wallLeft,
    bottom: board[y + 1]?.[x].wallTop,
    right: board[y][x + 1]?.wallLeft,
  }
  const edges = Object.entries(walls).flatMap(([dir, side]) =>
    side ? [t('game.wall.' + dir) + ' ' + color(side)] : [],
  )
  const label = [
    square,
    stone ? color(stone) : t('game.board.empty'),
    territory && t('game.board.territory') + ' ' + color(territory),
    edges.length && t('game.board.walls') + ' ' + edges.join(', '),
    placeStone && !stone && t('game.place'),
    legal && moveTo && t('game.move') + ' ' + square,
    canSelect && t('game.select'),
    selected && builds.length && t('game.build'),
  ]
    .filter(Boolean)
    .join(' · ')
  const tabIndex = keyboard ? -1 : undefined
  return (
    <div
      role={keyboard ? 'gridcell' : 'group'}
      aria-label={label}
      aria-selected={keyboard ? selected : undefined}
      tabIndex={keyboard ? (x === 0 && y === 0 ? 0 : -1) : undefined}
      className="square"
      data-testid={'cell-' + x + '-' + y}
      data-cell-x={x}
      data-cell-y={y}
      data-owner={territory}
      data-guide={(guide && !guideDirs) || undefined}
    >
      {stone && (
        <button
          tabIndex={tabIndex}
          type="button"
          className="stone rounded-full"
          data-player={stone}
          aria-label={color(stone) + ' ' + square}
          aria-pressed={selected}
          disabled={!canSelect}
          onClick={() => selectStone?.(pos)}
        />
      )}
      {placeStone && !stone && phase === 'placing' && (
        <button
          tabIndex={tabIndex}
          type="button"
          className="place-target"
          aria-label={t('game.place') + ' ' + square}
          onClick={() => placeStone(pos)}
        />
      )}
      {moveTo && legal && (
        <button
          tabIndex={tabIndex}
          type="button"
          className="move-target"
          aria-label={t('game.move') + ' ' + square}
          onClick={() => moveTo(pos)}
        />
      )}
      {buildWall &&
        selected &&
        builds.map(
          ({ dir }) =>
            dir &&
            (!guideDirs || guideDirs.includes(dir)) && (
              <WallButton
                tabIndex={tabIndex}
                key={dir}
                dir={dir}
                square={square}
                onBuild={() => buildWall(pos, dir)}
              />
            ),
        )}
    </div>
  )
}
