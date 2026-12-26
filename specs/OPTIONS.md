# Game options

This document defines the configurable settings for Mum's variant of Crapette. See [RULES.md](RULES.md) for the rules these settings affect.

## Settings

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| Maximum waste recycles | Nonnegative integer | 1 | Maximum number of times each player may turn their waste into a new stock per game. Zero disables recycling. |
| Allow skipping compulsory moves | Boolean | Off | When enabled, players may take a lower-priority legal action while a compulsory move is available. |
| Allow calling Crapette | Boolean | Off (proposed) | When enabled, a player may challenge an opponent's skipped compulsory move under the calling rules. |

See [VARIANTS.md](VARIANTS.md) for variant-specific defaults. These settings apply equally to the human and computer. Recycle counts are tracked separately for each player and reset for each new game. Saving and restoring a game preserves the settings and counts.

## Interactions

| Skip compulsory moves | Call Crapette | Behavior |
| --- | --- | --- |
| Off | Off | The engine enforces compulsory moves. Calls are unavailable. |
| Off | On | The engine enforces compulsory moves. There is no skipped move to challenge. |
| On | Off | Players may skip compulsory moves without a penalty. |
| On | On | A skipped compulsory move can be challenged before the turn ends. See [RULES.md](RULES.md#10-illegal-moves-and-calling-crapette) for the proposed resolution. |

Illegal card placements are always rejected in every configuration. Neither setting changes suit, rank, source or destination restrictions.

## Recycle limit

A recycle is counted only when a nonempty waste becomes a new stock. Drawing and discarding do not count. After reaching the limit, a player can still use their other available cards and the opponent can still load onto the waste.

## Open decisions

- Confirm the default for calling Crapette and the penalty and timing described in the rules.
- Decide whether the computer calls Crapette automatically when calling is enabled.
- Decide whether to expose match scoring, computer speed and undo as settings. Their defaults and allowed values remain unspecified.
