# Crapette

A single-player Crapette game with a Rust rules engine and computer player, compiled to WebAssembly for the browser.

See the [game specifications](specs/README.md), [architecture](ARCH.md), [rules audit](AUDIT.md) and [development log](CHANGELOG.md).

## Build and play

Install stable Rust, Node.js 22 or newer, the WebAssembly target and the matching binding generator.

```sh
npm ci
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130 --locked
npm run build
python3 -m http.server 8767 --bind 127.0.0.1 --directory web/dist
```

Open http://127.0.0.1:8767/index.html. The TypeScript build writes the self-contained site to `web/dist/`. Design studies are available at `/studies/mockups/table.html` after building. Serve it over HTTP or HTTPS so the browser can load the WebAssembly module.

Mum’s variant is the default. Games are saved in browser local storage using the existing save key.

## Checks

```sh
npm run format:check
npm run typecheck
npm test
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked
npm run build
CHROME_BIN=google-chrome npm run test:browser
```

The browser smoke test requires Chromium or Chrome. GitHub Actions runs these checks and builds the web target.

## Project status

The Rust workspace is the game implementation. Mobile integration is deferred.

Run `npm run format` to format TypeScript sources with Prettier.

## Rust mutation testing

Install the CI version and run the workspace alias.

```sh
cargo install --locked --version 27.1.0 cargo-mutants
cargo mutate
```

The alias mutates all workspace crates and runs workspace tests for each mutant.
Results and logs are written to `mutants.out/`. Generate the Markdown summary with
`node --import tsx scripts/mutation-report.ts` after installing Node dependencies.

GitHub Actions runs mutation testing in a separate job and uploads the report and
logs for each run. Surviving mutants are reported without failing CI while test
coverage is being improved. Mutant timeouts are listed in the report and emit a
warning. Tool or baseline failures still fail the job.
