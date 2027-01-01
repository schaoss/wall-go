# Wall Go roadmap

Updated 2027-01-02. The order reflects current priorities. Dates and later features are open.

Keep the game free and easy to start on a shared device. Give players a reason to come back by letting them finish a game, learn from a loss and try a new position.

## Phase 1 · Save and resume

Released for two players on 2027-01-01. Keep one unfinished local or AI match in this browser, without an account or server. See the [save format](saved-games.md) and [release checks](quality.md).

- Resume from Home after a reload, tab eviction or intentional break. Show the mode, difficulty when relevant and whose turn it is.
- Preserve setup order, partial moves, legal walls, undo and redo, the computer's last response and the remaining turn time.
- Pause the clock and computer when the page is hidden. Restart only the pending decision. A visible dialog still uses the active clock.
- Ask before replacing a saved game. Clear it after a result or confirmed discard. Keep the tutorial and demo separate.
- Keep play available if storage is blocked, full or unreadable. Never send a game record to analytics.
- Check touch, focus, screen reader announcements and interruption recovery on iOS Safari and Android Chrome before release.

## Phase 2 · Replay and local history

Released on 2027-01-01 alongside local multiplayer. Keep the latest 50 completed games in this browser. Recompute per-level AI records, win rates and current win streaks from retained games. Support individual removal and clearing history independently of the unfinished game.

Open a review from the result or Game history. Step, scrub or play through the original game from setup to the final score. Group movement and its required wall into one turn. Download an SVG of the final board even when reviewing an earlier turn.

### Three and four players on one device

Both released local variants support human players on one device. See [the versioned rules and seat order](saved-games.md#record-version-2). Collect feedback on the four-player house rules, especially the value of breaking a wall late in the game. [The original four-player contribution](https://github.com/schaoss/wall-go/pull/9) is useful design history.

Keep one-tap starts. Explain the two-stone limit and one wall break under the local seats. The guide and the in-game rules share a numbered color key and derive the placement sequence from the game rules. During setup, explicitly prompt the last player to place again. The guided tutorial teaches the two-player rules.

## Phase 3 · Strategy and AI

Vary openings, check overlooked endgame wins and calibrate difficulty against human play. Use the [existing tactical fixtures, match results and time budgets](quality.md#playing-strength-and-response-time) as a baseline. Explore optional hints and analysis during replay.

**Multiplayer AI, 2027-01-02.** The Worker now handles four levels for three and four players, including turns with a step and a wall break. Duel Hard checks for forced three-ply wins in small positions. See the [tactical checks and rotated matches](quality.md#multiplayer-and-duel-update).

**Mixed seats.** The [2–4 seat setup](multiplayer-ai.md) starts games with a separate level per computer. Undo and redo cross computer turns. The [v3 record](saved-games.md#record-version-3) preserves levels and complete actions through resume and review. Follow up with real phone tests and calibrate difficulty against human players.

### Accessibility · one high-contrast board

Planned after seat integration. Make at least one selectable palette usable with common color vision differences. Start with one of the four themes and check both light and dark controls. Keep the four stone shapes consistent across themes and walls free of player symbols. The first milestone covers one tested palette.

- Use a second cue for claimed territory, legal destinations, selection, current turn and focus. Try subtle texture or optional markers and check crowded endgames on a small screen.
- Measure essential graphics against adjacent colors, including tinted territory. Target at least 3:1 for essential non-text cues and 4.5:1 for normal text. Follow WCAG 2.2 guidance on [use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) and [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- Test opening, movement, breaking walls, scores, review and exported boards in grayscale and simulated protanopia, deuteranopia and tritanopia. Include real-player feedback, keyboard play and screen reader checks before describing the palette as accessible.

## Phase 4 · Challenges and sharing

Try a daily position with a verifiable solution in three plies. Let friends attempt the same challenge or share a replay. Evaluate strategy articles and offline play using first moves, completed games and return visits. Keep variant movement rules as a separate research topic.

## Phase 5 · Online play

Deferred. Reuse the seat editor with room membership and readiness. Assess demand and operating costs before building invite links, private rooms and reconnection. Spectating and competitive ratings depend on trustworthy game results.
