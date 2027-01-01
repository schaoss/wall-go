# Wall Go roadmap

Updated 2027-01-01. The order reflects current priorities. Dates and later features are open.

Keep the game free and easy to start on a shared device. Give players a reason to come back by letting them finish a game, learn from a loss and try a new position.

## Phase 1 · Save and resume

In development. Keep one unfinished local or AI match in this browser, without an account or server. See the [save format](saved-games.md) and [release checks](quality.md).

- Resume from Home after a reload, tab eviction or intentional break. Show the mode, difficulty when relevant and whose turn it is.
- Preserve setup order, partial moves, legal walls, undo and redo, the computer's last response and the remaining turn time.
- Pause the clock and computer when the page is hidden. Restart only the pending decision. A visible dialog still uses the active clock.
- Ask before replacing a saved game. Clear it after a result or confirmed discard. Keep the tutorial and demo separate.
- Keep play available if storage is blocked, full or unreadable. Never send a game record to analytics.
- Check touch, focus, screen reader announcements and interruption recovery on iOS Safari and Android Chrome before release.

## Phase 2 · Replay and local history

Use the same action log to step forward and back from the initial board to the score. Group consecutive steps and the wall into one turn, keeping separate setup placements. Keep completed games and per-level results locally, with controls to review and delete them. Explore a shareable final board.

### Next rules experiment · Three and four players on one device

After the save format is stable, prototype three human players, then four. This work can run alongside replay. It does not require online rooms. Confirm placement order, wall breaking, blocked turns, ties and end conditions with example games before shipping. Check each seat's turn indicator and replay the same positions from the log. Evaluate mixed human and AI seats separately. [The original four-player contribution](https://github.com/schaoss/wall-go/pull/9) is useful design history.

## Phase 3 · Strategy and AI

Vary openings, check overlooked endgame wins and calibrate difficulty against human play. Use the [existing tactical fixtures, match results and time budgets](quality.md#playing-strength-and-response-time) as a baseline. Explore optional hints and analysis during replay.

## Phase 4 · Challenges and sharing

Try a daily position with a verifiable solution in three plies. Let friends attempt the same challenge or share a replay. Evaluate strategy articles and offline play using first moves, completed games and return visits. Keep variant movement rules as a separate research topic.

## Phase 5 · Online play

Deferred. Assess demand and operating costs before building invite links, private rooms and reconnection. Spectating and competitive ratings depend on trustworthy game results.
