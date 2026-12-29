# 13: Clean only the deleted course's index

**What to build:** A confirmed course removal hides the course as before and retires only its owned search collections, immediately when available or at the next permitted access when unavailable.

**Blocked by:** 09.

**Status:** ready-for-agent

**Scope:** D6, US-25/26, T2; KB-18, MENV-13 and existing course deletion policy. Do not add environment removal or new deletion/consent UI.

**Screen/state IDs and boards:** None. Existing confirmed deletion and pending derived cleanup are chat/storage outcomes, not panel states. No boards.

## Inputs

- [Spec cleanup](../spec.md#d6-durable-publication-recovery-and-cleanup) 185–194, 211–216; [existing delete operation](../../../docs/contracts/creation-course.md#learn_discardcourse) 3995–4043; [deletion order](../../../docs/contracts/entities/persistence.md#удаление-курса) 230–241; [owned collections](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) 3407–3413, 3426–3429, 3459–3468; [existing deletion proof architecture](../../../docs/ARCHITECTURE.md#course-deletion-recovery) 190–198.
- [Deletion inventory](../../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts#L537-L577) 537–577; [deciding proof](../../../packages/learn/src/host/authoring/storage/course-deletion-decision.ts#L320-L370) 320–370; [cleanup binding](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts#L257-L300) 257–300; [existing finish](../../../packages/learn/src/host/authoring/service/finish-course-deletion.ts#L21-L55) 21–55, 119–143 and [Host wiring](../../../packages/learn/src/host/index.ts#L243-L269) 243–269, 308–340.
- [Native deletion fixture](../../../tests/integration/course-deletion-inventory.test.ts#L348) 348–400, 498–574; [recovery suite](../../../tests/integration/course-deletion-recovery.test.ts#L681-L712) 681–712, 1425–1454, 1635–1666. Consume 06's settled ownership and 09's accepted local-result binding; do not change 10's public search or onboarding file.

## Expected files

- [Existing inventory](../../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts), [cleanup](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts), [finish-deletion effects](../../../packages/learn/src/host/authoring/service/finish-course-deletion.ts), [Host wiring](../../../packages/learn/src/host/index.ts) restricted to deletion, and [existing deletion recovery test](../../../tests/integration/course-deletion-recovery.test.ts). If the current proof needs exact owned index identities, extend the existing deciding scope in [deletion decision](../../../packages/learn/src/host/authoring/storage/course-deletion-decision.ts) rather than create a separate consent or deletion path. Estimate: 5–6 files, about 240–310 lines. Coordinate new record/generation implications with the one inventory owner; no unreviewed compatibility shortcut.

## Acceptance criteria

- [ ] The existing confirmed deletion covers the affected course and preserves unrelated data. Cleanup names exactly its confirmed collections (including a replacement if present), never uses a prefix sweep or a caller-provided endpoint, and treats already absent as done only after an authoritative check.
- [ ] If the local store is unavailable, the confirmed deletion still hides the course. Retain the acknowledged evidence to finish derived cleanup on the next eligible ordinary use, with the direct local command flow and independent acknowledgement. Recovery neither starts Qdrant nor creates a worker/manager or a new privileged pathway.
- [ ] Reject cleanup for unknown generation, scope, owner or unsettled writes. Failure or unknown effect remains pending until receipts are reconciled; prove an unrelated course/base stays untouched and retained outcomes survive reopening.

**Smallest check:** existing temporary-store deletion/reopen flow with a controlled unavailable or ambiguous local effect and an independently named peer collection. Assert existing decision/visibility, scoped retry and no unsafe execution. No new vendor deletion benchmark or production data.
