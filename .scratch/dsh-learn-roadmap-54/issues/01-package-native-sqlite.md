# 01: Package the pinned native SQLite backend

**What to build:** An installable Learn archive resolves its native SQLite backend without depending on an unrelated plugin or changing any storage route.

**Blocked by:** None (can start immediately).

**Group:** 1

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 4 files, about 135 edited lines; at most 5 full code reads.

## Inputs

- [Spec, D1 and Acceptance 1](../spec.md#implementation-decisions), lines 34 and 68; [Task scope and preparation](../../dsh-learn-roadmap/issues/54-safe-storage.md#scope), lines 35–42 and 161–163. Confirm the exact package peer and licence from the manifest cited there.
- [Package manifest](../../../packages/learn/package.json), lines 8–48; [CI package check](../../../.github/workflows/check.yml), lines 42–56; [package tooling](../../../tests/tooling/package.test.ts), lines 44–52, 121–129 and 154–192.

## Expected changes

`packages/learn/package.json`, `pnpm-lock.yaml`, `README.md`, `tests/tooling/package.test.ts`. Declare the native backend and storage/schema dependencies where used; use the existing dependency and Host loader contracts rather than bundling private copies of DSH. Reserve actual mount and path for 07/11.

## Acceptance criteria

- [ ] Frozen install and the existing archive check pass; the manifest pins the SQLite backend to `0.3.0-rc.4`, makes it available at native load time, and records the MIT licence.
- [ ] Archive tests assert the pinned runtime dependency and that test fixtures and generated local data remain outside the archive. No native route change or product write occurs in this slice.
