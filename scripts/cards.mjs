// Generate link previews with the same Ink on Paper renderer used in play.
// Run with Chromium and Noto Serif CJK installed, then review the PNGs.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'

const { board, cards } = JSON.parse(
  execFileSync('bun', ['--tsconfig-override', './tsconfig.app.json', 'scripts/share-data.ts']),
)
writeFileSync('public/board.svg', board + '\n')
const browser = await chromium.launch({
  executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  for (const { lang, title, modes, file, guideFile, topics, rules } of cards) {
    await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
 *{box-sizing:border-box}
 body{margin:0;width:1200px;height:630px;background:#f6f0e3;color:#292d2b;display:flex;align-items:center;padding:0 50px 0 80px}
 main{flex:1;position:relative}
 svg{width:526px}
 h1,h2{margin:0;font-family:'Liberation Serif','Noto Serif CJK TC',serif}
 :lang(ko) h2 {font-family:'Noto Serif CJK KR',serif}
 :lang(ja) h2 {font-family:'Noto Serif CJK JP',serif}
 :lang(zh-Hans) h2 {font-family:'Noto Serif CJK SC',serif}
 h1{font-size:146px;letter-spacing:-8px;line-height:1.1;margin:44px 0 6px -6px}
 h1 span{color:#b53b29}
 h2{font-size:50px;letter-spacing:.1em;font-weight:600;line-height:1.45}
 :lang(en) h2,:lang(es) h2{letter-spacing:.015em}
 header,footer{display:flex;gap:19px;align-items:center;font:500 26px/1.2 'Liberation Sans',sans-serif}
 header{letter-spacing:.12em;font-weight:600;font-size:21px;color:#645c4b}
 header::before{content:'';width:70px;height:3px;background:#b53b29}
 footer{margin-top:59px;color:#244974;font-weight:600}
 footer i{display:block;width:6px;height:6px;border-radius:50%;background:#ad9876}
 </style>
 <body><main><header>7 × 7</header><h1>Wall <span>Go</span></h1><h2></h2><footer><span></span><i></i><span></span></footer></main>${board}</body></html>`)
    for (const [output, heading, left, right] of [
      [file, title, modes.pvp, modes.ai],
      [guideFile, rules, topics[1], topics[3]],
    ]) {
      await page.evaluate(
        async ({ heading, left, right }) => {
          document.querySelector('h2').textContent = heading
          const labels = document.querySelectorAll('footer span')
          labels[0].textContent = left
          labels[1].textContent = right
          await document.fonts.ready
        },
        { heading, left, right },
      )
      await page.screenshot({ path: 'public/' + output })
    }
  }
} finally {
  await browser.close()
}
