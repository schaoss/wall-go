# Wall Go

Move a stone up to two squares, then build a wall. A wall can protect your territory or give a rival the boundary they need. Can you claim a corner without cutting yourself off from the rest of the board?

**[Play Wall Go](https://wallgo.garyc.fyi/)** · [Illustrated rules](https://wallgo.garyc.fyi/rules/)

Wall Go is a free territory game on a 7×7 board. Play against the computer or share one device with two to four players. All you need is a browser.

[![Play Wall Go on a 7×7 board with red and blue stones and walls](public/share.png)](https://wallgo.garyc.fyi/)

## Your first game

- **Guided tutorial** lets you try moves without a timer. Seal a four-square corner, count the points, then watch five turns unfold before you play the final wall. You can retry a move, go back or skip the playback. Reopen an unfinished lesson in the same tab to resume at the last step.
- **New game** opens with one human and one AI. Choose Human or tap AI on each row to set its difficulty. Duels remember the last AI level you played and let you swap sides or randomize who starts.
- Use **− / +** for 2–4 players. Each new seat copies the previous one. With two or more AI players, choose **All human** to pass the device around. Keep at least one human.
- In a duel each side starts with two stones and places two more. In a three- or four-player game, each player places two stones on an empty board and can break one wall per game. The last player places twice before the order reverses.
- **Continue game** appears when this browser has an unfinished match. The game saves automatically. Use **Menu → Save & exit** to take a break, or **Discard game** to clear the save. Starting a different match asks before replacing it.

Prefer to watch first? The home screen shows two Easy AIs playing a live game. You can pause it at any time. Starting your own match gives you a fresh board.

| Board styles | Guided tutorial | Move and build | AI replay |
| :---: | :---: | :---: | :---: |
| ![Preview of the four board styles](docs/screenshots/styles.png) | ![Choosing the wall at B5 that seals the corner](docs/screenshots/guide.png) | ![Legal moves and walls around the red stone on B6](docs/screenshots/board.png) | ![Night Play showing the computer's last move and wall](docs/screenshots/replay.png) |

Made with ♡ by [Gary](https://garyc.fyi/).

## History and replay

This browser keeps the last 50 completed games. Review each turn, see your results by AI difficulty or download the final board. See the [roadmap](docs/roadmap.md) and [multiplayer rules](docs/saved-games.md#record-version-2).

## How to play with two players

1. **Set up.** Red starts at B6 and F2, Blue at B2 and F6. Place four more stones on empty squares in this order — Red, Blue, Blue, Red. Each player now has four stones.
2. **Move.** Red goes first. Pick one of your stones. Stay put or take up to two steps up, down, left or right. You may turn a corner. You cannot cross walls or jump over stones.
3. **Build.** Place one wall on an open side of the selected stone's square to end your turn. The outer edges already count as walls. A player with no legal action skips the turn.
4. **Score.** The game ends when no connected region contains both colors. Each square in a region occupied by only your color earns one point, including the squares under your stones. Regions without stones score zero. The higher total wins. Tied totals go to the player with the largest single region. If those regions are equal too, the game is a draw.

**A scoring example.** A red stone and three empty squares in a sealed 2×2 corner give Red four points, even if Blue built the last wall. Leave a path to a blue stone and the corner is still contested.

Each setup placement gets **90 seconds**. After setup, moving and building share one 90-second clock. When time runs out, the game randomly places a stone or builds a wall from the legal options. If you already moved, the wall goes beside that stone.

Hiding the tab or saving and leaving pauses the clock and the computer. Returning restores the remaining time. If the browser stops without warning, the saved deadline still applies. An expired turn resolves once when you resume.

The [WallZero rules overview](https://arxiv.org/html/2606.17847v1#S2.SS1) describes the two-player mechanics. The timer, timeout behavior and tiebreak above apply to this version of Wall Go.

### Reading the board

- Red uses a circle, Blue a square, Green a triangle and Yellow a diamond. The same symbols mark scores and the placement order. Walls use plain colored lines.
- Tap a destination marker to move, then tap a short line beside your stone or use a direction button to build. To build in place, choose a wall immediately.
- **Keyboard** users can navigate all 49 squares with the arrow keys. Press Enter or Space to place, select or move. Before moving, press Escape to deselect. Tab to the direction buttons to build. Square labels include walls on either side and territory ownership.
- **Replay AI** shows computer turns since the last human action, including consecutive placements and wall breaks. Before moving, tap your selected stone again to deselect it and bring replay back. The clock keeps running during replay and while the rules or exit dialog is open.
- **Undo** and **Redo** are available until the final score. Undoing a step within the same turn preserves the remaining time. Against the computer, undo returns you to a human decision.
- The grid icon previews **Classic**, **The Chamber**, **Ink on Paper** and **Night Play**. The home screen and illustrated rules share the same controls. Your browser remembers the board style and light or dark mode separately. Reduced motion skips theme transitions and starts the demo paused.

### Languages

Each link opens in its own language. The English home page offers a shortcut to your saved language or browser preference. Use the globe to switch languages at any time, even in the middle of a turn.

[English](https://wallgo.garyc.fyi/) · [Spanish](https://wallgo.garyc.fyi/es/) · [Japanese](https://wallgo.garyc.fyi/ja/) · [Korean](https://wallgo.garyc.fyi/ko/) · [Simplified Chinese](https://wallgo.garyc.fyi/zh-Hans/) · [Traditional Chinese](https://wallgo.garyc.fyi/zh-Hant/)

## Privacy

One unfinished game stays in this browser profile, including its moves, remaining time and undo history. Anyone sharing the profile can resume it. Tutorial progress is separate and lasts only in the same tab. You can play without saving if storage is blocked. The live site uses Cloudflare Web Analytics for cookie-free traffic and performance measurements. Google Analytics is optional and off by default. Open **Privacy** on the home or rules page to allow or decline it.

## How the AI plays

The two-player menu offers these levels.

| Level | Decision |
| --- | --- |
| Beginner | Scores four randomly sampled legal turns and picks the best. |
| Easy | Scores every legal turn and picks at random among the top eight that score within three points of the best. |
| Medium (default) | Considers up to eight first choices and searches up to three turns ahead. |
| Hard | Checks for forced wins in three turns on small positions, then searches up to ten first choices and five turns ahead. |

A turn in the search is one placement or a player's move and wall together. The depth includes the opponent's replies. Medium and Hard use iterative deepening with alpha-beta pruning. The [search](src/ai/search.ts) runs in a [Web Worker](src/agents/Computer.ts) so the board stays responsive.

The [multiplayer engine](src/ai/multiplayer.ts) supports all four levels for three or four seats. It scores each seat independently and considers breaking a wall before or after a step. See the [seat picker and search design](docs/multiplayer-ai.md) and [mixed-game records](docs/saved-games.md#record-version-3).

## Development

See the [roadmap](docs/roadmap.md) for current priorities and the [saved game format](docs/saved-games.md) for the replay contract.

The game uses React, TypeScript, Vite, Tailwind CSS, Zustand and i18next. CI runs on Node.js 22.14.0 and Bun.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [localhost on port 5173](http://localhost:5173/). To run the full checks, install Chromium for Playwright once.

```sh
bunx playwright install chromium
bun run check
```

This runs ESLint, Vitest and TypeScript, builds the production site, then runs Playwright against it. Use `bun run test` for coverage or `bun run test:e2e` to retest an existing build.

### Working on the game

- [Legal actions](src/utils/rules.ts) and [scoring](src/utils/game.ts) are shared by the game, tutorial and AI. The [store](src/store/index.ts) tracks history and turn IDs. [useTurn](src/components/useTurn.ts) manages deadlines and AI responses.
- [SiteLayout](src/components/ui/SiteLayout.tsx) provides the shared header and footer. [Theme variables](src/assets/theme.css) control the interface. [Board palettes](src/lib/boardStyles.ts) and [Artwork](src/components/Board/Artwork.tsx) define the board, previews and share cards.
- Keep [languages](src/site.ts), [translations](src/locales) and [guide examples](src/ruleCopy.ts) in sync. Run `bun run cards` to refresh the twelve 1200 × 630 share images with Chromium, Liberation Serif and Noto Serif CJK installed.

### Benchmarking

```sh
bun run build
bun run bench:ai
bun run bench:positions
bun run bench:matches 100
bun run bench:tactics
bun run bench:multiplayer 36
```

Pass `3` or `4` to `bench:ai` and `bench:positions` for multiplayer. For a locally installed Chromium browser, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` when running `bench:ai`. The multiplayer match benchmark takes a number of opening pairs and an optional upper level, for example `bun run bench:multiplayer 36 hard`.

See [quality checks and measurements](docs/quality.md) for test positions, time budgets, match results and analytics events.

### Build and deployment

After Vite builds the app, [the page generator](scripts/pages.ts) writes six home pages, six illustrated rules pages and a sitemap to `dist/`. Each page has its own canonical URL, language links and sharing metadata. The [guide entry](src/guide.tsx) activates the pre-rendered controls without downloading the game or React. The article, diagrams and language links work without JavaScript.

[GitHub Actions](.github/workflows/depoly.yml) checks pull requests and builds on `main`. Only a passing build from the current main commit publishes a release to `workers-dist`. The release contains [the Worker configuration](cloudflare.config.ts) and the tested files under `public/`. Build metadata and the Pages CNAME are excluded from the site. The [Docker image](Dockerfile) still supports the `/wall-go/` path.

Workers Builds watches only `workers-dist`. It skips dependency installation and deploys the prebuilt site with `npx --yes cf@1.4.0 deploy ./public`. The initial upload uses `WALLGO_ROUTING=stage` without a public route. Keep `WALLGO_ROUTING=live` after the cutover. The Worker handles `wallgo.garyc.fyi/*` via a proxied record managed in cloudflare-infra. Public preview URLs are off.

Verify the `X-Wall-Go-Host: workers` header, localized game and rules pages, and the AI worker after each change. During the cutover, keep the previous GitHub Pages release frozen on `gh-pages`. While its custom domain is still active, removing only the Worker route restores that origin. After retirement, roll back to a verified Worker version instead. Do not force players to refresh an active game.

[Workers Builds settings](cloudflare-build.json) describe the trigger, commands and non-secret variables. To protect open tabs, each release carries the prior two releases’ hashed assets. Only current HTML ships. The release manifest stays outside the public directory. Verify an old asset URL after publishing. Never reload an active game to recover from a missing asset.

## License

[MIT](LICENSE) © 2025 Gary Chu
