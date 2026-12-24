# 08: Keep checks green with the generated protocol copy

**What to build:** Exclude only the generated `packages/protocol-build-only/` directory from lint and formatting. Keep the full checks working with the copy present and with it absent.

**Blocked by:** 01 — Move the package without changing behavior (resolved). Requires the passing protocol work in `26b1fbb`, integrated on the Task branch at `c57eb64`; not blocked by the open status of 02.

**Group:** 2

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** Up to four changed implementation files and 120 edited lines; at most 10 complete code reads and 40 KB of document inputs.

## Inputs

- [Ticket 02 review](02-pin-protocol-inputs.md#comments) and [spec verification](../spec.md#testing-decisions), including criterion 4.
- [Tool configuration rules](../../../docs/LINTING.md#tool-configuration) (47–48); `eslint.config.js:83–109`, `.prettierignore`, `tests/tooling/lint-config.test.ts`, and `scripts/prepare-rpc-protocol.ts`.

## Acceptance criteria

- [ ] A tooling regression verifies that the generated directory is excluded without weakening source or product checks; `pnpm run check` passes both with the actual prepared copy present and without it.
- [ ] Frozen pnpm install passes with and without the copy, with the lockfile and workspace definition unchanged and only the two existing importers. `pnpm run check:package` passes with the copy present and the archive excludes it. No stand is started.

## Comments

- Decided by Dot — This Group 2 continuation isolates the remaining lint and formatting work because ticket 02 reached the WORKFLOW six-file limit. Ticket 03 remains blocked by both tickets.
