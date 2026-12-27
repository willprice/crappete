# Architecture

Crapette uses hexagonal architecture. The active implementation runs the Rust engine in the browser via WebAssembly.

## Crates

- `crates/domain` owns cards, game state, legal commands, transitions, turn handling and variant rules. It accepts a `RandomSource` for deterministic deals.
- `crates/application` owns the game service, versioned save migration and the `GameStore` and `EventSink` ports. A failed store operation leaves the service state unchanged.
- `crates/ai` selects commands using `VisiblePosition` and the engine’s legal commands. It cannot inspect hidden stock or reserve cards.
- `crates/web` exposes the service and computer through wasm-bindgen. The browser boundary uses JSON for compatibility with the existing table UI and saved games.

## Browser adapter

The table UI renders the state, submits commands and schedules the computer. `web/game-service.js` connects the WebAssembly session to browser storage and notifications. `web/computer.js` calls the Rust computer player. `web/card-display.js` supplies display helpers backed by Rust.

`scripts/build-web.js` compiles the WebAssembly module and packages the UI and card artwork into `web/dist/`. The UI is shared with the previous implementation, with the Rust adapters substituted at build time. No JavaScript game rules are included in the web build.

## Tests

Rust integration tests exercise the domain, application ports and computer. Property tests check card conservation and turn handoff across generated games. The Chromium smoke test serves the built site and exercises the real WebAssembly interface, dragging, discard, computer play and persistence.

## Future platforms

Android and iOS integration is deferred. Keep the Rust domain and application free of browser and platform APIs so a future native binding crate can expose the same service. The old JavaScript engine and mobile project remain for reference and are outside the active web build.
