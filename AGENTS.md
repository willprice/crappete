# Project instructions

## Canonical specifications

- The [specs/](specs/) directory is the canonical source of truth for game behavior. Start with the [specs index](specs/README.md), then read the relevant rules, options and variant specifications.
- Treat deviations between the implementation and the specification as implementation bugs. Fix the implementation and its tests to match the specification.
- Never change the specification merely to match existing code or failing tests. Change it only when the user requests or approves a rules change.
- If the specification is ambiguous or internally inconsistent, identify the ambiguity and ask the user before choosing a rule.
- When changing game behavior, read the specification first and add or update tests covering the relevant rules.
