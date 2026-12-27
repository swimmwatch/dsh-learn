# Task 71 — Milestone 1 refactoring specification

## Problem statement

The learner can open and read a sample course in the panel and manage it in the chosen chat, but the code that keeps those paths consistent has accumulated separately owned copies of validation, recovery and diagnostic rules. A maintainer can change one path without noticing another. The milestone survey also found risks in project tooling, misleading documentation and gaps in first-party verification. These should be corrected without changing the course contract or taking over the owner's acceptance.

## Solution

Keep the existing product and its observable interfaces while giving each shared rule a clear owner. Correct all 35 confirmed findings from the [Survey](checklist.md#findings) with the smallest preserving change. Only proved defects justify observable corrections; the known operational corrections are refusing an unproved stand stop, reporting safe and accurate failure causes where the current message is misleading, and blocking an empty local commit check. No new learner feature or screen is planned.

The source and Survey checklist are both pinned to `29105af4e7c268448ce39c1e206c4249fdfd4e6d`; checklist blob `b17976925f90dd4f0385834415537a9920c49172`. The independently checked record used for Choose is `d3b82fb02350235fce3ddae62352f94056f59696`, blob `af99371a1d795cc9a549745432dc4ec16e801521`. The owner's 2026-12-27 16:13 Moscow-time decision governs disposition only: all confirmed findings get corrections regardless of severity or file overlap. The original IDs, grounds and Survey pins stay unchanged. See [Choose](checklist.md#choose-disposition) and [the route](../../docs/agents/refactoring.md#what-a-finding-is).

## User stories

1. As a learner, I want my course lists, search, paging and return position to work as before, so that browsing does not lose my place. (S1)
2. As a learner, I want to open the course program and prepared lessons in any order, so that earlier completion is not required to read ahead. (S2)
3. As a learner, I want readable lesson text, code, images, pinned sources and next-step navigation to remain available, so that reading and source attribution stay intact. (S3)
4. As a learner, I want to find, describe and rename the addressed course in my chosen chat without the panel changing that chat, so that my control and reading context remain independent. (S4)
5. As a learner, I want refusal to leave a course intact and confirmed deletion to affect only the approved course, so that recovery cannot repeat or broaden my decision. (S5)
6. As a learner, I want a library or tool response to retain its current meaning when a record is damaged, newer, missing or temporarily unavailable, so that a fault is not mistaken for an empty course or successful write. (S6)
7. As a learner, I want published course content and prior versions to survive interrupted operations and reopen, so that reads continue to reflect the deciding record. (S7)
8. As a developer, I want an independent persisted-generation expectation and tests of our reopened storage outcomes, so that our compatibility mistakes fail without testing the database vendor. (S8)
9. As a maintainer, I want shared identities, local collaborator names and precise diagnostics, so that I can change one rule in one place without mixing different interfaces. (S9)
10. As a stand operator, I want a stop to act only on a proved owned disposable process and stand failures to report safe, accurate reasons, so that I can act without risking another process or disclosing private information. (S10)
11. As a maintainer, I want the local CI-off evidence and the current README to say what was actually checked, so that missing commits or unobserved panel states are not presented as passes. (S11)
12. As a maintainer, I want a reproducible before/after comparison at known source and tool revisions, so that I can judge the refactoring without creating numerical gates. (S12)
13. As a research maintainer, I want authored demonstration and probe code to be easier to maintain without changing dated outputs or historical observations, so that the original evidence is still usable. (S13)
14. As a maintainer of execution profiles, I want the existing typed installation outcomes, cancellation and ownership rules to stay visible at their interfaces, so that safer implementation does not misreport a technical failure or an available profile. (S14)

## Implementation decisions and observable tests

The labels below identify decisions and responsibility areas, not tickets or parallel assignments. Each uses an existing interface where possible: composed Host/Client, feature workflow or repository, or an owned tool/command input and result. Reuse existing Repository, Service Layer, dependency injection and adapters. Prefer direct shared functions, values and types; introduce no framework, dependency, option or second native interface. If an existing seam cannot prove a selected correction, identify the exact gap for Dot rather than add a speculative seam.

### D0 — Baseline before any measured code changes (S12)

- **Today and after:** Task 71 names the new `measure` command in the root [manifest](../../package.json). The first implementation ticket must introduce `pnpm run measure` and its one Node script without a dependency. Output covers source and test file/line counts, median and largest file, folders over 20 files, files with one same-folder importer, one-user exports, `Parameters<` and `ReturnType<` occurrences, functions with over four parameters, empty `catch` blocks and repeated helper names. The count method remains consistent for before and after; the tool is not in `check` and enforces no threshold.
- **Preserve and prove:** the command has no effect on existing workflows, files it measures or their meaning. Verify the report at its input/output seam against a small owned fixture with independently expected categories and counts. Immediately after the tool exists, record the baseline against exact source `29105af4e7c268448ce39c1e206c4249fdfd4e6d` using the tool revision, before changing any measured code. Record both full commit IDs. The second pass repeats the measurement with comparable scope and explains regressions rather than requiring every number to fall.

### D1 — Course publication and pending deletion (S4–S7, S9)

- **Today:** `packages/learn/src/host/authoring/storage/course-inventory.ts` and `course-rename-records.ts` assemble the same contract; `authoring/service/update-course.ts` passes separate update facts and collaborators. `packages/learn/src/host/index.ts` makes distinct pending decisions for publication recovery, damaged authored readback and last-place writes. `packages/learn/src/host/storage/startup-recovery.ts`, `packages/learn/src/host/reading/index.ts` and `reading/storage/bind-course-leftovers.ts` expose ordinal roles or positional dependencies.
- **After:** give classified reading and guarded writing one owning course-change contract. Group the facts of `publishUpdate` locally, without adding a public interface. Move the three distinct decisions to the existing owning Authoring/Reading service or storage bindings; Host composes, never chooses a pending-delete policy. Name startup collaborators and Reading binding roles at the owners rather than letting an index or parameter position encode a phase. Do not equate the authored-readback refusal with the last-place cancellation or the recovery skip.
- **Preserve:** exact owner/key/version/envelope/parser, case and classified outcomes; typed request/result/text, proof of ordinary deciding record vs independently proved damaged confirmation, existing blocking and queue admission, storage lock and generation fence, and cancellation timing. Recovery finishes eligible confirmed generation-7 deletes under the same lock before generation 8 promotion, without replaying the question or archive. Unknown acknowledgement, unsafe proof, leftover deciding records or unexpected newer rows cannot authorize cleanup or promotion. Confirmation precedes visibility/event effects and scope release remains before notification; the original acknowledged invocation alone retains archive/reply handling. [ADR 0001](../../docs/adr/0001-course-storage-and-recovery.md#решение-об-удалении-курса) governs these obligations.
- **Observable checks:** `tests/host/authoring/course-change-record.test.ts:36–114` and `tests/integration/course-metadata-publication.test.ts:120–149,217–325` cover accepted and refused records, durable ordered rename/publish and reopen/history. `tests/host/library/course-agent-wiring.test.ts:622–654,808–831,1004–1058`, `tests/integration/course-deletion-recovery.test.ts:549–690,776–850` and `tests/integration/startup-recovery.test.ts:8–49` exercise pending readback/last place, list visibility, recovery exclusions, exact proof and startup order. Preserve existing independent expectations and verify equal public outcomes for queued success, refusal and abort through those interfaces.

### D2 — Published-plan reads and addressed snapshot roles (S1–S3, S6, S9)

- **Today and after:** `packages/learn/src/host/library/storage/course-list.ts` and `current-course-program.ts` copy plan membership, applicable version and uniqueness checks; the addressed snapshot binding has two independently meaningful deletion readers. Share the invariant checks and reuse the existing threshold arithmetic; keep separate traversal and diagnostic precedence. Name the snapshot collaborators that choose both the list's pending set and the addressed course's pending state.
- **Preserve and prove:** visible panel and Agent selections remain distinct. Panel reads first-fail at their established validation order; Agent reads may prioritize a newer record over earlier damage. Keep valid order, one snapshot, drafts/unprepared handling, pending course visibility and no partial program on invalid proof. `tests/integration/library/course-list-snapshot.test.ts:471–533,614–642`, `tests/integration/agent-course-snapshot.test.ts:184–305` and `tests/host/library/list-agent-courses.test.ts:73–123` give independent membership, precedence, visibility and result assertions, including conflicting damage/newer facts in the same fixture.

### D3 — Shared admission, wire identity and read reasons (S3, S4, S6, S9)

- **Today:** canonical UUID logic is in `packages/learn/src/shared/record-id.ts` but partly repeated in `host/library/tools/course-requests.ts`. The Learn invalid-input identity appears in `host/rpc.ts`, `host/types.ts`, `host/input-limits.ts`, `host/library/tools/course-requests.ts`, `host/library/tools/register-course-tools.ts`, `host/reading/http/course-file.ts` and `client/watch-changes.ts`. Storage already owns record-reason mapping (`host/storage/record-read-errors.ts`), duplicated by RPC and `host/reading/storage/agent-course-snapshot.ts`. `host/library/events/index.ts` separately spells the initial sequence that `shared/change-cursor.ts` names.
- **After:** reuse the canonical lowercase UUID scalar while letting the tool adapter map issues, not inherit different issue shapes from a validator. One existing shared owner names the Learn invalid-input wire identity; producers, type declarations and consumers derive from it without creating a second native interface. Add an owned recurrence guard (checklist item 41) in existing lint/tooling coverage: production copies of this specific identity outside the owner are refused, independent test literals remain permitted. Reuse the typed reason mapping at the narrowest owner that respects layer direction, and use the named cursor limit to initialize the cursor rather than conflating first cursor and first event.
- **Preserve:** independent exact field paths, `format` versus `required`, limit, DTO type, advertised tool shape/schema and forwarding to its existing interface; native Gateway shape error remains distinct, as do the existing transport-specific messages and status. Preserve damaged/newer reason values, typed details, recovery priority, initial cursor zero, first event increment and resume by epoch/cursor.
- **Observable checks:** `tests/host/library/course-tool-requests.test.ts:22–28,147–162,211–275` for malformed/uppercase/absent IDs, no dispatch, valid forwarding and the schema; `tests/host/library/rpc-errors.test.ts:70–102,270–279,360–403,523–539`, `tests/tooling/input-limits.test.ts:25–68`, `tests/host/reading/course-file-http.test.ts:1160–1171` and `tests/client/library/watch-changes.test.tsx:222–233` for literal code/paths, shape split, mapping and recoverable cursor error. `tests/host/library/library-changes.test.ts:17–39,105–110,175–184` and `tests/integration/agent-course-snapshot.test.ts:170–231` preserve wire cursor and reason behaviour. Exercise the guard with a deliberately independent production-copy fixture, not runtime vendor behavior.

### D4 — Storage contract tests and safe internal causes (S6–S9)

- **Today and after:** `tests/integration/storage-medium-errors.test.ts`, `storage-record-writes.test.ts` and `storage-last-place.test.ts` currently mix own adapter outcomes with native fault manipulation. Keep one ordinary native integration per affected adapter at its owned seam; replace only variants that simulate vendor faults with existing owned typed substitutes at the same admission, write, reopen or translation seam. Do not remove our crash, generation, durable-order or reopen assertions just because they use a temporary store. Keep `tests/integration/storage-generation.test.ts` independent of the production value in `packages/learn/src/host/storage/generation-history.ts`: the pinned persisted generation is `8`; retain existing historical digest checks for all prior published entries. Name the classified snapshot input in `host/storage/record-reader.ts`, `generation-fence.ts` and `record-writer.ts`, including the preservation input where its position obscures the contract.
- **Safe cause:** `packages/learn/src/host/storage/store-write-errors.ts` and `store-error.ts` retain private, sanitized causal classification at the owned adapter; preserve the distinction between a read failure, known write refusal and unknown acknowledgement. No raw native exception, path, input, learner content or credential is carried through a public response or log. Preserve the existing public error text and codes. Use only a vetted known cause or a safe generic one; do not make a log or retry decision from free-form text.
- **Observable checks:** `tests/integration/storage-medium-errors.test.ts:22–59,94–140`, `storage-record-writes.test.ts:34–107,109–169`, `storage-last-place.test.ts:83–132,155–188,482–565` and `tests/integration/storage-generation.test.ts:17–40,99–116` prove exact structured outcomes and retained rows, original/deciding writes, no retry after unknown and reopen. `tests/tooling/storage-generation.test.ts` remains the independent history/digest guard. Add only missing owned input/outcome assertions (including a synthetic raw diagnostic that must not surface); do not change production generation or record/digest values.

### D5 — Managed files, format limits and capability diagnosis (S3, S6, S7, S9)

- **Today and after:** name format/protocol bounds at their actual owners in `packages/learn/src/host/authoring/tools/course-icon-format.ts` and `host/reading/http/course-file-policy.ts`; do not share constants with another format merely because the numbers match. Remove the duplicate close adaptation in `host/storage/read-course-file.ts` and `stage-course-file.ts` by using one direct native binding at an existing managed-file owner. Do not create a wrapper family or unify their distinct close, failure and staging order. In `host/storage/owned-course-path.ts`, `stage-course-file.ts` and Reading's `stored-text.ts` path, recognize a safe hard-link capability refusal when it can be distinguished from the operation/cause, and document the prerequisite. Keep a generic failure when the cause is ambiguous. Preserve the public failure contract; identify the prerequisite in our safe diagnostic or documentation rather than exposing paths.
- **Preserve and prove:** no fallback that overwrites the final file or bypasses ownership, exact pair/proof, no-follow or deciding record. Failing staging cannot confirm publication. Preserve content bytes, supported PNG/JPEG/WebP recognition, MPEG/ID3 range admission, download/media policy and separate descriptor lifetimes. `tests/host/authoring/read-course-icon.test.ts:228–275,278–499`, `tests/host/reading/course-file-http.test.ts:282–295`, `tests/integration/host-service.test.ts:1209–1248,1420–1462` and `tests/integration/course-file-stream.test.ts:35–91` supply format/bytes, no-overwrite, owned retirement and stream evidence. Use the existing staging/workflow seam with an owned substitute for a link-capability refusal; check exact safe reason, absence of confirmed publication, intact foreign/previous files and preserved cleanup order. Do not set up a foreign volume or run a native platform probe.

### D6 — Honest panel evidence and current documentation (S1–S3, S11)

- **Today and after:** `README.md:66,72,164` contains three stale claims; update the current reading interface, the fact and limits of the recorded library product check, and the locked course-domain opening. RD-2 and SH-2 are the same observations as those parts of TO-4, not separate rewrites. LC-2 is an owned verification gap, not a proven broken screen or a vendor contrast defect. Use `tests/client/library/`, `tests/client/program-refresh.test.tsx`, `tests/client/step-window.test.tsx` and the existing mounted Client and `tests/e2e/stand.spec.ts` scenarios to cover owned disabled pager/Retry, loading and error/recovery behavior. Keep the product record explicit about which states were observed installed versus only exercised in the controlled seam; record later installed evidence for states reachable through the existing first-party disposable scenario.
- **Preserve and prove:** keep labels, state owner, focus/disable transitions, no fetch or side effect from disabled actions, retained ready content during refresh as already specified, and the current policy on native unresolved contrast. Cite the exact historical installed limits in the Task [05](../dsh-learn-roadmap-05/map.md#product-check-outcome), [06](../dsh-learn-roadmap-06/map.md#product-check-outcome), [07](../dsh-learn-roadmap-07/map.md#product-check-outcome) and [08](../dsh-learn-roadmap-08/map.md#installed-continuation-outcome) reports. Check new documentation against these receipts and the implemented interfaces, not against a renderer or third-party axe expectation. If a truly necessary installed state needs a new seam, raise it with Dot; never claim installed evidence from a mounted substitute or turn missing vendor certification into a feature fix.

### D7 — Runner adapter and concise profile calls (S9, S14)

- **Today and after:** `packages/learn/src/host/practice/service/runner/install-profile.ts` classifies raw CLI prose; `profile-controls.ts`, its caller `profile-state.ts` and `runner-client.ts` expose six-position commands. Put transport translation at the existing Docker adapter seam: the installation workflow receives safe typed facts rather than deciding from raw prose. Use structured evidence where the current supported adapter can supply it. Name the facts that travel together in the two calls; keep distinct lifecycle and wait policies, without a new runner framework.
- **Preserve and prove:** retain existing typed reason, generic fallback, cancellation/close, status and field meanings without retaining or exposing raw child output. `tests/integration/practice/runner-install-profile.test.ts:41–69`, existing `tests/integration/practice/runner-changes.test.ts` and `runner-change-replies.test.ts` use owned synthetic events/ports; independently assert known, unknown, contradictory, truncated and cancelled input and exact command arguments. Keep the existing execution availability fence and accepted profile readiness rules. **Decided by Dot:** prefer available structured facts for the supported CLI. If only CLI prose exists for a currently supported exact reason, the existing Docker adapter alone may narrowly translate that known diagnostic. Document this compatibility exception; use the existing safe generic result for unknown, contradictory or truncated input. No raw public/log text, new classifier mechanism, change of specific reason or new approval is needed for this preserving choice.

### D8 — Disposable stand ownership and safe operator errors (S9–S11)

- **Today and after:** `scripts/stand.ts:125–149,483–503` can trust a recorded PID outside Linux, prints unsafe path/raw install diagnostics at the cited TO-5 sites, and uses the long positional call from `scripts/stand/sample-course-command.ts:115–133`. Require positive ownership tied to the selected disposable run and current process identity before stop, not PID liveness or a stale record alone. Fail closed if current ownership cannot be proved; keep state and report refusal rather than successful cleanup. Keep already-proved Linux and existing lasting-stand behavior, but never operate on the lasting stand for the correction. Name the existing ownership-check inputs. At the stand command boundary, format only sanitized own diagnostic facts; never expose a credential, launch address, external path, raw arguments or untrusted child output. In `scripts/stand/model.ts:68–76` report an existing destination only when the typed cause proves that collision; other write failures get a safe different explanation. Keep exclusive creation and no mixing of records.
- **Observable checks:** first a failing independent synthetic own-code test at the process-selection/stop seam with inert candidates and injected effects; matching proof selects only the owned target, stale/mismatched/reused/unknown identity produces no termination and no destructive cleanup. `tests/stand/serve.test.ts`, `sample-course-command.test.ts:45–55` and `model.test.ts:74–90` supply existing stand/operator seams; use synthetic write errors and dummy diagnostic/path markers to verify collision, access/failure and redaction, plus exact run identity and refusal. Never test by signalling an unrelated process or using the owner's DSH. Keep this defect fix distinct from the unrelated behaviour-preserving argument grouping.

### D9 — Project tooling owns project tests (S8, S11)

- **Today and after:** `docs/agents/task-runs.md:69–80` lets an empty non-merge range skip the commit loop, unlike `.github/workflows/check.yml:92–102`. Require a successfully discovered, nonempty non-merge range before linting every full message against the existing base/head relationship. CI stays off; do not change the CI workflow or create a parallel system. In `tests/tooling/rpc-generator.test.ts:171–200`, replace the direct dependency error-shape exercise with an assertion at our existing build wrapper/owned arguments if that assertion adds coverage; otherwise remove the vendor-only duplicate after proving the existing owned invalid-input case covers our policy.
- **Observable checks:** use a lightweight owned command fixture or reason through empty, nonempty and failed discovery with independent expected exit behavior. Empty/discovery failure must never produce a green commit check; nonempty must lint each complete non-merge message and propagate failure. For RPC build, use the existing synthesized workspace and assert the owned validation/invocation or actionable diagnostic, not whether a dependency rejects an invalid call in isolation. Keep ordinary real integration and owned assertions already in that suite.

### D10 — Authored archival sources without rewritten evidence (S13)

- **Today and after:** `.scratch/exercise-mvp/src/client/index.html`, `src/client/main.js` and `src/server/runner.js` independently spell language IDs and solution filenames. Give those facts one direct authored owner used by the selector/editor and runner; retain option order, defaults, labels, starter contents, extensions, image pins and existing accepted input. `.scratch/experiments/mineru/deskew.py` and `deskew_known.py` duplicate preprocessing and coarse scoring; reuse the existing numerical owner while keeping the diagnostic range distinct from the `tilt` default, the scoring/refinement, threshold, rounding, edge marker and printed outputs. Remove only the unused import specification in `.scratch/experiments/exercism/sql_types.py` and the uncalled helper in `.scratch/experiments/mineru/checks.py`; leave the actual loaded SQL helpers, case data and reported metrics unchanged.
- **Observable checks:** use the prototype's own request/configuration seam (see `.scratch/exercise-mvp/tests/runner.test.js`) with independent keys, order, filenames, valid/refused requests and unchanged starter/result contracts. For the probe, compare the pre-change and resulting authored computation at the numerical seam with small deterministic owned inputs or synthetic scores, covering an interior peak, an edge/flat case and explicit versus default ranges. Check that the retained SQL setup/cases, metrics and formatted outputs are unaffected by deleting the unused declarations. Do not rerun vendor experiments, fetch fixtures or rewrite dated results, generated captures, lockfiles or vendor originals. The pinned pre-refactor source and its recorded observations remain the reference.

## Finding disposition

Every original ID below has a planned correction and a decision above defining the current files, resulting shape, preserved interface and observable evidence. Shared entries are deliberately not separate tickets. The original evidence and severity remain in the [Survey](checklist.md#findings). A plan is not a resolved finding.

| Original ID | Decision | Planned correction and proof |
| --- | --- | --- |
| AU-1 | D1 | Single change-record contract; classified read and confirmed reopen preserve the exact record. |
| AU-2 | D1 | Name grouped update facts locally; keep exact update/rename outcomes and acknowledgement order. |
| AU-3 | D5 | Name the icon format bounds at the parser; preserve valid/refused owned fixtures. |
| AU-4 | D5 | Diagnose the verified hard-link capability refusal safely; staging publishes nothing on that failure. |
| CX-1 | D3 | Reuse the UUID scalar; preserve request paths/reasons/schema, forwarding and refusal before dispatch. |
| CX-R1 | D3 | Reuse one record-reason mapping; keep exact separate envelope and precedence assertions. |
| EP-1 | D10 | Drop the unused import spec only; keep the loaded SQL body, case inputs and output contract. |
| EP-2 | D10 | One authored demo language/file table; keep independent selector/default/request and filename expectations. |
| LC-1 | D2 | Share published invariants, not diagnostic policy; conflicting damage/newer snapshots prove both orders. |
| LC-2 | D6 | Close first-party disabled/loading/error coverage at the owned mounted seam and correct the installed-evidence claims; gather only reachable approved installed evidence later. |
| LC-3 | D2 | Name the two pending snapshot readers; test list versus addressed outcomes. |
| PR-1 | D7 | Stop workflow classification by raw prose; verify typed adapter outcomes, the narrow documented adapter exception and conservative fallback without changing the existing specific reasons. |
| PR-2 | D7 | Name profile control/client call facts; preserve exact selected target, wait and cancellation behavior. |
| RD-1 | D1 | Name Reading collaborators and recovery role; keep native readback and ordered recovery evidence. |
| RD-2 | D6 | Correct README's lesson-navigation statement as part of TO-4; compare to the implemented read interface. |
| RD-3 | D5 | Name MPEG/ID3 bounds next to their policies; keep independent admission fixtures. |
| RP-1 | D10 | Remove the unused helper; keep emitted research metrics and dated evidence. |
| RP-2 | D10 | Share preprocessing/coarse scan while preserving angle/confidence range distinctions and frozen observations. |
| SH-1 | D4 | Name the classified snapshot at its owner; keep fenced write refusal and resume assertions. |
| SH-2 | D6 | Correct README's locked-domain statement as part of TO-4; verify against existing store opening. |
| SH-3 | D4 | Substitute unnecessary vendor fault cases; keep ordinary real adapters and exact owned failure/reopen/unknown assertions. |
| SH-4 | D4 | Assert the pinned persisted generation independently; keep production generation and historical digests unchanged. |
| SH-5 | D1 | Put pending decisions with their owners; preserve distinct proof, locks, admission, recovery and notification. |
| SH-6 | D5 | Deduplicate the direct close binding, not cleanup policy; retain independent staging/descriptor checks. |
| SH-7 | D1 | Name startup roles at their owner; verify the pre-ready order and cancellation/cleanup handoff. |
| SH-8 | D3 | Own the Learn invalid-input identity once; add recurrence guard and leave independent wire literals in tests. |
| SH-9 | D3 | Initialize the cursor from its existing named floor; preserve initial zero, first event and resume. |
| SH-10 | D4 | Retain only sanitized internal causal facts; public typed outcomes, no-leak behavior and unknown state remain intact. |
| TO-1 | D8 | First failing synthetic own-process test; stop only proved owned disposable identity, never an unrelated process. |
| TO-2 | D8 | Separate a typed existing-file refusal from other write failures; test synthetic exclusive-write outcomes without real credentials. |
| TO-3 | D9 | Replace the direct vendor failure assertion at the first-party wrapper seam or remove the proved redundant vendor-only assertion. |
| TO-4 | D6 | Correct all three cited README claims in one pass; trace the overlap with RD-2 and SH-2. |
| TO-5 | D8 | Sanitize stand diagnostics with synthetic markers; preserve helpful actionable reason without disclosing raw input or paths. |
| TO-6 | D9 | Make the CI-off runbook fail on empty/failed range and check each non-merge message; compare to current CI rule without enabling it. |
| TO-7 | D8 | Name stand sample-ownership inputs; preserve the exact owned run and fail-closed lookup. |

## PRD and screen trace

[PRD §11](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) describes product scenarios, not claims about which ones are implemented. The table maps all 30, marking the limited part that this Task preserves or explicitly leaves to its existing roadmap owner. [Milestone 1](../dsh-learn-roadmap/map.md#order-of-work) and the [Task 64 script](../dsh-learn-roadmap/issues/64-accept-reading.md#business-logic) define what is checked later on the refactoring disposable stand, not new implementation scope.

| §11 | User stories and decisions | Preserved or excluded behavior |
| --- | --- | --- |
| 1 | No Task 71 story or decision | Combining source materials into an adapted personal plan is not added. |
| 2 | S4; D1, D3 (boundary only) | Existing chosen-chat tool path is preserved; no diagnosis, scoring, initial setup or plan approval flow is added. |
| 3 | S7; D1 (boundary only) | Keep separate confirmed write and publication semantics; no new preparation command or automatic start. |
| 4 | S2–S3; D2, D6 | Preserve prepared lessons in any order and the actual unprepared result in Program and outline. |
| 5 | No Task 71 story or decision | No mark-studied or progress mutation UI. |
| 6 | No Task 71 story or decision | No solution review or scoring change. |
| 7 | S14; D7 (boundary only) | Preserve current internal execution outcomes; grade modes and ordinary-chat scoring are not added. |
| 8 | S6, S14; D4, D7 (boundary only) | Preserve typed technical failures and history; no attempt-limit or attempt-spending feature. |
| 9 | S5–S7; D1, D2 (boundary only) | Preserve current confirmation and read validation; no threshold/ranking editor or new confirmation rule. |
| 10 | S1, S4–S7; D1, D4, D6 | Preserve current profile-wide library/chat independence and durable records. No new UI restoration of answer drafts or place. |
| 11 | S3, S6; D3, D5, D6 (boundary only) | Preserve existing source/detail failures and authorized file outcomes; no choice workflow for unread material. |
| 12 | S3, S7; D1, D2, D4, D5 | Preserve published pointers, pinned source and earlier contents through recovery. No new adaptation or attempt-history change. |
| 13 | S1–S5; D1–D3, D5, D6 | Preserve existing Better Sidebar library, navigation and reading with separate chosen-chat management. No new chat, panel forms, installation or practice feature. |
| 14 | No Task 71 story or decision | No new module progress arithmetic or scoring change. |
| 15 | S2, S6; D2 (boundary only) | Keep existing typed diagnostic wait/unavailable read facts; recipient onboarding itself is not added. |
| 16 | No Task 71 story or decision | No export gate or preparation commands. |
| 17 | S1, S6; D2, D6 | Keep current read-only scores/threshold and preparation or progress presentation separate; no change to how the learner accrues them. |
| 18 | No Task 71 story or decision | No repeat-attempt scoring behavior in this Task. |
| 19 | No Task 71 story or decision | No package defaults, instance cloning or course transmission changes. |
| 20 | S3–S4; D3, D5 (boundary only) | Preserve scope and source attribution for current reads; no insertion in a chat draft or send operation. |
| 21 | S3, S7; D1, D2, D4 (boundary only) | Preserve current edition/readback and published durable records; no new grading reconsideration or versioning rules. |
| 22 | S3–S4, S9; D3, D5, D8 (boundary only) | Keep existing native authorized scope and no external private-data exposure; no new search, transfer or source ingestion. |
| 23 | S14; D7 (boundary only) | Preserve internal installation/qualification outcomes and independence of Learn; no onboarding install or language-runtime validation here. |
| 24 | S14; D7 (boundary only) | Preserve typed profile availability; no new language UI, installation workflow or external engine test. |
| 25 | S7, S14; D7 (boundary only) | Keep current lifecycle/identity fences; no new confirmed language removal or changes to old attempts. |
| 26 | S6, S14; D4, D7 (boundary only) | Keep technical unavailability, unknown and interrupted outcomes distinct; no attempt accounting or auto-installation. |
| 27 | No Task 71 story or decision | No consent-based content generation or environment install policy change. |
| 28 | S14; D7 (boundary only) | Preserve fixed qualification and current release limits; no new executable exercises or live language validation. |
| 29 | S7, S14; D1, D4, D7 (boundary only) | Preserve existing records and exact confirmation; no new import, toggles, generation or silent installation. |
| 30 | S10–S11, S14; D7–D9 (boundary only) | Prove owned stop, profile adapter and runbook behavior through substitutes; no native Windows/macOS or vendor tests, no CI re-enable and no setup/release claim. |

**Screen ownership:** the [Task file](../dsh-learn-roadmap/issues/71-refactor-milestone-1.md#scope) declares no designs. The following existing [screen groups](../dsh-learn-roadmap/screens.md#screen-groups) are preservation evidence only, not assignments. There are no new boards, tokens, components or screens.

| Existing group and state names | Stories and decisions |
| --- | --- |
| `LIB-LIST` — Courses / `S1 — Моё обучение`, All, In progress, Completed and sidebar library | S1, S5–S6; D1–D3, D6 |
| `LIB-LOAD` — `Loading / library`, `all`, `inProgress`, `completed`; `LIB-ERROR` — list load error and `requested page2` | S1, S6, S11; D2–D3, D6 |
| `LIB-ABOUT` — About, `Loading / about`, `Error / about / description` | S1, S3, S6; D2–D3, D6 |
| `NAV-PROGRAM` — `02 syllabus`, `Program 2.1`, `Program 2.2`, `S2 — Программа курса`; `NAV-LOAD` — `Loading / syllabus` | S2, S6; D2–D3, D6 |
| `NAV-ERROR` — syllabus load and program navigation failures; `NAV-RESTORE` — `Recovery / program21` or `program22` after retry, not restored place | S2, S6, S11; D2–D3, D6 |
| `TEXT-STEP` — `03 text`, `S3 — Текстовый шаг`, `Программа скрыта`, text loading and `load` / `navigation-only` errors | S2–S3, S6; D2–D3, D5–D6 |

All other screen groups stay with their existing owners. Chat finding/rename/delete, startup recovery, adapter diagnostics and operator tooling have no new screen state for this Task.

## Testing decisions and completion evidence

- Tests observe owned interfaces, not implementation details or vendor products. Reuse the existing controlled repository, process, request and mounted-view fixtures, with one ordinary real integration per native adapter and a substitute for its edge variants. Assert exact independent messages, codes, field paths, stored rows, order and absence of unintended effects. Preserve already accepted expectations; change one only in a distinct `fix` proved by a failing test of a real owned defect. Keep moves and such fixes in separate commits.
- After measurement, keep overlapping files under one active editor or sequence their changes. D1–D5 share composition/storage and error paths; D3 and D6 share Client tests; D8 and D9 share tooling and commands. Merge common causes and overlap by ownership, not by manufacturing 35 tickets. Keep direct documentation/probe corrections separate from any change that needs an approval.
- Later, run the established checks on the Task branch, with CI off, and the package checks for the refactored artefact before a pull request. Confirm every already-merged meaningful product scenario and the whole Task 64 journey on the **Task 71 disposable stand, port 43180**, not on the acceptance or owner stand: list/search/paging; About/back; arbitrary prepared lesson navigation; text/code/image/source/Next; find by name in chat; confirmed rename; delete after refusal and then confirmation with only that course removed. Include targeted owned disabled/loading/error evidence as in D6. These scenarios do not assert features excluded by the trace above. No vendor tests or Windows/macOS runs are added.
- The second pass rechecks every confirmed finding, groups A–C on changed paths, and repeats the measurements for comparison. Completion requires an observable correction or a same-reviewer, evidence-based reclassification for every ID; a real finding cannot be deferred for its severity or an inconvenient file. If an approval is needed, keep that finding openly pending and record the reason. A user-visible defect correction discovered here is stated separately for the acceptance, not disguised as a new feature or as an existing diagnostic limitation.

## Out of scope

New product behavior or PRD coverage, designs or board edits, new packages/options/frameworks, native interface reimplementation, record or generation changes, archive/capture rewrites, vendor tests or certification, platform runs on macOS/Windows, enabling CI, and cleanup aimed solely at metrics. Do not include an owner remark assigned to the acceptance route or touch the owner process/profile, lasting stand, or Task 64's acceptance stand on port 43183. This specification step does not create tickets, run measurement or tests, or implement any correction.

## Further notes for Dot

Dot read and accepted the published specification and [route override](../../docs/agents/refactoring.md#what-a-finding-is); the D7 preserving choice above records the explicit follow-up. The 35 findings remain distinct historical evidence at their original IDs. Read the [ticket map](map.md) and its files before implementation authorization. The remaining platform and upstream-maintenance caveats are limits of evidence, not recategorized code defects.
