# Game variants

A variant is a named set of rules and default options. The game uses the selected variant to determine its starting configuration.

## Pagat

Pagat is the traditional Russian Bank ruleset described by [Pagat](https://www.pagat.com/patience/crapette.html). The baseline rules are described in [RULES.md](RULES.md) and its digital option values in [OPTIONS.md](OPTIONS.md#settings).

- Players alternate turns and may make several moves per turn.
- The player's own waste is unavailable as a direct source.
- Foundation moves and filling empty houses from the reserve before revealing stock are compulsory.
- The published rules allow recycling the waste when the stock is exhausted and do not specify a fixed maximum number of recycles.
- The physical game permits a “Stop!” or “Crapette!” call for a missed compulsory move or illegal play. The digital game always prevents illegal card placements.

## Mum's variant

Mum's variant starts with the Pagat rules and uses its own defaults in [OPTIONS.md](OPTIONS.md#settings).

- The active player may play the exposed top card of their own waste onto the shared tableau, a foundation, or the opponent’s reserve or waste, following the usual destination rules. Reveal the next waste card immediately.
- Each player may recycle their waste once per game by default.
- Skipping compulsory moves is disabled by default and can be enabled.
- Calling Crapette is independently configurable and defaults to off in the current draft.
- Illegal card placements are always prevented.

The calling penalty and timing remain open for review in [RULES.md](RULES.md#10-illegal-moves-and-calling-crapette).

## Applying variants

- Store the selected variant and its effective option values with each saved game.
- Apply the same variant and settings to both players.
- Each variant supplies a value for every option. Use the selected variant's defaults when starting a new game. Where an option is configurable, a chosen value overrides its default for that game.
- Preserve the selected settings when resuming a game.

**Open decision:** Choose which variant is selected by default for a new game. Also confirm how Pagat's physical “Stop!” procedure should be presented digitally when compulsory moves are enforced automatically.
