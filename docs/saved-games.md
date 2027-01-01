# Saved games and replay

The [roadmap](roadmap.md) separates resuming a live match from browsing completed games. Phase 1 owns one localStorage key, `wallgo.match`, on the current origin. All six languages share the slot. No account, network request or migration of existing preferences is needed. A private or shared browser profile has the same access to its saves as to other site data.

## Record version 1

[The codec](../src/store/savedGame.ts) writes one JSON value. This example shows a paused game after Red's first extra placement at A7.

```json
{
  "version": 1,
  "rules": "classic-2p-v1",
  "config": { "mode": "ai", "level": "middle", "side": "B" },
  "plays": [
    { "side": "R", "automatic": false, "action": { "type": "place", "pos": { "x": 0, "y": 0 } } }
  ],
  "cursor": 1,
  "selections": [null, null],
  "remainingMs": 90000,
  "progress": {
    "elapsed": 4200,
    "humanAction": true,
    "aiTurns": 0,
    "aiTimeouts": 0,
    "humanTimeouts": 0,
    "fallbacks": 0
  }
}
```

| Field | Contract |
| --- | --- |
| `version` | Storage schema. Add a reader or migration before changing the format. |
| `rules` | Fixed initial position, setup order, legal actions and scoring. A future multiplayer or variant ruleset needs a distinct ID and explicit seats. Preserve the original reader. |
| `config` | Mode is `pvp` or `ai`. The computer plays `side` at `level`. Both settings are ignored for local play. |
| `plays` | Chronological accepted actions, including redo. Coordinates are zero-based from the top left. Each entry records the acting color and whether the computer or a timeout supplied the action. |
| `cursor` | Count of applied actions. The rest are available for redo. Playing a new action after undo replaces that suffix. |
| `selections` | One selected square or null per position, including the initial position. Free selection can change while browsing history. A partially moved stone must match the replay. |
| `remainingMs`, `runningSince` | Time left in the turn when saved, from 0 to 90,000 ms. The optional Unix timestamp in milliseconds marks a running clock. Paused saves omit it. |
| `progress` | Elapsed active milliseconds and aggregate game counters. Preserve first-action status even if the player undoes that action. The counters never affect the rules. |

## Rebuild the position

1. Bound the input size and verify the format, configuration, cursor, timer and counters. Reject unknown versions and illegal actions anywhere in the record, including the redo suffix.
2. Start from [the fixed board](../src/store/gameState.ts). Run `replay` through the [same transition](../src/store/index.ts) as live play. A manual move includes its origin and destination. The AI's move and mandatory wall are stored together using `followUp`. A timeout records the actual legal choice. Replaying needs neither a new search nor a random draw.
3. Restore each selection against its position and reconstruct legal destinations. Split the resulting frames at the cursor into undo, current and redo. Issue a fresh turn ID. Resume an outstanding AI decision only when its side is still on turn.
4. For a future replay viewer, use the action prefix through the cursor. A placement, a standalone wall or a move with a follow-up wall completes a turn. Consecutive turns can belong to the same color. A finished log yields a score through `replay`, but the active slot is cleared at the end. Phase 2 can archive the final prefix separately.

## Interruption and recovery

- Write synchronously on game entry, accepted changes and visibility transitions. Save & exit, pagehide and a hidden document pause the clock. Showing a suspended page resumes it. An open rules or exit dialog keeps counting down.
- If the process dies without a lifecycle notification, subtract the time since the last running save. Expiry triggers one legal fallback on resume. The next turn gets its normal budget.
- Opening a tutorial, changing language or watching the demo leaves the slot alone. Replacing a saved game requires confirmation. A stale tab that observes a different stored value stops saving. This is a best-effort check across tabs, without a distributed lock.
- Blocked or full storage leaves the current game playable in memory. An unreadable record offers no resume action. A fresh game can replace it. To roll back the feature, serve the previous build and leave the isolated key alone. A player can discard the save from the game menu.
- Verify changes with [unit fixtures](../src/store/savedGame.test.ts), [turn lifecycle tests](../src/components/useTurn.test.ts) and [browser journeys](../e2e/resume.spec.ts).
