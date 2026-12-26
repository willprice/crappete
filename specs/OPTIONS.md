# Game options

Each variant has its own option values. The selected variant supplies the initial values for a new game. See [VARIANTS.md](VARIANTS.md) for the rules shared by the variants and [RULES.md](RULES.md) for move definitions.

## Option definitions

| Option | Type | Effect |
| --- | --- | --- |
| Maximum waste recycles | Nonnegative integer or unlimited | Limits the number of times each player can turn their waste into a new stock per game. Zero disables recycling. |
| Allow skipping compulsory moves | Boolean | Allows a lower-priority legal action while a compulsory move is available. |
| Allow calling Crapette | Boolean | Allows a player to challenge an opponent's skipped compulsory move under the calling rules. |

Illegal card placements are always rejected. No option changes suit, rank, source or destination restrictions.

## Pagat settings

| Option | Default |
| --- | --- |
| Maximum waste recycles | Unlimited |
| Allow skipping compulsory moves | On |
| Allow calling Crapette | On |

Pagat requires compulsory moves in traditional play. The digital settings allow a missed priority to be challenged, reflecting the physical “Stop!” procedure. Unlimited recycling reflects the absence of a fixed cap in the published rules.

## Mum's variant settings

| Option | Default |
| --- | --- |
| Maximum waste recycles | 1 |
| Allow skipping compulsory moves | Off |
| Allow calling Crapette | Off (proposed) |

## Interactions

| Skip compulsory moves | Call Crapette | Behavior |
| --- | --- | --- |
| Off | Off | The engine enforces compulsory moves. Calls are unavailable. |
| Off | On | The engine enforces compulsory moves. There is no skipped move to challenge. |
| On | Off | Players may skip compulsory moves without a penalty. |
| On | On | A skipped compulsory move can be challenged before the turn ends. See [RULES.md](RULES.md#10-illegal-moves-and-calling-crapette) for the proposed resolution. |

## Recycle limit

A recycle is counted only when a nonempty waste becomes a new stock. Drawing and discarding do not count. After reaching a finite limit, a player can still use their other available cards and the opponent can still load onto the waste.

Recycle counts are tracked separately for each player and reset for each new game. Saving and restoring a game preserves the variant, effective settings and counts.

## Open decisions

- Confirm the digital Pagat settings and whether players may override them.
- Confirm the default for calling Crapette in Mum's variant and the penalty and timing described in the rules.
- Decide whether the computer calls Crapette automatically when calling is enabled.
- Decide whether to expose match scoring, computer speed and undo as settings. Their defaults and allowed values remain unspecified.
