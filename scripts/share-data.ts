import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Artwork } from '../src/components/Board/Artwork'
import { languages, shareImage } from '../src/site'
import { showcase } from '../src/utils/showcase'

console.log(
  JSON.stringify({
    board: renderToStaticMarkup(createElement(Artwork, { style: 'ink', board: showcase.board })),
    cards: languages.map((lang) => ({
      file: shareImage(lang),
      lang: lang.code,
      title: lang.translation.menu.title.split(' · ')[1] ?? 'Territory Game',
      modes: lang.translation.menu.mode,
    })),
  }),
)
