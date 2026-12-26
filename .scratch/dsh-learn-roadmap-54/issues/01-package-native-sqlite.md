# 01: Package and mount the pinned native SQLite backend behind the lock

**What to build:** An installable Learn archive uses its own pinned native SQLite row only behind the verified profile lock. Nothing changes in shared or foreign routing.

**Blocked by:** 07 (native profile/lock gate and readiness; includes 02's real-process lock proof).

**Group:** 3 (parallel with 03; disjoint files).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 235 edited lines; at most 8 full code reads.

## Inputs

- [Spec, D1–D2 and Acceptance 1/5](../spec.md#implementation-decisions), lines 34–35, 68 and 72; [Task scope and preparation](../../dsh-learn-roadmap/issues/54-safe-storage.md#scope), lines 35–42 and 161–163; [storage conventions](../../../docs/contracts/conventions.md#хранилище), lines 55–79. Verify the exact package peer, licence and public configuration API cited there and use 07's locked configuration provider.
- [Package manifest](../../../packages/learn/package.json), lines 8–48; [CI package check](../../../.github/workflows/check.yml), lines 42–56; [package tooling](../../../tests/tooling/package.test.ts), lines 44–52, 121–129 and 154–192.

## Expected changes

`packages/learn/package.json`, `pnpm-lock.yaml`, `README.md`, `packages/learn/cordis.patch.yml`, `packages/learn/src/host/storage/profile-store-lock.ts`, `tests/tooling/package.test.ts`. The private group adds the real native SQLite row with the lock-service `inject` and its actual configuration from the Learn-side locked provider. Type that consumed configuration against the pinned backend's public contract; no dummy import, extra validation layer, Knip exception or unconsumed dependency. Do not open the product course domain or enable record writes until 11. Add other storage dependencies only when required by actual package resolution or consumption, not for future schemas.

## Acceptance criteria

- [x] Frozen install, full `check` (including Knip) and `check:package` pass on one commit with the pinned `0.3.0-rc.4` runtime dependency, MIT licence and real native consumption.
- [x] The archive regression asserts the shipped private row depends on the lock provider and selects its native SQLite configuration, leaves foreign rows alone, and ships no test fixtures, generated local data or bundled copy of DSH. Verify that native activation works with the gate and stays pending without it, using the existing composition seam; no product record writes or JSON fallback.

## Pinned references

- [Typed configuration](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/config/config.go)

## Comments

- 2026-12-25 UTC — The integrated implementation changed 200 lines in six files, using the Host composition entry instead of changing the lock primitive. The proposed [bounded review correction](28-fix-native-sqlite-activation.md) reaches a seventh file cumulatively because path checks belong to the lock owner. Preserve the existing tests and required packaging changes; keep this ticket open pending the correction.
- 2026-12-25 UTC — `71643962a8fed282a39a3a2f612a89cddb2f5950` and the approved correction in 28 are integrated. The packed native row and built Host passed lock, remount and isolation assertions. Standards cleared its major; keeping the combined packaged/native test in tooling is a nonblocking location finding. No course domain or product write was exercised.
