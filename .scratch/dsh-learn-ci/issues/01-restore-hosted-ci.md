# Restore hosted CI verification

**Issue:** [#170](https://github.com/swimmwatch/dsh-learn/issues/170)

**Status:** claimed

**Route:** [Small Task](../../../WORKFLOW.md#route-small-task)

**Blocked by:** none

## Acceptance criteria

- Confirm the repository is public and enable only the existing `check` workflow; read back `active` without dispatching old commits or changing other settings.
- Remove the temporary local substitute from the current workflow and command guide. Preserve the shared lock for required local group checks and the five existing hosted gates.
- Verify the documentation diff and links, get one independent review, and merge only after Linux, macOS, Windows, `package` and `commits` pass on the final head with a fresh base. Check `main` after merging.

## Comments

- 2026-12-28 — Owner decision at 2026-12-29 01:30 MSK: restore `check` once the repository is confirmed public. GitHub reported `public`, Actions already enabled and `check` manually disabled; the targeted enable returned HTTP 204 and readback reported `active`. No other settings changed.
- 2026-12-28 — Claimed on `task-dsh-learn-ci-01` from `779709de`. Two active Task branches at preflight; 46 and 48 continue, and preflight 80–82 remains independent. Documentation and tracker only: no product or stand check applies.
