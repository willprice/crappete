# Project instructions

## Canonical specifications

- The [specs/](specs/) directory is the canonical source of truth for game behavior. Start with the [specs index](specs/README.md), then read the relevant rules, options and variant specifications.
- Treat deviations between the implementation and the specification as implementation bugs. Fix the implementation and its tests to match the specification.
- Never change the specification merely to match existing code or failing tests. Change it only when the user requests or approves a rules change.
- If the specification is ambiguous or internally inconsistent, identify the ambiguity and ask the user before choosing a rule.
- When changing game behavior, read the specification first and add or update tests covering the relevant rules.

## Platform direction

- The current port targets the web through Rust and WebAssembly. Android and iOS integration is planned for a later phase.
- Keep the domain and application crates platform-independent. Keep browser APIs, WebAssembly bindings and storage in adapters.
- Preserve portable interfaces and deterministic tests so native Kotlin/Swift bindings can be added later without rewriting game rules. Do not add mobile integration work to the web-only port.

## Pre-push verification

- Use the [verify-before-push skill](skills/verify-before-push/SKILL.md) before pushing. Run `bash scripts/verify-before-push.sh` against the exact proposed commit and fix failures first.
- Match the pinned Rust toolchain used by CI. Leave packaging, browser smoke and mutation testing to GitHub Actions unless local investigation is needed. Check the pushed CI run and report its status.
