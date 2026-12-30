# Wall Go

[Play Wall Go](https://wallgo.garyc.fyi/) in a browser. Share one device with a friend or play against four levels of AI. Choose who starts, switch between light and dark themes and play in English, 繁體中文, 简体中文, 日本語, 한국어 or Español.

![Wall Go](./public/share.png)

## How to play

1. Red starts at B6 and F2. Blue starts at B2 and F6. Add one stone per turn on any empty square in the order Red, Blue, Blue, Red.
2. Red moves first. Choose a stone and stay put or take up to two orthogonal steps. You may turn. You cannot pass through a wall or another stone. Once you move you must keep using that stone.
3. Build one permanent wall on an open side of that stone's square. The outside edge already counts as a wall. Skip a side with no legal action.
4. Each placement gets 90 seconds. Moving and building share one 90-second deadline. At timeout the game places a stone on a random empty square during setup or builds a random legal wall during play. If a stone has moved, the wall must touch it.
5. When no region contains both colors, the game ends. Count every square in each region occupied by one color, including the stones. Empty regions are neutral. Compare totals, then the largest individual region, then declare a draw if still tied.

Use the board edges or the separate direction buttons to build. Undo and redo are available until scoring. Against AI, undo returns to a human decision. Play Again keeps your mode, color and difficulty and clears both history stacks.

The [WallZero rules overview](https://arxiv.org/html/2606.17847v1#S2.SS1) is a reference for the two-player mechanics. This project's timer, timeout handling and tiebreak are specified above. Online play and three- or four-player games are deferred.

## AI difficulty

Beginner picks the best of four random legal turns. Easy evaluates every legal turn and varies its choice among close alternatives. Medium is the default and keeps the previous Hard strategy. Hard looks up to five turns ahead, including the opponent's replies. Each turn in the search includes any movement and the required wall, or a single setup placement.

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

The production build runs [the page generator](scripts/pages.ts) after Vite. It writes the English and default page at `/`, plus `/zh-Hant/`, `/zh-Hans/`, `/es/`, `/ja/` and `/ko/`. Each URL has its own canonical, language links and sharing metadata. Keep [the language list](src/site.ts) and translations in sync. The sitemap is generated automatically.

The root honors a saved language choice or the browser language. A localized path overrides that preference. Switching language in the game preserves the current turn. The game requires JavaScript, but the rules and links to other languages remain available without it.

## License

MIT © 2025 Gary Chu
