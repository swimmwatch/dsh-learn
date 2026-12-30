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

## Comments

### G9 Authoring self-check — 2026-12-30

Partial implementation. Status is unchanged. The retained confirmation now gates retirement of the
course's base records and deletion authority; the installed native path has no producer for this
original-store readback yet. No real collection command was issued.

| Rule | Owner and smallest evidence |
| --- | --- |
| AC 1 / D6 / US-25 / KB-18 / owned collections: act on precisely one course's confirmed bases, including the unfinished replacement, never on a prefix or a caller endpoint. | [Cleanup proof](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts#L125-L136) derives exact course/base IDs and row checksums from the acknowledged scope, not from a live list. [SQLite reopen witness](../../../tests/integration/course-deletion-recovery.test.ts#L277) observes only the independent `1` and `4` slots, keeps the foreign course and base, and does not replay archives. It proves which receipts Authoring requires, not a vendor DELETE. |
| AC 1–2 / D6 / MENV-13 / delete operation and persistence 230–241: explicit existing decision hides the course before cleanup; unavailable or uncertain index effect retains the deciding row and enough evidence, and later authoritative absence may finish cleanup. | [Preview](../../../packages/learn/src/host/authoring/service/preview-course-deletion.ts#L69) names the index in the existing consequences only when it is present in scope; [preview cases](../../../tests/host/authoring/preview-course-deletion.test.ts#L44-L113) cover both inputs. [Retirement gate](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts#L220-L240) is after managed files and before record/authority retirement. The SQLite witness observes an acknowledged live decision, pending without a receipt, the same state after a real reopen, refusal on only one receipt, then completion with both. The existing [native discard witness](../../../tests/integration/course-agent-host.test.ts#L420) independently observes one decision, reply and selected archive. |
| AC 3 / D6 / T2 / native write scopes, deciding proof, and recovery architecture: refuse unknown generation, unexpected owner or scope and unsettled native writes. | [Cleanup](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts#L163-L193) rechecks current authority and remaining scope before consuming receipt evidence. The [foreign approved-slot control](../../../tests/integration/course-deletion-recovery.test.ts#L552) rejects even an absent foreign base without reading any receipt. The focused run includes `requires known generation and refuses damaged scope`, `deletion captures all owned build kinds`, `a failure diagnostic written without acknowledgement prevents same-open retry`, and `a lost generation after removing the unreadable course row cannot retire damaged authority`. Those cases cover generation/owner, unsettled state, retained reason and reopen independently of the synthetic receipt. |
| US-26 / existing deletion policy: do not modify reading history of another course, originals, packages, shared data or independent sessions. No new UI, approval, endpoint, executor, or launch on retry. | Only Authoring's existing preview and verified cleanup change. The same [recovery suite](../../../tests/integration/course-deletion-recovery.test.ts) includes the real startup path that preserves originals, exported files and foreign records, and the controlled profile singleton/foreign material cases. Host, public tool registration, storage inventory and generation 13 are unchanged; the strict shape and history tests pass. No screen applies. |
| AC 1–2 / D6 / G8 binding: on an eligible ordinary use, qualify the original instance and bind exact native effect and independent authoritative absence before retiring. | **Blocked at the native producer.** [G8 capture](../../../packages/learn/src/host/materials/tools/native-local-search.ts#L949-L971) accepts build and probe stages. Ticket 10's planned qualified-store accessor can match a current endpoint, not the original collection artifact after reopening. [Base records](../../../packages/learn/src/host/materials/storage/knowledge-base-records.ts#L52-L63) store no original instance identity. Even an authenticated miss on an alternate owned instance proves nothing about the old artifact. A bounded positive provenance observation on the original owned collection followed by same-lease acknowledged delete and absence could settle a receipt during that use. [Ordinary discard](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L439-L450) returns only its canonical answer and [recovery wiring](../../../packages/learn/src/host/index.ts#L522-L535) runs at opening; neither releases those exact cleanup commands on the normal agent path. Without an authorized handoff and original-ownership evidence, receipt readback remains false. No second observer or speculative parser was added. |

Checked source commit `b738943e6a4b88ae0896de4bb79ae89a461e1ea9`, tree
`77826653edef96835a0d75e8282c1416d66e4614`, on stable Task
`b8cadaa4c48a2f12f93a770ef6da6bec5928bcae`; merging that exact tip was already up to date.
Receipts are in this worktree under `.local/task-runs/dsh-learn-roadmap-47/`, with separate
`.stdout`, `.stderr`, `.exit` and post-merge command `.meta` files. Commands used
`PATH=/home/harness/.local/bin:$PATH`; Vitest used `VITEST_MAX_WORKERS=2` for the final run.

| Command and scope | Actual outcome and receipt stem |
| --- | --- |
| `pnpm install --frozen-lockfile --offline` at the base | Exit 0 `13-install-offline`, locked cache only. |
| `pnpm exec vitest run --project node tests/integration/course-deletion-recovery.test.ts -t 'independently absent'` | `13-index-red` exit 1 initially because the fixture had no selected conversation link. After fixing the fixture, `13-index-tracer-red` exit 1 for the missing gate: `course-not-found` instead of `course-deleting`; `13-index-tracer-green` exit 0. |
| `pnpm exec vitest run --project node tests/host/authoring/preview-course-deletion.test.ts` | `13-index-preview-red` exit 1 for the missing index consequence; both preview cases pass in `13-owner-final`. |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/authoring/{storage/cleanup-course-deletion,service/finish-course-deletion,service/preview-course-deletion}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/13-owner-final-report tests/integration/course-deletion-{recovery,decision,inventory}.test.ts tests/host/authoring/{preview-course-deletion,finish-course-deletion,decide-course-deletion}.test.ts tests/integration/knowledge-base-start.test.ts tests/{integration,tooling}/storage-generation.test.ts` | `13-owner-final` exit 0: 235 passed in 9 files, 180/180 branches with unchanged floors. The earlier `13-owner-first` passed on the same source before commit and the stable-tip merge check. |
| `pnpm exec vitest run --project node tests/integration/course-agent-host.test.ts -t 'the mounted tools publish one decision'` | `13-native-reply` exit 0: 1 passed, 2 not selected. Unchanged native deletion protocol, not a native index receipt test. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`, where `paths` is the five changed TS files at the checked commit | All exit 0 (`13-types-first`, `13-eslint-first`, `13-format-first`); Host type coverage 99.82%, Client 100%. |
| `git -c core.hooksPath=/dev/null merge --no-edit b8cadaa4c48a2f12f93a770ef6da6bec5928bcae`; source commit message on `pnpm run lint:commit` stdin; `git diff --check` | Exact tip was already up to date (`13-stable-merge`); commit lint (`13-source-commitlint`) and diff check passed. |
| `pnpm exec markdownlint-cli2 .scratch/dsh-learn-roadmap-47/issues/13-clean-only-the-deleted-courses-index.md`; `git diff --check` on the Comments addition | Both exit 0 (`13-comments-lint`, `13-comments-diff`). |

Not run: aggregate, stand, Bash operating-system execution, real model/vendor, benchmark or live
activation. The coordinator must reconcile the positive native handoff and original-store receipt
before marking this ticket complete; do not treat the synthetic Authoring check as that evidence.
