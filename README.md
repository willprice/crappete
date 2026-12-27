# Crapette

A single-player Crapette game with a Rust rules engine and computer player, compiled to WebAssembly for the browser.

See the [game specifications](specs/README.md), [architecture](ARCH.md), [rules audit](AUDIT.md) and [development log](CHANGELOG.md).

## Build and play

Install stable Rust, Node.js 22 or newer, the WebAssembly target and the matching binding generator.

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130 --locked
node scripts/build-web.js
python3 -m http.server 8767 --bind 127.0.0.1 --directory web/dist
```

Open http://127.0.0.1:8767/index.html. The build writes the self-contained site to `web/dist/`. Serve it over HTTP or HTTPS so the browser can load the WebAssembly module.

Mum’s variant is the default. Games are saved in browser local storage using the existing save key.

## Checks

```sh
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked
node scripts/build-web.js
CHROME_BIN=google-chrome node test/smoke.web.js
```

The browser smoke test requires Chromium or Chrome. GitHub Actions runs these checks and builds the web target.

## Project status

The Rust workspace is the active web implementation. The previous JavaScript engine and mobile project remain in the repository as legacy code. Mobile integration is deferred.
