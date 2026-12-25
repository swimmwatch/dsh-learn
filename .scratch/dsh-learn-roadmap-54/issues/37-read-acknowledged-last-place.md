# 37: Read the acknowledged last place without reopening

**What to build:** Have the feature repository read the acknowledged last place from the native domain and retain typed unavailability during quarantine. Strengthen the existing late-abort regression at the native dispatch boundary.

**Blocked by:** Integrated 14 at `bae7daa7a2d2deb47ea1ddff10284bb4be86d1f4` and Dot's direct approval of this split.

**Group:** 10, proposed review correction; no new full review.

**Status:** needs-triage

**Budget:** The original changed 261 lines in six files. The locally tested, uncommitted correction changes 100 lines in three files; the combined diff changes 293 lines in seven files. Keep the production file limit of 69 physical lines and the existing per-ticket limits of 300 changed lines, six files, 10 full code reads and 40 KiB of documented inputs.

## Inputs and paths

- [14](14-confirm-one-record-write-scope.md#acceptance-criteria), lines 24–29; [10](10-write-confirmed-records.md#acceptance-criteria), lines 24–28; [native write scope](../spec.md#native-evidence-and-decision), lines 101–105; [architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 13 and 66; [replacement semantics](../../../docs/contracts/entities/persistence.md#запись-поверх-нечитаемой), lines 103–105.
- Expected changes: `packages/learn/src/host/reading/storage/last-place-repository.ts`, `packages/learn/src/host/reading/storage/last-place-write.ts` and `tests/integration/storage-last-place.test.ts`.

## Acceptance criteria

- [ ] The same service instance reads the confirmed replacement after native acknowledgement without reopening. Reuse classification at the feature owner. Preserve distinct missing, damaged, newer and unavailable outcomes, including `read-failed` until reload during native quarantine. No new cache or product wiring.
- [ ] Use temporary SQLite to verify late cancellation after dispatch and before acknowledgement resolves. Keep the independent pending assertion, native notification and observer-failure checks, subsequent independent write and reopen evidence. No artificial rollback or retry.
- [ ] Independently verify the existing patch with bounded inputs before committing. Keep the original overrun and red/green logs. Frozen install, full `check`, package, diff and message lint must pass; the original reviewers recheck their findings only. No stand, diagnostics ticket 15 or Group 11.

## Comments

- 2026-12-25 UTC — The unchanged integration tip is the parent of the saved working patch, not a correction commit. Local full checks passed 476 regular and 31 offline tests. The executor reported 94,039 bytes of source excerpts and navigation and nine full code reads. The input overrun is not waived; verify only the narrow correction independently.
