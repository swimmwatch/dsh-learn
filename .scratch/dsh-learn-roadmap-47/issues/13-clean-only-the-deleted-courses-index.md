# 13: Clean only the deleted course's index

**What to build:** A confirmed course removal hides the course as before and retires only its owned search collections, immediately when available or at the next permitted access when unavailable.

**Blocked by:** 09.

**Status:** resolved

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

### G9 ordinary scoped command continuation — 2026-12-30

The owner's follow-up approved an additional bounded service-only frame on the exact existing
successful discard reply and use of the already registered G8 command/result handler. This replaces
the implementation blocker recorded above for the supported known-point path; it does not change the
canonical `ConfirmationOutcome`, `course-deleting` error, consent, generation, or ticket status.

| Rule | Owner and smallest evidence |
| --- | --- |
| AC 1 / D6 / KB-18: exact original artifact, not a prefix or current listener alone | [Authoring provenance](../../../packages/learn/src/host/authoring/storage/course-index-provenance.ts) joins the strictly classified approved course/base, operation/model and completed part to the pinned stored source version/result. It reconstructs the exact original G8 point ID and payload from the verified bytes, with no passage text in the handoff. The [mounted native test](../../../tests/integration/course-index-native-cleanup.test.ts) publishes a real temporary-store portion through controlled G8 tool outcomes, challenges missing, changed and unacknowledged facts, then shows a bounded model-only frame separately from the canonical answer. [Retained-scope tests](../../../tests/integration/course-deletion-recovery.test.ts) still cover both answering and replacement identities and a foreign base. |
| AC 1–3 / D6 / T2: require positive point provenance, one controlled exact delete intent, independent authoritative same-store absence; neither a missing point, bare `404`, unsolicited result nor wrong listener settles cleanup | [Command stages](../../../packages/learn/src/host/authoring/tools/course-index-cleanup.ts) accept only the literal addressed exact-ID read, bodyless collection delete and bodyless `exists` read through the [one G8 handler](../../../packages/learn/src/host/index.ts#L723). At admission, native entry and result they recheck the original lease and current acknowledged scope; a matching result from another instance or replaced proof is not authority. The [mounted test](../../../tests/integration/course-index-native-cleanup.test.ts) independently supplies `404`, a foreign payload, the original point, an ambiguous delete and positive absence; the dispatcher body is never called for rejected exact intents, never retries a dispatched delete, and unrelated endpoints do not settle it. The [controlled port](../../../tests/integration/course-deletion-recovery.test.ts) tests replaced/lost ownership, old results, wrong address and competing claims. Wire shapes follow the pinned pair's [retrieve points](https://api.qdrant.tech/api-reference/points/get-points) and [collection existence](https://api.qdrant.tech/api-reference/collections/collection-exists) contracts. |
| AC 2 / MENV-13 / existing discard and recovery: hide immediately, keep original bytes available, resume only the already-approved decision on eligible ordinary use, never ask or archive again | [Discard](../../../packages/learn/src/host/authoring/tools/course-deletion-tool.ts) releases working data only through the existing committed native reply gate. Same authorized `learn_discard` on a pending decision re-arms silently after its actual reply, still returning `dsh-learn/course-deleting`; peer qualification itself confers no deletion scope. [Recovery](../../../packages/learn/src/host/authoring/service/finish-course-deletion.ts) resumes only the addressed course after independent readback, outside command dispatch and any earlier course queue entry. The [mounted test](../../../tests/integration/course-index-native-cleanup.test.ts) reopens real temporary SQLite, observes pending, then the ordinary repeat with exactly one question, one effective delete and unchanged peer course. [Cleanup](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts) retains managed provenance files, exact base rows and the decision until their readback can be consumed; [coverage of the native confirmation](../../../tests/integration/course-agent-host.test.ts#L420) independently retains archive order and protocol. |
| Existing discard output budget and isolation: never change the normal answer to fit internal work | [Native registry rendering](../../../packages/learn/src/host/library/tools/register-course-tools.ts) appends only the separately bounded data frame. [Native tool visibility test](../../../tests/host/library/course-tool-visibility.test.ts) verifies a near-limit canonical archive outcome is unchanged when the extra frame cannot fit. No new public field, endpoint, tool, process, permission, or inventory change. |

**Intentional pending cases:** Without an authentic retained point (for example an empty replacement
whose creation was never corroborated), a current lease proves only a listener, not that it holds
the approved original base. After loss of the original lease or opening, a previously dispatched
delete whose original collection is already absent cannot be re-proved from absence alone. In both
cases retain authority and pending status. An authorized repeat can re-arm the scope, but it does not
re-emit working data on the error surface; if the prior successful model-only frame was never
delivered or is unavailable, the agent has no point address to continue and cleanup stays pending.

Checked source `e9f5de6d3b04b9fe1ba31785ba599ea5c4c6b35a`, tree
`7e1d686ce9079fbc1a582803e5e5de0ddd72ecd5`, with the exact stable Task tip
`2b7569c0925475e736014b2243edf768a2fba959` merged (`13-command-merge`, exit 0).
The same ignored receipt directory records independent command metadata, stdout, stderr and exit;
no tool output in these checks contains real credentials or learner data.

| Exact check and scope | Observed outcome and receipt stem |
| --- | --- |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/authoring/{storage/cleanup-course-deletion,storage/course-index-provenance,service/finish-course-deletion,service/preview-course-deletion,tools/course-deletion-tool,tools/course-index-cleanup}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/13-command-cov-final-report -t '^(?!.*native composed built course list)' tests/integration/course-index-native-cleanup.test.ts tests/integration/course-deletion-{recovery,decision,inventory}.test.ts tests/integration/course-agent-host.test.ts tests/host/library/{course-agent-wiring,course-tool-visibility}.test.ts tests/host/authoring/{preview-course-deletion,finish-course-deletion,decide-course-deletion}.test.ts tests/integration/knowledge-base-start.test.ts tests/{integration,tooling}/storage-generation.test.ts` | `13-command-cov-final` exit 0: 349 passed in 13 files, 1 built-only case unselected, 338/338 branches, unchanged floor. |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip`, with `paths` the changed TypeScript files against the merged tip | All exit 0 (`13-command-{types,eslint,format,knip}-final`); Host and Client type coverage 99.82% and 100%. |
| Initial and corrective runs | `13-command-red` lacked the consumer; `13-command-first` exposed a stale-scope failure. `13-command-native-{first,second,third,fourth,fifth,sixth}` record the command ordering, stale provenance snapshot and peer fixture corrections; the native case passes in the coverage reruns. `13-command-cov-first` 300/340 and `13-command-cov-second` 332/340 failed the unchanged coverage gate before targeted controls; `13-command-cov-third` passed 338/338. Initial lint/type and overflow-fixture lint failures are retained separately in the nonfinal receipts. |
| `pnpm exec markdownlint-cli2 .scratch/dsh-learn-roadmap-47/issues/13-clean-only-the-deleted-courses-index.md`; `git diff --check`; Conventional Commit message on `pnpm run lint:commit` stdin | Comments lint and whitespace checks exit 0 (`13-command-comments-md`, `13-command-comments-diff`); source commit message check exit 0 (`13-command-source-commitlint`). |

The controlled native commands did not execute Bash in the operating system or call a real
collection, model, vendor, stand or benchmark. No aggregate was run; the coordinator owns it.

### G9 review correction — exact native arm and durable retirement

The [owner's 30 December decision](../../dsh-learn-roadmap/issues/47-course-knowledge-base.md)
authorizes persistent index retirement outcomes. The correction starts at `c19719bc`, with
Task base `b8cadaa4`, and incorporates exact coordinator tip `425e6e97`. Status is unchanged.
This supersedes the earlier opening-local outcome maps and the missing retry error frame.

| Review and acceptance rule | Owner and smallest evidence |
| --- | --- |
| AC 1 and 3: join the exact approved operation, material pins, plan and counts; disclose and fence live work. | [Provenance](../../../packages/learn/src/host/authoring/storage/course-index-provenance.ts) uses the single strict Materials joined read and unchanged pinned result reader. [Mounted cleanup](../../../tests/integration/course-index-native-cleanup.test.ts) refuses altered subject materials, plan and counts before source read; an actual admitted active build is named before deletion, is fenced through the existing executor, and supplies no index handoff. No new manager or post-decision rewrite of approved build rows. |
| AC 1 and 2: original native Session, turn, workspace, lifetime and actual reply. | [Discard](../../../packages/learn/src/host/authoring/tools/course-deletion-tool.ts) requires the existing committed native reply gate as well as a bounded content projection. The pinned rc.4 `ToolDefinition.finalizeContent` projects only a separate model-facing block for this token and the expected canonical outcome. The mounted witness proves an overflow followed by an authorized retry, unchanged `course-deleting` error metadata/message/first block, no arm for a foreign Session, and refusal of old commands on a new qualified turn. The controlled lease test loses a workspace/lease on unrelated Bash and cannot revive its original arm. |
| AC 2 and 3: no repeated uncertain dispatch; acknowledge exact absence separately. | [Native command stages](../../../packages/learn/src/host/authoring/tools/course-index-cleanup.ts) and [acknowledged writes](../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts) retain `attempted` before any DELETE body, clear it only on definitive native no-launch, and write `absent` only for authoritative same-origin readback. The mounted temporary SQLite cases observe the marker at native entry, fail a premark without dispatch, prove native `ABORTED_BEFORE_DISPATCH`, and distinguish (1) an ambiguous dispatch that remains hidden and supplies no fresh DELETE after reopen and (2) a settled absence whose interrupted SQLite cleanup finishes after reopen without Bash. A bare 404, a peer address and foreign points remain insufficient. |
| AC 3: immutable approved proof; no guessed generation, owner or outcome. | Generation 14 adds an optional strict receipt to the existing ordinary deletion or damaged confirmation; it adds no table or native permission. [Scope validator](../../../packages/learn/src/host/storage/deletion-scope-evidence.ts) rejects a foreign key, changed checksum, foreign confirmation, duplicate target or unsupported birth. [Recovery suite](../../../tests/integration/course-deletion-recovery.test.ts) verifies both approved targets are required, binds each update to exact acknowledged point evidence, fences a lost durable write ACK, and refuses pre-14 pending index promotion without any artifact or stamp change. [Generation gate](../../../tests/tooling/storage-generation.test.ts) retains prior hashes, including 13, and appends the measured schema/history evidence for 14. |

Known limits: loss of the original live qualified lease after an uncertain DELETE leaves that
attempt pending: no supported persistent physical store identity is available. The same listener
address, an authenticated miss or a new turn is not proof of the old artifact's absence. A fresh
generation 14 target without an attempt can proceed only with exact positive point provenance and
the existing dedicated-store operating prerequisites. An empty replacement with no such witness
and a running or unsettled build remain pending. The existing G7 stop command requires an admitted
course; after the deletion decision it cannot write a new durable stop and thereby replace the
approved checksums. The existing live executor is nevertheless cancelled before cleanup. A
predecessor-13 approval with index targets and no receipt is preserved, not reset or promoted.

**Correction receipts.** Checked durability source `144ebbdfce74e8ee5b3f65ec2905820e808228e1`
and test witness follow-up `3af819ed97aabcbf3cd407592d4b8bd26aed5cc3`; Host-only follow-up
`a919a653855500a48456c4b4146ffcfe812d6911`. Receipts are under
`.local/task-runs/dsh-learn-roadmap-47/` in the correction worktree (prefix `g9-correct-13-`),
with independent stdout, stderr and exit files. Commands use `PATH=/home/harness/.local/bin:$PATH`.

| Check and scope | Actual result |
| --- | --- |
| `pnpm exec vitest run --project node tests/integration/course-index-native-cleanup.test.ts`; equivalent targeted native tests with `tests/integration/course-deletion-recovery.test.ts` and `tests/host/library/course-tool-visibility.test.ts` | `join-red`, `frame-red`, `scope-red`, `active-red` each exit 1 at the missing owned boundary; the corresponding green receipts pass. `overflow-consumer` initially failed by reusing the fixture's old native step; the fresh native turn in `overflow-consumer-second` passes. |
| `VITEST_MAX_WORKERS=2 pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/authoring/{storage/{cleanup-course-deletion,course-index-provenance,pre-material-deletions},service/{finish-course-deletion,preview-course-deletion},tools/{course-deletion-tool,course-index-cleanup}}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g9-correct-13-final.coverage-rerun.report -t '^(?!.*native composed built course list)' tests/integration/{course-index-native-cleanup,course-deletion-recovery,course-deletion-decision,course-deletion-inventory,course-agent-host,knowledge-base-start,knowledge-base-native-command,course-draft-publication,material-transcript-recovery,storage-generation}.test.ts tests/host/library/{course-agent-wiring,course-tool-visibility}.test.ts tests/host/authoring/{preview-course-deletion,finish-course-deletion,decide-course-deletion}.test.ts tests/tooling/storage-generation.test.ts` | `final.coverage-rerun`: 467 passed in 16 files, one built-only witness unselected, **428/428 branches**, exit 0. No floor changed. Earlier nonfinal coverage and fixture-only failures are retained; `durable-coverage-third` passed the 467 functional checks but failed the branch floor (426/428). |
| `pnpm run typecheck`; `pnpm exec eslint --max-warnings 0 paths`; `pnpm exec prettier --check paths`; `pnpm exec knip` | Typecheck and type coverage (Host 99.82%, Client 100%), formatting and Knip pass. `final.eslint` failed on two test-only lint findings; `final.eslint-rerun` passes on the corrected witnesses. `paths` is the changed TypeScript in the durability slice from `58660b8d`. |
| `pnpm exec vitest run --project node tests/integration/{course-index-native-cleanup,knowledge-base-native-command}.test.ts`; focused ESLint and Prettier on the Host composition | `ordinary-bash`: 45 passed in 2 files, exit 0. Unrelated Bash can observe loss of an existing arm but cannot start a Learn storage opening. |
| `pnpm exec markdownlint-cli2 docs/ARCHITECTURE.md .scratch/dsh-learn-roadmap-47/issues/13-clean-only-the-deleted-courses-index.md`; source messages via `pnpm run lint:commit` stdin; staged `git diff --check` | Pass; no hooks. Private generation evidence is appended only, not a released stamp or a public schema change. |

No live vendor, actual Bash DELETE, benchmark or stand ran. The coordinator owns the unchanged
aggregate and the original reviewers' targeted recheck. The stated pending cases are not accepted
as successful collection cleanup.

### Published-main merge and quiescent partial build recheck

The ordinary two-parent merge `65f6a9e553e006300835ddf69d1a67d9b867c53a` (tree
`9b5e76afd1e857a8304b143d75f72dff65f8e9f8`) joins `fdb309075356b9d469585d6c8a6b03f1b9abb988`
and the exact published main pin `4ad684e882beb761fc29ab686df2264819b047e7`. Published generations
1–11 and their digests are unchanged. The cumulative append is 12 (knowledge-base tables), 13
(restarted closure), 14 (processing mark), 15 (durable index retirement). The receipt birth fence
uses the named effective generation 15. The previously noted predecessor 13 in the provisional
line is now predecessor 14 in the cumulative inventory. The real published generation 11
fixture upgrades with its studied mark and original records intact; the pending generation 14
index deletion is preserved byte-for-byte, unstamped and without effects.

| Rule | Owner and witness |
| --- | --- |
| Preserve both writer contracts across the merge. | [Record writer](../../../packages/learn/src/host/storage/record-writer.ts) retains the published studied-mark prior read and opaque preservation/acknowledgement ordering, and the G9 exact knowledge-base readback, material basis revision and unknown-write fences. Deletion retains both published studied-mark evidence and index ownership. [Generation gate](../../../tests/tooling/storage-generation.test.ts) checks the merged live shape and complete history. The `g9-main-shapes/measure` receipt verified the authoritative earlier hashes directly from their pinned source, checked that the two published parser changes were disjoint from provisional knowledge-base changes, and compared the newest cumulative schema against the actual merged parsers. |
| AC 1–3: quiescent admitted work no longer blocks retirement solely because its approved record still says `running`. | [Existing executor](../../../packages/learn/src/host/materials/service/stop-knowledge-base.ts) proves that a confirmed deleting marker keeps admissions closed and no live owner remains. [Provenance](../../../packages/learn/src/host/authoring/storage/course-index-provenance.ts) still requires strictly joined, acknowledged records with no `processing` part, plus the independently verified original point. It changes no operation record or proof checksum. [Mounted case](../../../tests/integration/course-index-native-cleanup.test.ts) reaches `read` plus `not-started` while the build remains `running`, confirms the existing active-work disclosure, then proves and retires only that addressed collection. [Executor boundary](../../../tests/integration/knowledge-base-operations.test.ts) rejects ordinary and still-live admissions and accepts a quiescent confirmed deletion. |

The second row is implemented at `df79b5c03636562cd5ba88afe7f69365036bd4c3`. Unknown writes,
`processing` rows and lost original leases without confirmed readback still remain pending.

| Check and scope | Actual outcome at named receipts |
| --- | --- |
| On `65f6a9e5`: `pnpm run build`, then `pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts tests/integration/{storage-generation,course-deletion-decision,course-deletion-inventory,course-deletion-recovery,course-draft-publication,material-transcript-recovery,knowledge-base-start,knowledge-base-operations,knowledge-base-native-command,course-index-native-cleanup,storage-record-writes,course-agent-host,learner-record-generation,host-service}.test.ts tests/host/reading/mark-studied.test.ts` | `g9-main-selected` initially failed on the mismatched predecessor fixture and missing compiled Host. `g9-main-build` and `g9-main-selected-rerun` exit 0: **478 passed in 16 suites**, including the built Host. Merge-path lint, formatting, types and Knip exit 0. No automatic test was dropped. |
| `pnpm exec vitest run --project node tests/integration/course-index-native-cleanup.test.ts -t 'absent receipt'` | `g9-residual-13-red` first showed a fixture reading lagging operation counts; `g9-residual-13-red-reached` reached the committed first part and then failed on the missing retirement frame. `g9-residual-13-green` passes both mounted outcomes. |
| On `df79b5c0`: the focused authoring owner coverage command above, with `--coverage.include packages/learn/src/host/materials/service/stop-knowledge-base.ts` and `tests/integration/knowledge-base-operations.test.ts` also included; reports at `g9-residual-13-committed.report`. | `g9-residual-13-committed` exits 0: **529 passed in 17 suites, 533/533 branches**, with the one pre-existing built-only witness unselected in this source-only run. Scoped ESLint, formatting, type coverage, Knip and whitespace checks passed after the type and test lint reruns. |

Receipts remain in the correction worktree under `.local/task-runs/dsh-learn-roadmap-47/`. No vendor,
actual Bash DELETE, benchmark, stand or aggregate was run. The coordinator owns the final review
and aggregate; neither ticket status was changed.

### G9 aggregate coverage repair — native refusals and approved receipts

Input `e7f457850e72bae7653733603a343277f1b3b0db`: the coordinator's aggregate passed all
158 test files (3,438 passed, three skipped) and failed the unchanged global branch floor at
12,393/12,402. Offline stand was not reached. The nine exact branch misses are in the
coordinator's `group-9/aggregate-build-fix-uncovered.lcov`. Work below changes no deletion
authority, generation 15 evidence or published history.

| Original branch | Owner and focused proof |
| --- | --- |
| Host `774/16/0` | [Host composition](../../../packages/learn/src/host/index.ts) and [ordinary Bash without storage](../../../tests/host/library/course-agent-wiring.test.ts) exercise the existing dispatch hook with no store binding. The controlled ordinary result passes through once without entering readiness. LCOV hit: 1. |
| Course record `56/0/0`; approved scope `74/2/0` | [Ordinary receipt parser witness](../../../tests/host/library/course-record.test.ts) retains an exact current receipt, rejects one with no deleting proof, and rejects one born at generation 14 even with matching target/checksum. Both preserved refusals have two hits. |
| Discard `268/15/0`, `269/17/0`, `287/21/0` | [Native registry witness](../../../tests/host/library/course-tool-visibility.test.ts) suppresses index data on annotated content, a native policy block, or a retry's error replaced by apparent success. The original content/error/value remains unchanged; none notifies projection. LCOV hits: 1, 2 and 1. |
| Discard `295/23/1`; material snapshot `130/23/0` and `130/24/1` | The [registry](../../../packages/learn/src/host/library/tools/register-course-tools.ts) relies on the native SDK's existing required outer `answer` field after success normalization, while retaining the nested applied-outcome, error, token, lifetime and content checks. The [search correction](10-search-meaning-in-the-published-base.md#g9-aggregate-coverage-repair--original-snapshot-positions) removes the two unused storage kind branches. No coverage exclusion was added. |

Sources: `53c298dd1056e261dd1faa5faa528520773305c1`, `ec3c6789a30cd83afd11c7a472e633c746d2d9f0`.
All evidence is under `.local/task-runs/dsh-learn-roadmap-47/`, prefix `g9-coverage-repair-`.
Commands use `PATH=/home/harness/.local/bin:$PATH`; Vitest uses `VITEST_MAX_WORKERS=2`.

| Command and scope | Actual outcome |
| --- | --- |
| `pnpm exec vitest run --project node --coverage --coverage.include 'packages/learn/src/host/{index,library/{storage/course-record,tools/register-course-tools},materials/storage/material-search-snapshot,storage/deletion-scope-evidence}.ts' --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-47/g9-coverage-repair-focus-rerun.report tests/host/library/{course-agent-wiring,course-record,course-tool-visibility,rpc-errors}.test.ts tests/integration/{course-deletion-recovery,material-search,material-chat-workflow,course-index-native-cleanup,knowledge-base-preview,knowledge-base-start,knowledge-base-native-command,course-agent-host,course-publication-outcomes,host-service}.test.ts tests/integration/reading/native-course-file-http.test.ts` | `focus-rerun`: **464 passed in 15 suites; 283/283 branches, exit 0**. Initial `focus` had 395 functional passes and all nine target misses resolved, but failed coverage (277/283) on six previously gated Host/learner branches outside that narrower suite list. Including their existing witnesses passed. |
| `pnpm run typecheck`; focused `pnpm exec eslint --max-warnings 0 paths` and `pnpm exec prettier --check paths`; `pnpm run build`; `pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts` | All exit 0 (`static`, `build`, `generation` receipts). Host 99.82% and Client 100% type coverage. `paths` are the six changed TypeScript files. The generation gate and history files are unchanged from input. |

No actual DELETE, vendor or model call, stand or aggregate was run in this repair. The coordinator
owns the final delta recheck and unchanged aggregate rerun. Ticket status is unchanged.

### Published dependency maintenance merge

`a545c8f6a6b1bfc99adec645e99b1ab614f12ce5` merges `e5350076f9f79edf0c63f5070008db23f65eb061`
and the exact published pin `8ef4b89a0f9c5913de93cf4c0615e3b862d2cc7d` with no conflicts or
rewrites. The only overlap retained both the published in-memory acknowledgement witness and
the independent generation 15 expectations. Reopen cases still use real temporary SQLite files.
The published manifests, lockfile, CI and client change are byte-for-byte unchanged; no generation,
fingerprint or previously verified G9 source changed.

Receipts live under `.local/task-runs/dsh-learn-roadmap-47/`, prefix `g9-maintenance`:

| Check on `a545c8f6` | Actual outcome |
| --- | --- |
| `pnpm install --offline --frozen-lockfile` | `install-offline`: exit 0, no downloads or lockfile rewrite. |
| `pnpm run build` | `build`: exit 0 with the refreshed locked dependencies. |
| `pnpm exec vitest run --project node tests/integration/course-deletion-decision.test.ts` | `decision`: 24 passed, exit 0. |
| `pnpm exec vitest run --project client tests/client/library/watch-changes.test.tsx` | `watch`: 29 passed, exit 0. |
| `pnpm exec eslint --max-warnings 0 paths` | `lint`: exit 0 over the TypeScript files in `e7f45785..e5350076` plus the two affected published watch/decision files. |

No additional compatibility edits, aggregate or stand. The coordinator owns the unchanged full
gate against this pin; no push or status change.

- 2026-12-30 — Resolved with G9. Both reviews, the locked aggregate and the
  [no-model Host activation](../map.md#group-9-native-activation) passed. This used neither real
  collection deletion nor vendor traffic. Unknown deletion effects still remain pending; the
  separate disposable-stand cleanup refusal was not treated as clean.

### Whole-Task Standards G9 replay and Host ownership — 2026-12-31

| Rule checked again | Owner and mounted native witness |
| --- | --- |
| D6; assigned G9 exact authenticated replay after reopening | [Index cleanup owner](../../../packages/learn/src/host/authoring/tools/course-index-cleanup.ts) accepts only a literal owned-slot DELETE address, qualified endpoint, original Session and verified exact decision/receipt identity. An `attempted` or retained `absent` receipt can deny dispatch only; it cannot rearm deletion or turn an uncertain effect into absence. `retains the native course-index attempted receipt across store reopen` resends the exact original request after the real reopen and proves the registry body is not called. Neighbour commands at an unrelated endpoint, path or slot stay ordinary; the separate G11 receipt route stays in the selection. |
| Existing G9 independently proved absence and cleanup | `retains the native course-index absent receipt across store reopen` still separates exact native absence from later local record cleanup and confirms recovery dispatches no additional vendor command. Once local cleanup completes, this task adds no persisted tombstone or decision data. |
| Standards A, narrow preview owner | [Authoring provenance](../../../packages/learn/src/host/authoring/storage/course-index-provenance.ts) owns the running index scope, preview title and hidden read failure. The [Host entry](../../../packages/learn/src/host/index.ts) only supplies collaborators. The existing active-work deletion and unreadable-provenance witnesses remain. No mount changes; coordinator owns offline activation. |

Private evidence: `.local/task-runs/dsh-learn-roadmap-47/final-review-fixes/`. `g9-red` fails on
the actual original replay, and `g9-green2` verifies its refusal. `correction.md` and `candidate.meta`
identify the final candidate, focused commands, output, exit and owner LCOV. No status change or push.

### Whole-Task targeted recheck: denial no longer requires a qualified listener

| Rule checked again | Owner and mounted native witness |
| --- | --- |
| Exact G9 replay after reopen or lease loss | [Recorded-refusal owner](../../../packages/learn/src/host/authoring/tools/course-index-cleanup.ts) uses the canonical bodyless DELETE slot, original Session and verified receipt. This is a refusal only, not server identity or absence evidence. The mounted exact replay fails on the original code before qualification; after correction it cannot enter Bash before qualification, after ending the qualified turn, or at another listener with the same slot and Session. |
| No effect or general Bash policy | The same witness keeps ordinary commands for another caller, slot or course, and the absence test retains its independently confirmed cleanup. No new durable state, qualification, Host entry or mount change. |

Private focused receipts: `.local/task-runs/dsh-learn-roadmap-47/final-review-fixes/g9-no-lease/`.
`red` records exit 1 before the fix; `affected` records passing mounted witnesses. `candidate.meta`
names the checked tree and exact output and LCOV. The earlier listener-dependent refusal above is
superseded by the coordinator's decision for the same exact managed address.
