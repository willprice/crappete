#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

run_check() {
  printf '\n==> %s\n' "$*"
  "$@"
}

run_check npm run format:check
run_check npm run typecheck
run_check cargo fmt --all -- --check
run_check cargo clippy --workspace --all-targets --locked -- -D warnings
run_check npm test
run_check cargo test --workspace --locked
printf '\nQuick CI checks passed. Packaging, browser smoke and mutation tests remain in CI.\n'
