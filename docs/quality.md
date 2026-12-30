# Quality checks

## Playing strength and response time

The former Easy, Medium and Hard strategies now appear as Beginner, Easy and Medium. Purely random play has been removed. To compare analytics across this release, split by deployment date and map the old `ai_level` values to their new names.

| Level | Decision | Target p95 | Observed p50 | Observed p95 |
| --- | --- | ---: | ---: | ---: |
| Beginner | Best of four sampled turns | 500 ms | 3.2 ms | 18.1 ms |
| Easy | Vary among the top eight within three points of the best score | 1,000 ms | 2.6 ms | 12.3 ms |
| Medium | Up to three plies, eight initial choices | 2,000 ms | 12 ms | 37 ms |
| Hard | Up to five plies, ten initial choices | 3,500 ms | 88.3 ms | 307.6 ms |

Both search levels consider up to four replies at each subsequent node. They use iterative deepening with alpha-beta pruning and retain the last completed iteration on deadline. The search ranks legal actions on reusable arrays of open edges and stone locations. It calls the game rules for expanded positions and terminal scores, including tied totals. Limiting the candidate list can miss a strong move.

Run the commands in the README after changing search, scoring or movement. These results used Bun 1.5.0 and headless Chromium 156 on Linux. Timings vary by hardware and load.

- `bench:ai` measures time from posting a position to receiving a reply from the production Worker, including the first request to a fresh Worker per level. Seeds 1–10 each contribute an early, middle and final playable position. Use nearest-rank percentiles. All 120 replies were legal and within budget.
- `bench:positions` checks four levels on 1,000 distinct reachable boards from seed 500 onward. All 4,000 decisions completed legally without changing the input.
- The tactical tests cover 15 immediate wins and 15 avoidable losing finishes for Easy, Medium and Hard. Another position from seed 79 checks a five-ply win by enumerating every legal defense independently of the search's shortlist.
- `bench:matches 100` uses 50 distinct setups per adjacent pair of levels, swapping colors on each setup. The two AIs take over after the four additional placements. The seeds 31000–31049 are spaced with a multiplicative factor before generating placements to cover all 45 first squares. Starting both deterministic search levels from the empty setup every time would repeat the same two games.

| Stronger level | Opponent | Wins as Red | Wins as Blue | Draws | Losses | Points |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Easy | Beginner | 49 | 49 | 0 | 2 | 98% |
| Medium | Easy | 48 | 48 | 0 | 4 | 96% |
| Hard | Medium | 38 | 39 | 1 | 22 | 77.5% |

All 300 games finished without a timeout. Each win earns one point and a draw earns half. The command fails below 60%, on a duplicate setup, or on an invalid, unfinished or timed-out turn. Run `bun run bench:matches 100 hard` to test only the top pair. Human win rates require separate playtesting.

## Browser and lifecycle coverage

Playwright exercises setup, two separate moves, the deadline, wall placement, undo/redo, AI opening and play, home and a new match. It finishes a local game at 390×844, 844×390, 768×1024 and 1280×800. These are Chromium viewport tests. Real iOS Safari and Android devices remain useful for checking hit targets and background throttling.

The hook tests use controlled clocks and fake Workers to check twenty consecutive resets, timeouts, old replies, undo, redo and unmount. A turn ID changes after a placement, a completed wall, a reset or a history change across a turn boundary. Selecting, moving, undoing or redoing a partial move keeps the original deadline. The rules dialog displays the active turn and its remaining time while the clock continues. A stalled Worker is terminated. The game uses a legal fallback and can start a fresh Worker on the next AI turn.

## Home page and search checks

The production build generates six static menus from the same components and translations as the game. Playwright requests each page with scripting disabled and checks the localized heading, rules, language links, canonical, alternate languages, sharing metadata and sitemap. With scripting enabled, changing language must keep the board, clock, query string and fragment intact. The landscape tests exercise AI setup at 568×320 and 844×390.

When changing paths, serve the output under both the root and a nested `/wall-go/` directory. Confirm that the styles, menu art, icons and AI Worker load from that directory. Search engines may take time to recrawl after a release. Check indexing, search queries and clicks separately for each localized URL.

## Event validation

The existing Google tag is optional. Browser tests stub the network script and inspect the local data layer. Custom event parameters exclude board positions, per-move data, names and identifiers. The tag's own platform settings are unchanged.

| Event | When | Additional parameters |
| --- | --- | --- |
| `game_start` | First entry or rematch | Mode and AI settings when applicable |
| `game_complete` | First final score | Phase, elapsed seconds, winner, deciding rule and totals |
| `game_abandon` | Confirmed exit or nonpersisted pagehide during play | Phase and elapsed seconds |
| `game_restart` | Same-settings rematch | Mode and optional AI settings |
| `ai_timeout` | Search deadline or Worker watchdog | Phase and elapsed seconds |
| `rules_open` | Home rules link or in-match dialog | Screen and, in play, mode, optional AI settings and phase |
| `rules_cta` | Game loads from a guide link | `action` (play or tutorial), `language` |
| `tutorial_start`, `tutorial_complete` | Enter the tutorial or reach its result for the first time in that visit | `language` |

For the guide funnel, compare sessions viewing a rules path with sessions that follow a guide link, complete a tutorial or start and finish a match. Split by device and language. These events use the existing tag and carry no move coordinates. Direct visits to a guide appear as page views.

After release, compare completions per start, rematches per completion, abandonments by phase and AI timeouts per AI start. Split by mode and AI level. The AI winner is determined by comparing `winner` with `ai_side`. A rematch emits a restart and a fresh start. Browser exits can be missed, so abandonment and completion need not sum to 100%. Use DebugView to confirm receipt before interpreting live trends.

## Home demo and board styles

- The first position is a fixed legal example. Each side uses the Easy strategy on a shared demo Worker. Expect roughly one turn every three seconds and a longer pause for the score. Reaching the end starts a new game. Stopping the demo, hiding the page or board, opening the rules, entering the tutorial or starting a match must release the Worker. Demo actions never enter match history or game analytics.
- Compare the four styles on the same partial turn. Changing a style should preserve the deadline, selected stone, legal squares and undo stack. Check the stored style on reload, the Classic fallback with blocked storage, the separate dark mode toggle, and the four previews in portrait and landscape.
- The six home pages and six rules pages should declare their own 1200 × 630 PNG in Open Graph and Twitter metadata. They all use the Ink on Paper palette. Search and social platforms control when they refresh cached previews.

## Board, replay and tutorial

- Play a two-step turn with a bend. The marks must respect occupied squares and walls. A replay of a stationary wall only highlights the stone and its wall. The Worker supplies endpoints, so the displayed route follows the first shortest legal path in the move generator's direction order.
- Replay must leave the position, active clock and Worker untouched. Test both AI colors, including consecutive placements and Red's final placement followed by its first wall. Undo and redo restore the corresponding marks. Rematches clear them. Reduced motion shows the same marks without animation.
- The guided tutorial uses one local game and the shared rules. Try the board edges and separate direction controls, navigate with the keyboard, change languages midway, repeat a step and restart. Starting a real match afterwards must show four initial stones, no walls and no undo history. The tutorial emits no match events.
- At B5, compare a left wall (still contested) with a top wall (four red squares, including B6). Retry should remove the preview wall. Check both scoring hints before choosing 4. B6 should have three destinations inside the corner, while B5 can reach B4.
- Watch the five intervening turns from Blue through Blue. Check that moving back stops playback, skipping finishes it once, and reduced motion goes straight to D4. Try building above D4. The dashed line to D3 should remain open. Retry and build below D4 to finish 28–21. Going back one step should restore the 4–0 position.
- Compare all four site themes in light and dark modes. The board preference sets the root theme, browser color, typography, controls and rulebook. Verify that the illustrated rules scroll independently with the close button and live match clock still visible.
