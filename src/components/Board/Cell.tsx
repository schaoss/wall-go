import { useTranslation } from 'react-i18next'
import type { Cell as Square, GameSnapshot, Player, Pos, WallDir } from '@/lib/types'
import { squareName } from '@/utils/region'
import { getLegalWallActions } from '@/utils/wall'
import type { BoardInput } from './Board'
import WallButton from './WallButton'

interface CellProps extends BoardInput, Pick<GameSnapshot, 'board' | 'phase' | 'turn'> {
  cell: Square
  pos: Pos
  selected: boolean
  legal: boolean
  territory: Player | null
  guide: boolean
  guideDir?: WallDir
}

export default function Cell({
  board,
  cell,
  pos,
  phase,
  turn,
  selected,
  legal,
  territory,
  guide,
  guideDir,
  selectStone,
  placeStone,
  moveTo,
  buildWall,
}: CellProps) {
  const { t } = useTranslation()
  const { x, y } = pos
  const square = squareName(pos)
  const { stone, wallTop, wallLeft } = cell
  const canSelect =
    !!selectStone &&
    stone === turn &&
    phase === 'playing' &&
    getLegalWallActions(board, x, y).length > 0
  return (
    <div
      className="square"
      data-testid={'cell-' + x + '-' + y}
      data-cell-x={x}
      data-cell-y={y}
      data-owner={territory}
      data-guide={(guide && !guideDir) || undefined}
    >
      {wallTop && <span className="wall top" data-player={wallTop} />}
      {wallLeft && <span className="wall left" data-player={wallLeft} />}
      {stone && (
        <button
          type="button"
          className="stone rounded-full"
          data-player={stone}
          aria-label={t(stone === 'R' ? 'game.red' : 'game.blue') + ' ' + square}
          aria-pressed={selected}
          disabled={!canSelect}
          onClick={() => selectStone?.(pos)}
        />
      )}
      {placeStone && !stone && phase === 'placing' && (
        <button
          type="button"
          className="place-target"
          aria-label={t('game.place') + ' ' + square}
          onClick={() => placeStone(pos)}
        />
      )}
      {moveTo && legal && (
        <button
          type="button"
          className="move-target"
          aria-label={t('game.move') + ' ' + square}
          onClick={() => moveTo(pos)}
        />
      )}
      {buildWall &&
        selected &&
        getLegalWallActions(board, x, y).map(
          ({ dir }) =>
            dir &&
            (!guideDir || dir === guideDir) && (
              <WallButton key={dir} dir={dir} square={square} onBuild={() => buildWall(pos, dir)} />
            ),
        )}
    </div>
  )
}
