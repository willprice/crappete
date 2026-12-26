# Architecture

Crapette uses hexagonal architecture (ports and adapters). The Android activity hosts a local WebView and contains no game rules.

## Boundaries

- **Domain** (`src/domain`) owns cards, state, legal moves, transitions and victory detection. It has no browser, Android, storage or timing dependencies.
- **Application** (`src/application`) exposes a command dispatcher as the inbound port. It coordinates the domain and calls outbound ports for persistence and event publication.
- **Ports** (`src/ports`) document the contracts for game commands, snapshots and events. Adapters implement these contracts using ordinary JavaScript objects.
- **Adapters** (`src/adapters`) connect the application to browser storage, the table UI and a computer player. The computer chooses from legal commands and has no authority to mutate state.
- **Test adapters** (`test/adapters`) provide in-memory storage, recorded events and seeded randomness. Tests exercise the same ports without Android or browser globals.

## Flow

The table or computer submits a command to the application. The domain validates it and returns a new state. The application saves the snapshot and publishes an event. The table renders the snapshot and the computer schedules its next command. The computer pauses when no unvisited move is reachable through the stock cycle, and checks again after a player command. Commands rejected by the domain leave the state unchanged.

## Rules variant

Each player has a 52-card deck, a 13-card reserve, a stock and a waste. Eight shared tableau piles build downward in alternating colors. Either player may move an exposed card from any tableau. A vacant tableau is filled from the acting player’s reserve first, then their waste when available. Eight shared foundations build by suit from ace to king, with two foundations per suit arranged in four rows. The first player whose cards have all reached foundations wins. Stock is turned one card at a time and recycled when exhausted.

Version 1 saves are migrated to the shared-table layout when loaded.

## Delivery

The browser adapter is bundled with the domain into the Android assets directory by a dependency-free Node build script. The same assets can be served locally for browser smoke tests. Android loads only packaged assets.
