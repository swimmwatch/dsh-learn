# 28: Fix native SQLite activation review findings

**What to build:** SQLite mounts only with the private Learn gate, never follows existing database or sidecar aliases, and does not carry fresh-store evidence forward to a later activation.

**Blocked by:** Integrated 01 at `397c820a516aa2e097e6444ab34066a8689b32d1` and direct review of this split. No dependency on closing 01 first.

**Group:** 3, proposed residual review correction; not a new group or full review.

**Status:** needs-triage

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** Four files and 139 changed lines measured on the local candidate; hard caps remain 6 files, 300 changed lines, 10 full code reads and 40 KB documented inputs. Combined 01 and correction touch seven files; do not remove useful tests or packaging evidence to fit one ticket.

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 34–35, 38 and 68–72; [original ticket](01-package-native-sqlite.md#acceptance-criteria), lines 22–27; [storage conventions](../../../docs/contracts/conventions.md#хранилище), lines 55–79.
- At the integrated base: [private composition](../../../packages/learn/cordis.patch.yml#L5-L17), lines 5–17; [freshness handoff](../../../packages/learn/src/host/index.ts#L29-L42), lines 29–42; [profile lock](../../../packages/learn/src/host/storage/profile-store-lock.ts#L20-L60), lines 20–60; [native regression](../../../tests/tooling/package.test.ts#L213-L248), lines 213–248. Read only the pinned native declarations or implementation excerpts needed for these findings.

## Expected changes

`packages/learn/cordis.patch.yml`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/storage/profile-store-lock.ts`, `tests/tooling/package.test.ts`. Keep the actual built-Host and native loader evidence, plus source tests for the unchanged coverage floor. No course-domain opening, writes, stand or later group.

## Acceptance criteria

- [ ] Remount native SQLite before the first consumer handoff: a later activation cannot reuse the previous `fresh: true`. Preserve the existing one-shot and drain regressions.
- [ ] With an inherited same-name gate and a contended Learn lock, the foreign provider is not called, private SQLite does not open or create files, and foreign data remains unchanged.
- [ ] Existing database or sidecar aliases fail closed as `not-open`; cover database symlink/hardlink, sidecar symlink, and a sidecar alias encountered after remount. Foreign targets remain unchanged.
- [ ] Run the existing full and packaged checks, save red/green evidence, and have the same reviewers verify only their findings and changed lines. No coverage waiver or new full review.
