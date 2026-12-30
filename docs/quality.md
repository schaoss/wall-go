# Quality checks

## Playing strength and response time

Run the commands in the README after changing the search, scoring or movement code. Keep the long self-play experiments separate from the routine browser checks. These measurements used Bun 1.5.0 and headless Chromium 156 on Linux. Timings vary with hardware and browser load.

| Level | Decision | Target p95 | Observed p50 | Observed p95 |
| --- | --- | ---: | ---: | ---: |
| Practice | Random legal turn | 500 ms | 0.4 ms | 8.8 ms |
| Easy | Best of four sampled turns | 1,000 ms | 1.1 ms | 8.2 ms |
| Medium | Choose among up to eight close options after evaluating every turn | 2,000 ms | 3.8 ms | 15.9 ms |
| Hard | Iterative deepening to three plies with alpha-beta pruning and ordered candidates | 3,500 ms | 25.4 ms | 170.6 ms |

- `bench:ai` sends 30 positions per level through the production Worker, including the cold first request. Seeds 1–10 each contribute an early, middle and final playable position. Measure elapsed time from post to reply, use nearest-rank percentiles and reject illegal actions or timeouts. The run above had zero invalid replies and zero timeouts in 120 requests.
- `bench:positions` generates 1,000 distinct reachable boards from seed 500 onward. All four levels returned a complete legal turn without changing the input board in all 4,000 decisions.
- Vitest covers another 30 seeded endgames. Fifteen offer an immediate win and fifteen offer a losing finish that can be avoided. Medium and Hard must both pass each case.
- `bench:matches 100` plays 50 pairs per adjacent level from seeds 31000–31049, swapping colors. The stronger level must earn at least 60% of points, with one point per win and half per draw. The command exits unsuccessfully on a missed target, an illegal or unfinished turn, a stalled game or a timeout.

| Stronger level | Opponent | Wins | Draws | Losses | Points |
| --- | --- | ---: | ---: | ---: | ---: |
| Easy | Practice | 99 | 0 | 1 | 99% |
| Medium | Easy | 99 | 0 | 1 | 99% |
| Hard | Medium | 93 | 0 | 7 | 93% |

All 300 games ended without a timeout. These results measure separation between policies. Human win rates and the perceived jump from Easy to Medium still need observation. The Hard search considers eight first moves and four replies per node. Its scores are estimates except at terminal positions.

## Browser and lifecycle coverage

Playwright exercises setup, two separate moves, the deadline, wall placement, undo/redo, AI opening and play, home and a new match. It finishes a local game at 390×844, 844×390, 768×1024 and 1280×800. These are Chromium viewport tests. Real iOS Safari and Android devices remain useful for checking hit targets and background throttling.

The hook tests use controlled clocks and fake Workers to check twenty consecutive resets, timeouts, old replies, undo, redo and unmount. A turn ID changes after a placement, a completed wall, time travel or reset. Selecting or moving a stone keeps the original deadline. A stalled Worker is terminated. The game uses a legal fallback and can start a fresh Worker on the next AI turn.

## Event validation

The existing Google tag is optional. Browser tests stub the network script and inspect the local data layer. Custom event parameters exclude board positions, per-move data, names and identifiers. The tag's own platform settings are unchanged.

| Event | When | Additional parameters |
| --- | --- | --- |
| `game_start` | First entry or rematch | Mode and AI settings when applicable |
| `game_complete` | First final score | Phase, elapsed seconds, winner, deciding rule and totals |
| `game_abandon` | Confirmed exit or nonpersisted pagehide during play | Phase and elapsed seconds |
| `game_restart` | Same-settings rematch | Mode and optional AI settings |
| `ai_timeout` | Search deadline or Worker watchdog | Phase and elapsed seconds |
| `rules_open` | Rules opened | Screen and, in play, mode, optional AI settings and phase |

After release, compare completions per start, rematches per completion, abandonments by phase and AI timeouts per AI start. Split by mode and AI level. The AI winner is determined by comparing `winner` with `ai_side`. A rematch emits a restart and a fresh start. Browser exits can be missed, so abandonment and completion need not sum to 100%. Use DebugView to confirm receipt before interpreting live trends.
