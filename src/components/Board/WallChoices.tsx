import { useTranslation } from 'react-i18next'
import type { WallDir } from '@/lib/types'
import { wallArrow } from '@/utils/aiTrace'

export default function WallChoices({
  dirs,
  choose,
}: {
  dirs: WallDir[]
  choose: (dir: WallDir) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="directions">
      {dirs.map((dir) => (
        <button type="button" key={dir} data-direction={dir} onClick={() => choose(dir)}>
          <span aria-hidden="true">{wallArrow[dir]}</span> {t('game.wall.' + dir)}
        </button>
      ))}
    </div>
  )
}
