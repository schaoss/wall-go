import clsx from 'clsx'
import { playerColorClass } from '@/lib/color'
import type { Phase, Player, Pos, WallDir } from '@/lib/types'
import { getLegalWallActions } from '@/utils/wall'
import WallButton from './WallButton'
import { useTranslation } from 'react-i18next'
import { getPosKey } from '@/utils/region'

export interface CellProps {
  x: number
  y: number
  cell: import('@/lib/types').Cell
  isSel: boolean
  phase: Phase
  turn: Player
  legal: Set<string>
  selectStone?: (pos: Pos) => void
  placeStone?: (pos: Pos) => void
  moveTo?: (pos: Pos) => void
  buildWall?: (pos: Pos, dir: WallDir) => void
  board: import('@/lib/types').Cell[][]
  boardSize: number
  // 新增: 領地資訊
  territoryOwner?: Player | null
}

export default function Cell({
  x,
  y,
  cell,
  isSel,
  phase,
  turn,
  legal,
  selectStone,
  placeStone,
  moveTo,
  buildWall,
  board,
  boardSize,
  territoryOwner,
}: CellProps) {
  const posKey = getPosKey({ x, y })
  const { t } = useTranslation()
  const square = String.fromCharCode(65 + x) + (boardSize - y)
  return (
    <div
      className={clsx(
        'relative aspect-square border border-zinc-300 dark:border-zinc-700 overflow-visible rounded-lg',
        'transition-all duration-300',
        'flex items-center justify-center',
        // 結算時只顯示領地顏色，不加預設底色
        phase !== 'finished' && !territoryOwner && 'bg-white/70 dark:bg-zinc-900/70',
        !cell.stone && phase === 'placing' && 'hover:bg-amber-100/60 dark:hover:bg-zinc-800/40',
        legal.has(`${x},${y}`) && 'hover:bg-emerald-200/40 dark:hover:bg-emerald-900/40',
        // 只要 territoryOwner 有值就上色
        territoryOwner === 'R' && 'bg-rose-100 dark:bg-rose-900/60',
        territoryOwner === 'B' && 'bg-indigo-100 dark:bg-indigo-900/60',
      )}
      data-testid={`cell-${x}-${y}`}
      data-cell-x={x}
      data-cell-y={y}
    >
      {/* 牆動畫 */}
      {cell.wallTop && (
        <div className="absolute left-0 top-0 w-full h-1/2 flex items-start justify-center pointer-events-none">
          <div
            className={clsx(
              playerColorClass(cell.wallTop),
              'shadow-md transition-all duration-300 rounded',
              'border border-zinc-200 dark:border-zinc-700',
            )}
            style={{
              width: '85%',
              height: '7px',
              marginTop: '-5px',
              zIndex: 2,
            }}
          />
        </div>
      )}
      {cell.wallLeft && (
        <div className="absolute top-0 left-0 h-full w-1/2 flex items-center justify-start pointer-events-none">
          <div
            className={clsx(
              playerColorClass(cell.wallLeft),
              'shadow-md transition-all duration-300 rounded',
              'border border-zinc-200 dark:border-zinc-700',
            )}
            style={{
              height: '85%',
              width: '7px',
              marginLeft: '-5px',
              zIndex: 2,
            }}
          />
        </div>
      )}

      {/* 石子動畫 */}
      {cell.stone && (
        <button
          aria-label={t(cell.stone === 'R' ? 'game.red' : 'game.blue') + ' ' + square}
          aria-pressed={isSel}
          disabled={!selectStone || cell.stone !== turn || phase !== 'playing'}
          key={cell.stone + '-' + x + '-' + y}
          className={clsx(
            'rounded-full',
            isSel && 'ring-2 ring-offset-2 ring-amber-500',
            playerColorClass(cell.stone),
            'shadow-lg drop-shadow-md',
            'transition-all duration-300',
            'hover:scale-110',
            'flex items-center justify-center',
            'border border-zinc-200 dark:border-zinc-700',
            'animate-stone-move',
            // 只有輪到該玩家時才是 pointer
            phase === 'playing' && cell.stone === turn ? 'cursor-pointer' : 'cursor-default',
          )}
          style={{
            width: '70%',
            height: '70%',
            minWidth: '24px',
            minHeight: '24px',
            maxWidth: '60px',
            maxHeight: '60px',
          }}
          onClick={() =>
            phase === 'playing' && cell.stone === turn && selectStone && selectStone({ x, y })
          }
        />
      )}

      {/* Empty cell animation for placing phase */}
      {placeStone && !cell.stone && phase === 'placing' && (
        <button
          className="absolute inset-0 bg-transparent hover:bg-amber-100/60 cursor-pointer transition-all duration-200 rounded-lg"
          aria-label={t('game.place') + ' ' + square}
          onClick={() => placeStone({ x, y })}
        />
      )}

      {/* Legal move cell animation */}
      {moveTo && legal.has(posKey) && (
        <button
          className="absolute inset-0 bg-emerald-400/20 hover:bg-emerald-400/60 cursor-pointer transition-all duration-200 animate-pulse rounded-lg"
          aria-label={t('game.move') + ' ' + square}
          onClick={() => moveTo({ x, y })}
        />
      )}

      {buildWall &&
        isSel &&
        getLegalWallActions(board, x, y).map(
          ({ dir }) =>
            dir && (
              <WallButton
                key={dir}
                dir={dir}
                x={x}
                y={y}
                turn={turn}
                onBuild={(direction) => buildWall({ x, y }, direction)}
              />
            ),
        )}
    </div>
  )
}
