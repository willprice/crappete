# Game options

Each variant has its own option values. The selected variant supplies the initial values for a new game. See [VARIANTS.md](VARIANTS.md) for the rules shared by the variants and [RULES.md](RULES.md) for move definitions.

## Settings

| Option | Type | Pagat | Mum's variant | Effect |
| --- | --- | --- | --- | --- |
| Play directly from own waste | Boolean | Off | On | Allows the exposed top waste card to move to a legal tableau, foundation or opponent reserve or waste. |
| Maximum waste recycles | Nonnegative integer or unlimited | Unlimited | 1 | Limits how many times each player can turn their waste into a new stock per game. Zero disables recycling. |
| Allow skipping compulsory moves | Boolean | On | Off | Allows a lower-priority legal action while a compulsory move is available. |
| Allow calling Crapette | Boolean | On | Off (proposed) | Allows a player to challenge an opponent's skipped compulsory move under the calling rules. |

Pagat's published rules specify no fixed recycle cap. The digital defaults allow a missed priority to be challenged, reflecting the traditional “Stop!” procedure. Confirm this digital interpretation during review.

Illegal card placements are always rejected. The direct-waste setting changes source availability. Suit, rank and destination rules still apply.

## Interactions

- With skipping off, the engine enforces compulsory moves. Calling cannot succeed because no compulsory move can be skipped.
- With skipping on and calling off, players may skip compulsory moves without a penalty.
- With both settings on, a skipped compulsory move can be challenged before the turn ends. See [RULES.md](RULES.md#10-illegal-moves-and-calling-crapette) for the proposed resolution.

## Recycle limit

A recycle is counted only when a nonempty waste becomes a new stock. Drawing and discarding do not count. After reaching a finite limit, a player can still use their other available cards and the opponent can still load onto the waste.

Recycle counts are tracked separately for each player and reset for each new game. Saving and restoring a game preserves the variant, effective settings and counts.

## Open decisions

- Confirm the digital Pagat settings and whether players may override them.
- Confirm the default for calling Crapette in Mum's variant and the penalty and timing described in the rules.
- Decide whether the computer calls Crapette automatically when calling is enabled.
- Decide whether to expose match scoring, computer speed and undo as settings. Their defaults and allowed values remain unspecified.
