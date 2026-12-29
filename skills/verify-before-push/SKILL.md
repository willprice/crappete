---
name: verify-before-push
description: Verify Crapette changes against the quick GitHub Actions checks before committing or pushing. Use for changes intended for the repository's main branch or a pull request.
---

# Verify before pushing

Run `bash scripts/verify-before-push.sh` from the repository root after the final edit. It runs the inexpensive formatting, type-checking, lint and unit tests from CI with the pinned Rust toolchain.

If a check fails, diagnose and fix it, then rerun the script. Verify the exact content intended for the commit. If unrelated working-tree changes exist, use an isolated copy of the proposed commit for the checks and preserve those changes.

Leave mutation testing, WebAssembly packaging and browser smoke tests to GitHub Actions unless the change specifically needs local investigation. Check the resulting CI run after pushing and report any failures or pending checks accurately.
