# Development and environment log

## Shuffle implementation

- Replaced the custom rejection loop with `rand` 0.10.5's slice shuffle through
  the existing `RandomSource` port. Seeded deals change with the new shuffle.
- Added tests for the RNG bridge and shuffling with a fixed source. No system
  packages were installed.

## Mutation testing

- Added the `cargo mutate` workspace alias and a GitHub Actions job that publishes
  mutation results, surviving mutations and logs.

## 2026-12-27

- Migrated browser code, design studies, build tooling and tests to TypeScript.
- Added strict TypeScript checks and npm-based build and test commands to CI.

## 2026-12-26

- Removed the retired JavaScript engine, Android project and their build and test paths. The web UI now uses the Rust adapters directly.

- Ported the active web engine, application service and computer player to Rust with WebAssembly bindings. Web CI now runs Rust checks and browser smoke tests. Mobile integration remains deferred.

- Added turn-based stock reveal and discard handoff, foundation priority, starter selection and recycle limits. Recorded the section-by-section rules audit in [AUDIT.md](AUDIT.md).
- Embedded card SVG artwork in the app to prevent missing faces during frequent table updates.
- Confirmed Mum’s variant as the default for new games and displayed the active variant in the app header.
- Aligned the Android table with the approved mockup, including horizontal tableau fans, centered personal piles, English-pattern card faces, original court art and drag-and-snap controls.
- Added direct top-waste play in Mum’s variant, including loading onto the opponent’s reserve or waste. Pagat retains its restriction.

- Created the Android WebView shell, independent JavaScript game domain, application ports, browser and computer adapters, and test adapters.
- Added a responsive card table, rules dialog, new-game flow and local game persistence.
- Added unit, application, browser and Android WebView smoke tests and GitHub Actions CI.
- Used the existing Android SDK and JDK 21 in Android Studio. No system packages were installed.
- Copied Gradle caches into `/tmp/crapette-gradle` to avoid modifying the read-only home cache. Gradle downloaded missing build dependencies there and built the debug APK.
- Generated the Gradle wrapper in the repository. Build outputs and local configuration are excluded from Git.
- Ran Chromium smoke tests with the existing headless Chromium installation. Local Android emulator testing requires an available emulator or device.
- Updated the computer to pause when no legal move is reachable through its stock and to avoid repeating tableau positions. Added regression tests.
- Replaced private tables with eight shared tables flanking a four-row, two-column suit foundation grid. Migrated older saves and added shared-table and blocked-computer tests.
- Added an editable traditional Crapette rules specification with source references and explicit variant decisions.
- Added a proposed per-player waste recycle limit of one to the rules specification.
- Documented separate settings for skipping compulsory moves and calling Crapette, with illegal placements always blocked.
- Moved the rules into `specs/RULES.md` and added `specs/OPTIONS.md` for settings and defaults.
- Added the Pagat and Mum’s variant specification and a specs directory index.
- Documented separate option defaults for Pagat and Mum’s variant.
- Consolidated variant defaults into one settings comparison table.
- Recorded the approved desktop/tablet layout and added four card-face design studies with separated indices and pips.
- Added drag-and-snap interaction to the table mockup, with legal destination highlighting and return animation for invalid drops.
- Selected English-pattern number cards and aces for the desktop and tablet mockup, retaining the original court illustrations and red ink.
- Added a ten-of-spades comparison with public-domain references, a spacing proposal and links to Waddingtons card galleries.
