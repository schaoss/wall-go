# Configurable seats and multiplayer AI

Setup design approved 2027-01-02 · [Roadmap](roadmap.md) · Baseline `1c7e7d1`

Use one setup screen for two, three and four players. Each numbered seat can be human or AI. Start with local games on one device. A future room can reuse the same screen and rules, with the server in charge of accepting turns.

**Mixed seats, 2027-01-02.** [New game](../src/components/ui/SeatSetup.tsx) opens a 2–4 seat setup. [Seat validation](../src/store/seats.ts), [per-turn dispatch](../src/components/useTurn.ts), [history](../src/store/index.ts) and [v3 records](saved-games.md#record-version-3) share the same seat assignments. Rematches preserve the resolved choices. Duels and all-human multiplayer keep their original formats. See the [benchmarks](quality.md#multiplayer-and-duel-update) and [browser tests](../e2e/seats.spec.ts).

## Approved setup

- Use a **− 3 players +** stepper displaying only the current count. Disable minus at two and plus at four. Label both buttons and announce count changes. Adding a row copies the last seat’s controller and difficulty. Removing it discards the row. Each copy can be edited independently. Show **1P Red, 2P Blue, 3P Green, 4P Yellow** in turn order with a circle, square, triangle and diamond respectively, plus localized names. Count determines the rules.
- Toggle **Human / AI** independently. A four-player game can have humans at 1P and 3P, with AI at 2P and 4P. Offer **All human** when at least two seats are AI. Duels with one human can swap seats or randomize sides once before play.
- Use one row per seat. The AI button also opens its difficulty picker. A human seat shows **AI** and a chevron. Tapping either that button or a selected AI opens four options with the existing icons and localized names. Mark the current level. Selecting an option assigns the AI and replaces the button text with the chosen icon, short level name and chevron. Keep the name visible by default so players can distinguish nearby levels at a glance.
- Anchor the picker to the button. Open above it if necessary. Keep controls at least 44 px tall. At 320 px wide, retain the seat number and shape. Include the seat, color, AI and current level in the accessible name. Support Enter, Space, arrow keys and Escape. On selection or Escape, return focus to the button. Dismissing the picker without a choice preserves both the previous controller and difficulty.
- With the same player count, changing a controller or difficulty must keep all seat rows and the primary button in place. Reuse the summary line for validation messages. Keep the placement order above Start. Check the first and last AI switches, including the all-AI warning, at phone and desktop widths.
- Remember each seat's last level in the draft. Changing 3P to human hides its difficulty. Reopening the picker focuses the remembered level. New games open with 1P human and 2P AI. Default to Medium until the first human versus AI duel starts. Save that level in `wallgo.duelLevel` only on starting a new duel against AI, including after confirming replacement. Cancelling, resuming or playing a multiplayer game leaves it unchanged. Only active AI seats carry a level into play. Show the chosen level in the opening preview, game, resume and review. Require at least one human for the initial local release.
- Show the placement order and wall-break allowance before Start. Confirm replacement of an unfinished game only when starting. During play, identify the acting seat, announce skips and show each computer's path, break and wall since the last human decision. Keep replay available without making players wait for each animation.
- A future online room adds **You / Invite / AI** and occupancy and ready states to the same rows. A guest is still a human seat. A disconnected guest keeps their place during the reconnect window. Do not ship inactive network controls in the local release.

## Baseline audit at `1c7e7d1`

At the baseline, the [menu](../src/components/ui/GameModeMenu.tsx) started local games by count. [AiSide](../src/lib/types.ts) covers Red and Blue. The old search used the [duel evaluator](../src/ai/evaluation.ts) for every request, so it rejected other player counts. The [store](../src/store/index.ts) and [turn hook](../src/components/useTurn.ts) treated a single `humanSide` as the boundary for input and undo. The [v2 reader](../src/store/savedGame.ts) still requires every seat to be human.

[Human input](../src/utils/multiplayer.test.ts) allows an ordinary step and a wall break in either order, plus the required wall. The original [legalTurns](../src/utils/rules.ts) generated ordinary moves and single-step breaks with walls. It omitted those mixed paths. A start and destination alone cannot identify the broken edge.

### Offline check

One hundred seeded games per count, sampled with the baseline generator. Count only regular turns, excluding placements. A gap means a mixed path reached at least one additional distinct board, next player and break inventory.

| Players | Turns examined | Turns with a gap | Raw choices, median before → after | After, p95 |
| ------- | -------------: | ---------------: | ---------------------------------: | ---------: |
| 3       |          4,289 |            1,767 |                            37 → 46 |         92 |
| 4       |          5,113 |            2,266 |                            33 → 44 |         85 |

At the baseline commit, reproduce with Bun 1.4.5, [seeded](../src/test/fixtures.ts) and [makeInitialState](../src/store/gameState.ts). For each seed 1–100 use `seeded(Math.imul(seed, 0x9e3779b1))`. At each turn pick `legalTurns(s)[Math.floor(random() * choices.length)]` where `choices = legalTurns(s)`. For measurement only, also apply both orders of a one-square step and a break with the same stone, then each legal wall. Compare distinct successor sets. Keep duplicates for raw branching counts. These random games do not estimate human behavior or AI strength.

A second check used the first, middle (zero-based floor of half the length) and final regular positions from seeds 1–50 for each count. Across 300 positions the expanded successor sets matched independent traversal of adjacent steps and walls through `applyAction`. Enumerating two turns without pruning produced 5,237 three-player and 4,572 four-player paths at p95. See [the Worker measurements](quality.md#multiplayer-and-duel-update) for device timings.

**Regression fixture.** Four seats, seed 78, after 50 complete turns including setup. The original 28 actions contained zero immediate wins. The [regression test](../src/ai/multiplayer.test.ts) now recovers both winning paths from B5 and F5. Break F5 → E5, move to D5, then build below D5. Green wins with R 10, B 3, G 20, Y 6. The three manual actions replay as turn 51 through the current [archive](../src/store/archive.ts). The current reader rejects a computer seat in that v2 header, as intended.

## Three boundaries to keep

### 1. Seat, player and session

Use one ordered, immutable seat list after Start. A local setup draft and a future room both produce this definition. The existing `players` array in a rules snapshot still contains only colors.

```ts
type Seat =
  | { side: Player; controller: 'human' }
  | { side: Player; controller: 'ai'; level: AiLevel }

type MatchDefinition = {
  rules: 'classic-2p-v1' | 'local-3p-v1' | 'local-4p-v1'
  seats: readonly Seat[]
}
```

Validate exact colors and order against the rules. Require one [known level](../src/lib/types.ts) per AI, reject levels on human seats and require a human in local play. Derive count, mode labels and computer turns. Keep three questions separate.

| Question                                             | Owner                                                          |
| ---------------------------------------------------- | -------------------------------------------------------------- |
| Is this action legal for the current color?          | Pure rules, including the placement sequence and skipped seats |
| Who plays this seat, and can this device act for it? | Match definition plus local or room membership                 |
| Who can accept the turn and advance the clock?       | Local store today, room authority later                        |

The [seat helpers](../src/store/seats.ts) normalize legacy settings and identify the current computer by color. The controller only affects input, scheduling and undo. The rules and Worker see colors and the selected search level. [Review](../src/components/MatchReview.tsx) distinguishes computer decisions, computer fallbacks and human timeouts. Only duels count toward difficulty-based records and streaks.

### 2. One complete computer turn

- `legalTurns` and [applyAction](../src/utils/rules.ts) now support both break orders. A mixed plan is a move whose `followUp` is another move ending in a wall. Both moves are one square, on the same stone, with exactly one break. This preserves the broken edge, even when the stone returns to its origin. A timeout uses `legalTurns(s, true)` and spends a break only if no stationary wall is legal. Ordinary moves and duel plans keep their existing shapes.
- For each AI response, check the request ID, acting seat and expected controller. Validate the entire plan on a copy before applying it in one store update. Require exactly one completed turn. The next seat can be the same after setup or a skip. A bad second step leaves the original board and break credit intact.
- One reusable [Worker](../src/agents/Computer.ts) handles one seat at a time. Look up the acting seat by color for every request, including after a skip or resume. Its level sets both the search policy and time budget. For Red human, Blue Easy and Green Hard, setup must request Easy, Hard, Hard, Easy between Red's two placements. Keep search results scoped to a request.
- Schedule the next decision from the accepted state. Pause and cancel on hide. Invalidate replies on undo, reset, exit and resume. Never queue moves for future seats. Use the last completed search iteration or a legal fallback on deadline.
- Measure consecutive AI time. With only 1P human, four-player placement order is R B G Y Y G B R. Six AI placements can intervene. Skips can extend a run well beyond three moves. Keep controls responsive and offer fast playback during long runs.
- Undo a partial human move one step at a time. Across a completed turn, return to the previous human decision, including in a mixed game with two humans. Redo restores recorded AI plans without searching. If redo ends on a pending AI seat, request only that decision.

### 3. Versioned records

Preserve [v1 and v2](saved-games.md) readers and writers for the configurations they represent. Normalize them into the same seat list in memory. Write **v3** for mixed three- and four-player games only. Keep the rules IDs because the legal game has not changed.

Store the ordered `seats` header with each AI's level frozen at Start. Read a legacy duel's level from v1 only for its computer seat. Never infer a missing v3 level from another seat or the current menu. An example v3 header follows.

```json
{
  "version": 3,
  "rules": "local-3p-v1",
  "seats": [
    { "side": "R", "controller": "human" },
    { "side": "B", "controller": "ai", "level": "easy" },
    { "side": "G", "controller": "ai", "level": "hard" }
  ]
}
```

Keep the chronological action log, cursor, selections, clock and progress. Record the actual steps, broken edge via `from` and `pos`, then the wall. In v3, tag the source of each action as manual input, AI decision, human timeout or AI fallback. A legacy automatic move with `followUp` stays readable. Validate whole AI groups, including redo. Reject a cursor inside an AI turn. Allow partial human saves. Group replay by turn completion, even on consecutive turns by one color.

Ship reader support before enabling v3 writes. Keep unknown records intact until explicit replacement. Keep the reader enabled if new starts are rolled back. Older tabs cannot interpret v3 and may replace an unknown save. Test upgrade, rollback and stale tabs with isolated storage. Exclude room credentials, connection IDs, timers owned by a server and search state from replay files.

## Search and cost

[Duels](../src/ai/search.ts) retain alpha-beta search. During regular play Hard also checks positions with at most 44 legal turns for a forced win within three plies. It tests moves outside the normal shortlist against every legal reply and uses the game result to confirm a win. The limit bounds the extra work on wide boards.

[Multiplayer](../src/ai/multiplayer.ts) uses one score per active color. After every turn the rules resolve the next seat, including repeated placements and skips. Terminal results come from [checkGameEnd](../src/utils/game.ts). A winner gets +10,000, tied leaders get zero and remaining seats get −10,000. A tied total still uses largest territory to decide the leaders.

For live positions, each color starts a breadth-first search at its stones. Split a square evenly among the nearest colors and ignore unreachable squares. Count exclusive ground as 1.45 during play, add 0.16 for adjacent empty squares, 0.12 for squares within two steps during setup and 1.5 for an unused break. Each seat compares its value with a blend of its strongest opponent (60%) and the opposing average (40%). These are tunable estimates. The engine sees the same board for humans and computers.

| Level | Multiplayer decision |
| --- | --- |
| Beginner | Take the best of four random samples. |
| Easy | Take a random choice from the top eight less than three points behind the best. |
| Medium | Search eight initial choices and up to three replies per node, two plies deep. |
| Hard | Search ten initial choices and up to three replies per node, up to four plies deep. |

Medium and Hard use bounded Maxⁿ. Each acting color maximizes its own component and passes the full score vector back. Rank all legal turns before narrowing the list, stopping early for an outright win. When every shortlisted move loses at depth two, try lower-ranked defenses. Preserve a safe choice if all deeper lines predict defeat. Cache only the replies of this request. A deadline returns the last completed choice or a legal fallback. Search limits can still hide long combinations.

## Implementation order and acceptance

Original estimates for one developer, including focused tests. Rules and fixtures are complete. The Worker can search all seat counts, and adjacent levels have been compared on desktop. Integration tests cover mixed starts, interrupted searches, undo and replay. Real-device measurements and human playtesting remain open.

| Stage                           | Exit check                                                                                                                                                    | Estimate |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------: |
| Rules and fixtures              | Both break orders, seed 78, skips, ties and parity with independent step traversal. Existing duel tests stay green.                                           | 2–3 days |
| Seat model and records          | Legacy games round-trip. Mixed save, undo, redo and archive reproduce the exact board and credits. Corrupt plans fail atomically.                             | 3–5 days |
| Worker and multiplayer strategy | Dispatch by seat. Test changes of level, stale replies, pauses, forced breaks, tactical wins, cold starts and consecutive-turn latency.                       | 3–6 days |
| Difficulty calibration          | Compare adjacent levels on identical setups with rotated seats and fixed opponents. Verify the strength ordering and mobile budgets at both counts.           | 3–6 days |
| Setup and game flow             | Six languages, narrow screens, keyboard and screen reader checks. Exercise every supported assignment, resume midway through a run and finish through review. | 3–5 days |

Test all 25 human/AI arrangements. Including independent difficulty choices gives `5^n − 4^n` configurations with at least one human, or 9, 61 and 369 for two, three and four seats. [Seat and codec tests](../src/store/mixed.test.ts) cover all 439. Use representative mixed-level games for full browser journeys. Keep the [duel benchmarks](quality.md) as regression gates. Online infrastructure and public spectating are separate estimates.

## Later online rooms

Keep membership, open invitations, readiness, disconnections and a lobby revision outside the match definition. The host changes seats and individual AI levels before Start. Changes clear affected readiness and invalidate stale starts. Freeze the seat list and levels once all required players are present and ready.

A room can reuse the same turn validator. Clients preview movement locally and submit a complete plan with the expected revision and a unique command ID. The room checks membership, turn, deadline and legality, accepts each command once and broadcasts the canonical result. The room schedules AI and timeouts. Reconnect from the accepted revision and remaining clock. A client cannot unilaterally undo an accepted online turn. These are design constraints for Phase 5. No server is required for the local release.
