# Wall Go

**[Play Wall Go](https://wallgo.garyc.fyi/)** · [繁體中文](https://wallgo.garyc.fyi/zh-Hant/) · [简体中文](https://wallgo.garyc.fyi/zh-Hans/) · [日本語](https://wallgo.garyc.fyi/ja/) · [한국어](https://wallgo.garyc.fyi/ko/) · [Español](https://wallgo.garyc.fyi/es/)

Move a stone, build a wall and claim territory on a 7×7 board. Play for free in a browser on a phone, tablet or desktop. No account is required.

[![Wall Go on a 7×7 board with red and blue stones and walls](./public/share.png)](https://wallgo.garyc.fyi/)

## Start a game

- **Play vs AI** lets you choose a difficulty and play first as Red, second as Blue or a random color. Selecting a side starts the match.
- **2 Players** starts a local game. Take turns on the same device. During setup, Blue places twice in a row.
- **Guided tutorial** follows one game from setup to scoring. Use the edge and a blue wall to claim four squares, count the points, choose which stone can expand and close the last passage between the colors. Try another move to see what changes. You can go back or restart without a timer.
- **[Game Rules](https://wallgo.garyc.fyi/rules/)** opens the illustrated guide with an example of scoring and tiebreaks. During a game, rules open in a dialog with the live turn clock.
- **Touch controls** let you tap a destination to move or a line to build. Tap your selected stone again before moving to deselect it and see the AI replay. After moving, finish with the same stone.
- **Back** closes an open dialog or asks before leaving a live match. The clock continues in the exit dialog. If time runs out, the game reports the automatic placement or wall.
- **Board style** previews Classic, The Chamber, Ink on Paper and Night Play. The grid icon changes the board and the site's typography, background, buttons and dialogs together. The browser remembers this choice independently of light or dark mode. Your turn and clock stay intact.
- **Go to the endgame** plays five legal turns from the current lesson. You can skip playback, go back to watch again or use reduced motion to jump straight to the final puzzle.
- The home screen shows **AI vs AI**. Both sides play on Easy, starting from a ten-turn example. After scoring, the next game starts with the opening placements. Use the pause and play button to control the demo. With reduced motion enabled it starts paused.

### 牆壁圍棋快速入門

[打開繁體中文版](https://wallgo.garyc.fyi/zh-Hant/)，選「雙人對戰」共用一台裝置，或選「挑戰 AI」後挑選難度和先後手。開局依紅、藍、藍、紅的順序各補一子。接著每回合選一顆己方棋子，原地不動或移動一至兩步，再築一道牆。移動和築牆共用 90 秒。當紅藍雙方完全隔開時，領地多的一方獲勝。同分先比最大單塊領地，仍相同則和局。

第一次玩可以先看[圖解規則與計分範例](https://wallgo.garyc.fyi/zh-Hant/rules/)，或選「互動教學」。先借用棋盤邊界和藍方的牆，從外側替角落的紅子圈出四格，再試著算分、選一顆能往中央走的棋子，最後親手築牆結束對局。選錯可以查看這一步的結果，再回到原來的局面重試。

格子中央的記號是移動目標，棋子旁的短線是能築牆的邊。對戰 AI 時，在選子前按「重播 AI」可以再看一次對方的走法。還沒移動時，再點同一顆棋子可取消選取並恢復重播。使用瀏覽器返回會先關閉視窗或詢問是否離局。倒數不會暫停，逾時會提示系統代下的位置。

按「前往終盤」可以看雙方如何逐步分隔領地。想重看就按「上一步」，也能直接略過演示。已開啟減少動態效果時會直接進入最後一題。

點右上角的棋盤圖示，就能在「原版精修」、「密室對局」、「紙上棋譜」和「夜間競技」之間切換。字體、背景、按鈕與規則說明會一起換樣式，明暗模式仍可獨立選擇。首頁的兩個 AI 會即時對弈，可以隨時暫停。開局後，示範棋局會結束。

| 棋盤樣式 | 互動教學 | 移動與築牆 | AI 落子回放 |
| :---: | :---: | :---: | :---: |
| ![四款棋盤預覽](docs/screenshots/styles.png) | ![在 B5 選擇能圍出四格領地的牆](docs/screenshots/guide.png) | ![棋盤上的移動圓點與可築牆的邊](docs/screenshots/board.png) | ![深色模式下的 AI 移動路徑和新牆](docs/screenshots/replay.png) |

## How to play

1. Red starts at B6 and F2. Blue starts at B2 and F6. Add one stone per turn on any empty square in the order Red, Blue, Blue, Red.
2. Red moves first. Choose a stone and stay put or take up to two orthogonal steps. You may turn. You cannot pass through a wall or another stone. Once you move you must keep using that stone.
3. Build one permanent wall on an open side of that stone's square. The outside edge already counts as a wall. Skip a side with no legal action.
4. Each placement gets 90 seconds. Moving and building share one 90-second deadline. At timeout the game places a stone on a random empty square during setup or builds a random legal wall during play. If a stone has moved, the wall must touch it.
5. When no region contains both colors, the game ends. Count every square in each region occupied by one color, including the stones. Empty regions are neutral. Compare totals, then the largest individual region, then declare a draw if still tied.

### Reading the board

- Dots or diamonds indicate legal destinations. Short bars around your stone mark edges where you can build. Tap an edge or use a direction button. Coordinates run from A7 in the upper left to G1 in the lower right.
- Red and blue shading marks claimed squares. A region containing both colors is still contested. Wall color shows who built the wall. The stones inside the region determine ownership.
- **Replay AI** repeats the last computer response before you select a stone. The route shows one shortest legal path between the recorded endpoints. The last arrow and direction indicate the wall. Consecutive computer placements appear in order. The clock keeps running, and replay never advances the game. With reduced motion enabled the marks are static.
- Undo and redo are available until scoring. Undoing or redoing a move within the same turn preserves the time remaining. Against AI, undo returns to a human decision. Play Again keeps your mode, color and difficulty and clears both history stacks.

The [WallZero rules overview](https://arxiv.org/html/2606.17847v1#S2.SS1) is a reference for the two-player mechanics. This project's timer, timeout handling and tiebreak are specified above. Online play and three- or four-player games are deferred.

## AI difficulty

| Difficulty | How the AI chooses |
| --- | --- |
| Beginner · 入門 | Picks the best of four randomly sampled legal turns. |
| Easy · 簡單 | Evaluates all legal turns and varies its choice among close alternatives. |
| Medium · 中等 | Searches up to three moves ahead. This is the default. |
| Hard · 困難 | Considers up to ten initial choices and searches up to five moves ahead. |

Each move in the search is a single setup placement or one player's movement and required wall. Both search depths include the opponent's replies.

## Development

Use Node 22.14.0 and Bun. The app uses React, TypeScript, Vite, Tailwind CSS, Zustand and i18next.

```sh
bun install --frozen-lockfile
bun run dev
```

Visit [localhost on port 5173](http://localhost:5173/). To run the checks locally, install Chromium for Playwright once.

```sh
bunx playwright install chromium
bun run check
```

The check runs ESLint, Vitest, TypeScript, the production build and Playwright against the built site. Use `bun run test` for coverage and `bun run test:e2e` to retest an existing build. Outside CI the browser tests use system Chromium if installed at `/usr/bin/chromium`. The development server and preview server are separate.

The shared moves and scoring live in [rules.ts](src/utils/rules.ts) and [game.ts](src/utils/game.ts). [The store](src/store/index.ts) owns history and turn IDs. [useTurn](src/components/useTurn.ts) manages deadlines and one lazy [Worker](src/agents/Computer.ts). The [AI search](src/ai/search.ts) runs off the UI thread.

## AI and release checks

```sh
bun run build
bun run bench:ai
bun run bench:positions
bun run bench:matches 100
```

See [quality checks and measurements](docs/quality.md) for fixtures, budgets, comparison rules and the event schema.

The site builds into `dist/`. Keep `public/CNAME` set to `wallgo.garyc.fyi` and Vite's relative asset base to support both the domain root and the Docker image's `/wall-go/` directory.

The production build runs [the page generator](scripts/pages.ts) after Vite. It writes the English and default page at `/`, plus `/zh-Hant/`, `/zh-Hans/`, `/es/`, `/ja/` and `/ko/`. Each language has a static illustrated guide under its own `rules/` directory. The twelve URLs have their own canonicals, language links and sharing metadata. The guides use the same diagrams and rule text as the match dialog. Update [the examples and FAQ](src/ruleCopy.ts) alongside the translations. Keep [the language list](src/site.ts) and translations in sync. The sitemap is generated automatically.

Saved preferences apply before the initial game render. A 240 ms crossfade runs when changing styles or toggling light and dark mode in supporting browsers. Reduced motion skips it. Global theme variables live in [theme.css](src/assets/theme.css). Board colors are set in [boardStyles.ts](src/lib/boardStyles.ts). The game, live demo, picker and share cards use [Artwork.tsx](src/components/Board/Artwork.tsx). To refresh the six 1200 × 630 share cards with Chromium, Liberation Serif and Noto Serif CJK available, run `bun run cards` before the build and review the resulting images under `public/`. All cards use Ink on Paper regardless of a player's preferences.

The root honors a saved language choice or the browser language. A localized path overrides that preference. Switching language in the game preserves the current turn. The game requires JavaScript, but the rules and links to other languages remain available without it.

## License

MIT © 2025 Gary Chu
