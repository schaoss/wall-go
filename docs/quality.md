# Quality checks

## Playing strength and response time

### Multiplayer and duel update

Local checks on 2027-01-02 with Bun 1.4.5 and a headless Brave browser on macOS. The [multiplayer strategy](multiplayer-ai.md#search-and-cost) runs in the built Worker.

- `bun run bench:tactics` uses [independent rules traversal](../src/test/tactics.ts). In the last eight positions of duel seeds 1–250, 1,362 had at most 44 legal turns and no immediate win. Of these, 231 had a forced three-ply win. Hard at `1c7e7d1` found 207. Updated Hard found all 231. In `bun run bench:matches 100 hard`, it won 78 times against Medium, drew once and lost 21 times.
- For each multiplayer count, the same tactical check uses the final five playable positions from seeds 1–80. Exclude immediate wins and keep positions where only some moves concede an outright win now or to the next active opponent. Medium and Hard each avoided all 143 three-player and 125 four-player concessions. Tied finishes do not count as concessions. It makes no prediction about later turns.
- Run `bun run bench:positions` and `bun run bench:ai` with each count from 2 to 4. The first checked 1,000 distinct boards per count at all levels, with 12,000 legal decisions and no changes to the input. The second measured the time between posting a position and receiving the built Worker's reply. All 360 replies were legal and within budget, with ten positions from each stage of play per cell. Measure phone latency independently.

| Players | Beginner p95 | Easy p95 | Medium p95 | Hard p95 |
| --- | ---: | ---: | ---: | ---: |
| 2 | 0.4 ms | 1.1 ms | 6.6 ms | 48.4 ms |
| 3 | 0.4 ms | 1.3 ms | 6.5 ms | 60.1 ms |
| 4 | 0.6 ms | 1.8 ms | 7.9 ms | 66.5 ms |

`bun run bench:multiplayer 36` played 432 games without a timeout or illegal turn. Each row covers 36 seeded setups (41000–41035) after placement, played twice with A and B swapped. Rotate the tested seats and keep all other seats at Easy with fixed random streams. The first four result columns count outright wins by A, B or a different seat, and games with tied leaders. Pair points compare A's final territory with B's, breaking ties by largest region and awarding half for equality even if a third player wins.

| Players | A vs B | A wins | B wins | Other wins | Draws | A pair points |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 3 | Easy vs Beginner | 32 | 5 | 33 | 2 | 75.0% |
| 3 | Medium vs Easy | 46 | 9 | 16 | 1 | 79.2% |
| 3 | Hard vs Medium | 55 | 16 | 1 | 0 | 76.4% |
| 4 | Easy vs Beginner | 22 | 8 | 41 | 1 | 59.0% |
| 4 | Medium vs Easy | 42 | 7 | 21 | 2 | 79.9% |
| 4 | Hard vs Medium | 43 | 17 | 8 | 4 | 69.4% |

Easy and Beginner had the smallest separation with four seats. Extending that pairing to 120 openings including the original 36 (`bun run bench:multiplayer 120 easy`) gave Easy 71.9% of pair points with three seats and 64.0% with four. In the 240 four-seat games, the two tested seats won 62 and 26 games respectively. The other two seats won 148, with four draws. Human playtesting is still needed to assess perceived difficulty.

A separate check started from an empty board for each multiplayer count. Assign the levels in order from Beginner to Hard, rotate the starting level four times, then run one game with all seats on Hard. Use one shared random stream per game seeded 86–90. All ten games finished in a combined 673 turns, including 25 mixed break paths.

### Earlier two-player baseline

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

## Mixed-seat regression checks

- Use `src/store/mixed.test.ts` to cover all 439 valid combinations of players, controllers and levels. Check pending decisions, malformed headers, the redo suffix, both break orders and final scores. The turn hook test checks Easy → Hard → Hard → Easy across consecutive placements and invalidates a reply from before undo.
- Run `e2e/seats.spec.ts` against the built site. Verify cancellation with Escape and browser Back, keyboard focus, all-AI validation, no row shift, copying the last seat on increase, removing it on decrease, switching all seats to human, and remembering only the last confirmed duel difficulty. Six languages should fit the narrow portrait and landscape views. Check the longest translated difficulty and a disabled start.
- Resume a pending computer between two humans. Undo and redo across six computer placements. Compare the final board and score with the archived match. Start a rematch with the same levels. Keep mixed games outside the duel statistics.
- Red uses a circle, Blue a square, Green a triangle and Yellow a diamond on all four themes. Match the symbols in setup, scores and exported artwork. Keep horizontal and vertical walls free of player symbols. The existing territory fills have only around 1.14–1.71 times the luminance contrast of the empty board. A simulated color vision check found red, green and yellow hard to separate on some boards and blue and green close in the tritanopia view. See the [planned high-contrast palette](roadmap.md#accessibility--one-high-contrast-board) for the remaining work.

## Browser and lifecycle coverage

Playwright exercises setup, two separate moves, the deadline, wall placement, undo/redo, AI opening and play, home and a new match. It finishes a local game at 390×844, 844×390, 768×1024 and 1280×800. These are Chromium viewport tests. Real iOS Safari and Android devices remain useful for checking hit targets and background throttling.

The hook tests use controlled clocks and fake Workers to check twenty consecutive resets, timeouts, old replies, undo, redo and unmount. A turn ID changes after a placement, a completed wall, a reset or a history change across a turn boundary. Selecting, moving, undoing or redoing a partial move keeps the original deadline. The rules dialog displays the active turn and its remaining time while the clock continues. A stalled Worker is terminated. The game uses a legal fallback and can start a fresh Worker on the next AI turn.

### Save and resume

Run [the save journeys](../e2e/resume.spec.ts) against the built site. Check the [record format](saved-games.md) when changing actions, history, rules or turn timing. Always test both a new game and the saved redo branch. A legal completed game must produce the same score from its action log.

On iOS Safari and Android Chrome, lock the screen mid-move and during an AI reply. Return after more than 90 seconds. Verify the original time budget, exactly one response and no extra placements. With VoiceOver or TalkBack, confirm the Home button announces the mode and turn, focus returns to the selected stone and a wall can finish the restored move. Check cancellation, replacement, and a device with storage disabled.

## Home page and search checks

The production build generates six static menus from the same components and translations as the game. Playwright requests each page with scripting disabled and checks the localized heading, rules, language links, canonical, alternate languages, sharing metadata and sitemap. With scripting enabled, changing language must keep the board, clock, query string and fragment intact. The landscape tests exercise AI setup at 568×320 and 844×390.

When changing paths, serve the output under both the root and a nested `/wall-go/` directory. Confirm that the styles, menu art, icons and AI Worker load from that directory. Search engines may take time to recrawl after a release. Check indexing, search queries and clicks separately for each localized URL.

## Event validation

Only `https://wallgo.garyc.fyi` loads the cookie-free Cloudflare beacon. Google Analytics requires a separate affirmative choice in Privacy on the same origin. On a clean profile, check that the Google script and queue are absent until opt-in. Reload, revoke in another tab, then return with Back. Confirm no subsequent game events are sent. Clear browser storage and confirm play still works. Playwright intercepts the production hostname locally and never sends test events to Google.

The custom event schema uses `funnel_version=2` and `ui_language`. It excludes coordinates, move lists, personal details and custom identifiers. Google Analytics itself uses cookies after opt-in. Verify consent, cookie scope, platform retention, custom dimensions and enhanced measurement in the live property before interpreting reports. Check DebugView for a single page view per document, particularly around locale changes, fragments and Back. The older `rules_cta` event inferred clicks from destination URLs. Keep that series separate.

| Event | When | Additional parameters |
| --- | --- | --- |
| `rules_open` | Home rules link or in-match dialog | Screen and optional mode and phase |
| `guide_link_click` | Actual guide link activation | `action` is home, modes or tutorial. `placement` is header, intro or bottom |
| `tutorial_start`, `tutorial_resume` | Fresh lesson or progress restored in this tab | Chapter |
| `tutorial_retry`, `tutorial_exit`, `tutorial_complete` | Explicit restart, unfinished exit or first completion | Chapter. A restart also starts a new attempt |
| `mode_select`, `setup_cancel` | Open New game or leave setup without starting | None. The mode is recorded at game start |
| `game_start` | Entry or rematch, even before a human plays | Mode and AI settings when applicable |
| `game_resume` | Explicit continuation of an unfinished match, once per resume | Mode and AI settings. Preserve counters and first-action status without sending another start |
| `first_human_action` | First accepted manual placement, move or wall per game | Excludes selections, auto-play, undo, redo, tutorial and demo |
| `game_complete`, `game_abandon` | Final result, explicit discard or replacement of a save. A break or pagehide leaves a resumable match open | Mode, phase, active seconds, `has_human_action`, `ai_turns`, `ai_timeouts`, `human_timeouts`, `fallback_count`. Final score adds winner, deciding rule and totals |
| `game_restart` | Play Again on the results screen | Mode, optional AI settings and `has_human_action` for the completed game, followed by a new start |
| `ai_timeout` | Search deadline or Worker watchdog | Progress so far. Duration is elapsed match time |

### Release review

- Keep the Workers Builds trigger in sync with [the build command](../cloudflare-build.json). The trigger runs after retaining old assets. A single `test -s public/assets/AIWorker-*.js` fails when both current and previous Workers are present. Verify the exact command with `node --test scripts/retain-assets.check.mjs` and keep the pre-retention check in GitHub Actions.
- Check the final public tree after retaining assets. The release script rejects unexpected paths, source maps and symbolic links. Review the allowlist when adding a new page, locale or static file.
- For local multiplayer, check `player_count` on match events and each participating color's total on completion. Verify that browsing history, scrubbing, exporting and deleting records do not emit any match events.

- Compare consenting sessions that read a guide and later reach a human first action against all consenting guide sessions. Segment by landing page, source, device, UI language and mode. Report paths with and without the tutorial separately.
- Divide completions with a human action by first actions. For the replay rate, divide restarts by completions, filtering both to `has_human_action=1`. This measures button presses. Check for a subsequent first action to measure continued play. Divide summed AI timeouts by summed AI turns on end events. A first action counts once even if undone. An exit can be missed. Avoid joining individual GA sessions with Cloudflare traffic. Keep opt-in coverage and AI level changes in mind when comparing versions.
- Check the static JSON-LD on each language pair. Home describes the browser game. Its guide references the same game ID and links back to the localized home in its breadcrumb. Verify the canonical URL, social image, language and title after a client-side language change too.
- Check all six guide cards against the matching language, rules title, alt text and sitemap. Test both the root and a nested path. Confirm the old GitHub Pages redirects preserve query parameters. Inspect Search Console separately after enough data accumulates, starting with a 28-day window.
- On a cold guide visit, confirm no React, game, AI Worker or full translations download. The game bundle loads on navigation, so check the whole path from reading to the first move as well as direct entry. Test Back in New game, at a tutorial step and with the picker open. Check a human turn with arrows and Tab, including two sides of each wall. Verify on iOS Safari with VoiceOver and Android Chrome with TalkBack.
- Keep README, screenshots, repository description, personal site link and six localized pages in sync. The in-game board and results should remain unobstructed. No ad network is integrated.

## Home demo and board styles

- The first position is a fixed legal example. Each side uses the Easy strategy on a shared demo Worker. Expect roughly one turn every three seconds and a longer pause for the score. Reaching the end starts a new game. Stopping the demo, hiding the page or board, opening the rules, entering the tutorial or starting a match must release the Worker. Demo actions never enter match history or game analytics.
- Compare the four styles on the same partial turn. Changing a style should preserve the deadline, selected stone, legal squares and undo stack. Check the stored style on reload, the Classic fallback with blocked storage, the separate dark mode toggle, and the four previews in portrait and landscape.
- The six home pages and six rules pages should declare their own 1200 × 630 PNG in Open Graph and Twitter metadata. They all use the Ink on Paper palette. Search and social platforms control when they refresh cached previews.

## Board, replay and tutorial

- On a 320 × 568 phone and in landscape, the local seat buttons and the three- and four-player note must fit with and without a resume action. Activating a seat count should start play directly unless an unfinished game needs confirmation.
- Check the static rules with scripts disabled. Compare each seat number, color name and symbol with the in-game rules. The last seat places twice, so the instruction should change even though the active color stays the same. Use Tab to reach a wall break, confirm its direction and cost, then press Enter and verify focus returns to the landing square.
- Start three- and four-seat matches in each language. Check the placement order and make sure a wall break takes one step, consumes the correct seat's ability, and survives reload, undo and redo. Compare the final score and artwork with the last replay frame. Verify that Play Again keeps the seat count and restores everyone's break.
- Check that a review leaves the resume slot alone. Export a board while viewing an earlier turn, then confirm the SVG shows the final position. Delete a record and recheck AI statistics. Verify that a failed history write leaves immediate review available.

- Play a two-step turn with a bend. The marks must respect occupied squares and walls. A replay of a stationary wall only highlights the stone and its wall. Ordinary moves follow the first shortest legal path in the move generator's direction order. A mixed break path uses the exact intermediate square from the Worker.
- Replay must leave the position, active clock and Worker untouched. Test both AI colors, including consecutive placements and Red's final placement followed by its first wall. Undo and redo restore the corresponding marks. Rematches clear them. Reduced motion shows the same marks without animation.
- The guided tutorial uses one local game and the shared rules. Try the board edges and separate direction controls, navigate with the keyboard, change languages midway, repeat a step and restart. Starting a real match afterwards must show four initial stones, no walls and no undo history. The tutorial emits no match events.
- At B5, compare a left wall (still contested) with a top wall (four red squares, including B6). Retry should remove the preview wall. Check both scoring hints before choosing 4. B6 should have three destinations inside the corner, while B5 can reach B4.
- Watch the five intervening turns from Blue through Blue. Check that moving back stops playback, skipping finishes it once, and reduced motion goes straight to D4. Try building above D4. The dashed line to D3 should remain open. Retry and build below D4 to finish 28–21. Going back one step should restore the 4–0 position.
- Compare all four site themes in light and dark modes. The board preference sets the root theme, browser color, typography, controls and rulebook. Verify that the illustrated rules scroll independently with the close button and live match clock still visible.
