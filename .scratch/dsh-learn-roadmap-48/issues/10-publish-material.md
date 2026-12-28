# 10: Publish a course-owned copy and reuse repeats safely

**What to build:** A received source appears as one durable material with its first version and ready result (or explicit gaps). Repeats reuse it without changing title/purpose or inheriting access from another course.

**Blocked by:** [02](02-gap-record-generation.md).

**Status:** resolved

**States/boards:** `candidate`, `recorded`, `excluded` → `candidate`; version `received`/`current`, copy `full`/`partial`/`none`, `write-failed`/`disk-full`. No screen/state ID or board.

**Inputs:** [Spec D3/D6](../spec.md#L55-L61), [add](../../../docs/contracts/creation-materials.md#L663-L713), [material states and ownership](../../../docs/contracts/entities/materials.md#L37-L66), [write order](../../../docs/contracts/entities/persistence.md#L198-L215), [cleanup](../../../docs/contracts/entities/persistence.md#L279-L301), [native acknowledgement scope](../../../docs/ARCHITECTURE.md#L178-L182) and [source records](../../../packages/learn/src/host/materials/storage/source-records.ts#L120-L195). Use the existing stable-file staging and queue, not a fresh filesystem transaction.

**Expected changes:** New `packages/learn/src/host/materials/service/add-material.ts`, new `packages/learn/src/host/materials/model/material-view.ts`, new `packages/learn/src/host/materials/storage/material-publication.ts`, `packages/learn/src/host/storage/record-writer.ts`, new `tests/integration/material-publication.test.ts`. Plan: about 24 KB, 9 code inputs, 290–330 changed lines / 5–6 files.

## Acceptance criteria

- [ ] Validate typed prepared input and add fields before writing. Publish `course_files`/owned bytes, version, result and deciding `materials` in order. A wholly unread received source remains with its reason and no `currentVersion`; disk failure before publication is `disk-full`, not success.
- [ ] Same-course content/address reuse preserves title/purpose, promotes provenance only on actual learner supply, and returns excluded material as a candidate. Keep the draft/active distinction for an agent fact-check source. Cross-course reuse makes a separate copy/result only from an independently authorized, confirmed source, not a cross-course pointer.
- [ ] Observe unsettled deciding writes under the shared native scope (including the prepared gap family for 13). Before confirmation, no new material is visible; after ambiguity, do not republish, reuse occupied slots or clean until authoritative reopen. Resume by listing, not guessing write absence.
- [ ] Existing course files and the original stay unchanged; `MaterialView` contains no text, source path or checksum. No additional event, change number, plan closure or content erasure.

**Verification:** Existing temporary-store and native write-failure fixture patterns (`storage-record-writes`, read-only source fixture). Use prepared synthetic outcomes; only the HTML/file/PDF tickets test their readers. Prove copy immutability and one interrupted first publication on reopen.

## Comments

- 2026-12-28 — Resolved in G3: ticket head `732f80c5`, then corrections `185c84e7` and
  `d1d98c67`. Original reviewers closed unsafe cross-course reuse, partial-copy identity,
  closed source-course bytes, first-add recovery with and without files, and isolation of
  a failed icon acknowledgement. Startup recovery uses the same generation and all-record
  reference fence; no new generation, inventory or tool composition. The shared title
  limit stays with the existing validation owner. Final full and archive gates passed.

| Rule | Code | Test |
| --- | --- | --- |
| D3 and add input: validate typed add fields, source kind and limits; reject unsupported or foreign subtitle targets before records | `validateAdd`, `validateLocation`, `matchesPreparation`, `validateTranscript`; ticket 18 owns video result/linkage effects | `a received closed link keeps the gap and reuses the address without exposing it` (invalid title, missing/non-video target, pre-write cancellation, partial copy); pasted field cases in `ready-fragments.test.ts` |
| D3 and add outcome: agent fact-check is recorded; readable first version is current; wholly unread is received with gaps, no current version and incomplete-copy reason | `addMaterial`, `firstResult`, `firstVersion`, `projectMaterialView` | `a checked copy is staged inside its scope but decided after it, with immutable owned bytes`; `a received closed link keeps the gap and reuses the address without exposing it` |
| D3 and add repeat: checksum or no-content link address, stable title/purpose, excluded returns as candidate; learner provenance only on actual supply and draft/active differ | `repeat`, `publishRepeat`, `repeatMaterialState` | `only independently authorized reuse copies the settled result into another course`; `a received closed link keeps the gap and reuses the address without exposing it` |
| D3 cross-course: only independently acquired current bytes plus a trusted same-opening source grant may copy a confirmed compatible ready result; no source-course file/result pointer | `chooseReuse`, `reusable`, `portableReadyContent`, `stageFirst` | `only independently authorized reuse copies the settled result into another course` (no grant uses the new extraction; a grant copies the previous result to different owned slots) |
| D6, native scope, add order and write-order table: acquired-file scope may stage but not publish; one queue confirms files → version → result → material; no course number, plan closure or event | `addMaterial`, `bindMaterialPublication`, `commitFirst` | `a checked copy is staged inside its scope but decided after it, with immutable owned bytes` (ordered native puts, original and owned bytes) |
| D6, native scope and cleanup: known disk failure is not success; unknown never permits a duplicate put, slot reuse, publication or cleanup in the same opening; authoritative reopen settles presence or absence | `requireSettledMaterialPublication`, `isRecordPutSettled`, `isCourseHistorySettled`, `capture`, `readMaterialFileUse`; known pre-decision leftovers remain with the existing fenced startup owner | `material interruption reopens to the durable answer` (disk-full, ack loss after commit, and unknown without a commit); `maps raw table errors without retrying an unknown write` |
| D6 prepared gap family: opaque gap slots are reserved by their explicit course owner; no provisional deciding read or duplicate write before reopen | `putObserved`, `requireSettledMaterialPublication`; ticket 13 checks the scope before aggregating decisions | `a provisional opaque gap decision is not authoritative or writable again` |
| Material ownership and strict source records: project metadata without excerpts, private locations, checksums or file IDs; never confirm unauthorized closed link bytes | `projectMaterialView`, `admittedBytes`, existing strict source contracts and managed file placement | `a checked copy is staged inside its scope but decided after it, with immutable owned bytes`; `a received closed link keeps the gap and reuses the address without exposing it`; existing `source-records` native regressions |

Coverage correction for the first full check (`8639fcc`): the native cases additionally prove invalid fields never enter the write scope; malformed, mismatched and changing replay are not published; missing, deleting or unreadable course authority and cancellations do not admit writes; an owned video accepts only supported subtitle kinds; acting plan, confirmed gaps and erased bytes project without replacing authority; and missing, augmented, corrupt or withdrawn cross-course results do not leak into a new result. Pending exact material/version/file slots block content and deletion proof while independently settled slots keep their existing behavior. The repeated stage and occupied-slot cases exercise guards at the scoped preparation and native row seams, not the UUID or SQLite libraries.

### G3 review corrections

| Rule | Code | Test |
| --- | --- | --- |
| D6 and persistence §§243–263, 279–301: capture first-add residue only at the existing startup fence; require the absent deciding slot, strict same-course rows and verified stage pairs, then recheck every file/material reference before cleanup. Stop on unconfirmed metadata changes. | `captureUnpublishedMaterials`, `bindCourseLeftovers`, `courseFileCleanupBlock`; ordinary course deletion proof and generation inventory are unchanged. | `material interruption reopens to the durable answer`: known disk failure and unknown without commit reclaim the rows/files on reopen; committed, referenced, damaged, unsupported and unfenced cases keep them. |
| D3: full source identity is not copy extent. Hash the acquired complete stream independently of a partial prefix; legacy partial digests without the independent full extent are not a match. | `sourceProof`, `matchesReceived`, `repeat` | `partial copy reuse compares complete received identity, never an equal-looking prefix` |
| D1/D2 and MAT-18: the closed shell of a source-course cannot become owned bytes; missing lessons alone are not a closed page. | `isClosedPageGap`, `admittedBytes`; checked acquisition and URL behavior are unchanged. | `a received source-course keeps closed shells out of storage but not ordinary lesson omissions`; existing G2 closed HTML reader cases. |
| D3: reuse from another course needs the trusted opening's authorization for this attempt's exact scope and a proved compatible result. | `chooseReuse`, `compatibleResult`, `reusable`; the prepared input carries no grant. | `only independently authorized reuse copies the settled result into another course`, including replay of an old grant for the same target after reopen; `a same-profile grant cannot reuse a missing, augmented, corrupt or withdrawn result`. |
| Native write scope: track exact file slots even for ordinary writes, and associate only material effects with whole-course material publication. | `createRecordWriter`, `createCourseFileRepository`, material `capture` | `a lost icon acknowledgement keeps its own slot and deletion fenced, not draft preferences`; `pending material, version and file puts cannot furnish content or deletion proof`. |
| Add input §677: one title validator and cap, with unchanged field precedence. | `materialTitleIssue`, `validateLocation`, `safeTitle` | `invalid add fields cannot enter preparation or the course write scope`; closed-link blank title and pasted-field regressions. |

Follow-up for D6: `captureUnpublishedMaterials` discovers strict fileless first-add rows without a directory candidate. `courseMaterialCleanupBlock` uses the same generation, classified scope and all-table reference scanner, but targets the exact material ID instead of a file. `startup reclaims an interrupted fileless add but keeps the ones named by a plan` proves recovery and both early and late plan references; the `startup does not retire an unproved material version` cases prove acknowledgement loss, an unretired slot and a new link between row retirements.
