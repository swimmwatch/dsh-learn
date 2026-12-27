# Task 08 implementation map

**Plan:** [Specification](spec.md) approved at `372276aa85c7f6b851db9da1526945100f4610ea`. [Task 08](../dsh-learn-roadmap/issues/08-text-step.md) remains `claimed`. This plan does not authorize implementation.

## Groups and blocking edges

| Group | Ticket | Direct blockers | Deliverable and exclusive edit ownership in the group |
| --- | --- | --- | --- |
| 1 | [01 — Resolve the published step and Next](issues/01-published-step.md) | — | Reading snapshot, version proof, full text and navigation facts. |
| 1 | [02 — Resolve the exact source](issues/02-source-proof.md) | — | Materials proof/projection over typed facts, pinned fragments and verified copy availability. |
| 1 | [03 — Admit and answer course-file requests](issues/03-course-file-http.md) | — | Reading HTTP policy, route handler, MIME/range/conditional response and substitutes. |
| 1 | [04 — Stream verified course-file bytes](issues/04-course-file-bytes.md) | — | Existing Storage file owner, verified bounded reads and cancellation. The HTTP and byte tickets are the two separately testable halves of the third Host slice. |
| 2 | [05 — Open source records in the existing generation inventory](issues/05-source-records.md) | 02 | Strict persisted readers plus native tables, generation, owner inventory and append-only checks in one change. |
| 3 | [06 — Connect the owned reads to native DSH](issues/06-host-integration.md) | 01, 03, 04, 05 | One Host composition, public typed RPC and ordinary authenticated resource; one normal native verification per adapter. |
| 4 | [07 — Load and reconcile the step in LibraryWindow](issues/07-step-window.md) | 06; external UI gate below | One shared request lifecycle, typed client binding and window/stream behavior tests. |
| 4 | [10 — Supply the authored reading sample](issues/10-reading-fixture.md) | 06; fixture gate below | Existing opt-in sample fixture and temporary owned data only. No UI, production writer or stand-procedure edits. |
| 5 | [08 — Show safe text in the lesson frame](issues/08-text-material.md) | 07 | Mounted content/loading/error views, native Markdown and code copy, Next and frame accessibility. |
| 6 | [09 — Show pinned sources and course images](issues/09-source-and-image.md) | 08 | Extend the same mounted material surface with native source actions/details, image states and PDF Download. |
| 7 | [11 — Verify the installed reading journey](issues/11-reading-journey.md) | 09, 10 | Behavior and responsive assertions in the existing Playwright product scenario. No new runner or product code. |

**Parallel cut.** 01 is the only publisher of internal *proof facts*, not a new record writer: one course authority and change number, ordered published compositions and proven step/revision identities. 02 consumes gate + authorized published candidates (exact ref comparison belongs to 02); its material facts are strict readable/missing/unreadable outcomes and its file evidence contains only the owned verified metadata/actions needed for projection. 01 takes the source-chip and file-link projections as typed dependencies at composition; it does not calculate source availability or make URLs. 03 consumes a checked metadata read and a cancellable bounded file-body capability (verified facts, exact offset/length and abort); 04 owns that runtime capability, never the HTTP policy. These are behavioral contracts at the agreed ports. Group 1 tests inject facts into those same ports; no branch imports a new sibling file, adds a temporary `Remote` method, or exports a competing `StepView`, `SourceView` or `FileLink` wire DTO. 06 connects the actual contracts and publishes the wire types once.

**Shared gates.** 05 is deliberately later than 02: the [live shape digest](../../tests/tooling/storage-generation.test.ts#L33-L85) discovers strict persisted parsers even before a table is mounted. Keep the durable parsers, table inventory and generation change atomic; do not rename a parser to evade the gate or defer a broken check to another branch. In 05, the internal Reading facade exposes only `storedText`, `courseFileKey`, `readCourseFileMetadata` and `CourseFileUse` for the durable source reader; these are read-only reuse of existing declarations and helpers. 06 alone owns Host/Reading runtime integration, shared Host composition, root RPC/type registration, wire exposure, optional packaging wiring and the normal adapter tests. 05's generation/inventory work and 06's composition are reviewed in order. All group write sets are listed in the tickets; reconcile any new shared edit on the Task branch before dispatching siblings. Published ordering/projection belongs to merged 07; 13 consumes the existing owner and must not gain a competing panel or `ModuleView` projection here. Recheck actual merged code before assigning dependent edits; do not edit another Task's branch.

**External UI gate.** Before 07–09 use actual merged 06 code and checks, not a report of readiness. 06 ticket 03 owns the one safe native Markdown path, including no implicit image loads; 06 ticket 04 owns About freshness. Inspect its actual export/contract for literal HTML, HTTP(S), native fences and clipboard feedback. Coordinate any gap with Dot and stop only dependent UI work; do not add another sanitizer, adapter wrapper, renderer or subscriber. 07/08/09 are sequenced because mounted tests use the same `apply(ctx)` surface, 08 wires the real lesson body, and 09 composes into that body and locale. Pure parallel mock mounts would create a second seam. 10 is disjoint from all Client edits.

**Fixture gate.** Task 60's existing opt-in publication and `change-sample` remain the authored baseline. Its present writer accepts one text step per prepared module and no populated source refs. Richer sample facts are not yet supported by that writer. Before starting 10, demonstrate reuse of the existing test-only fixture and temporary native store boundary without a second writer, production API expansion, or another test seam. If the agreed boundaries cannot produce the richer installed fixture, return that precise scope decision to Dot; do not weaken the approved sample, add an alternative route or stop unrelated work. 11 waits for that evidence.

## Coverage and verification

| Approved coverage | Owning tickets |
| --- | --- |
| Stories 1–3, 19–22, 24–29; D1–D2/D5 — readable published step/history, no writes, navigation/freshness | 01, 06–08; 11 observes ordinary installed flow. |
| Stories 4–8, 12, 32; D6 — safe text, code, copy, layout and focus | 08; 09 supplies source context, 11 verifies representative installed states. |
| Stories 9–18, 30; D3/D6 — proven source and authorized image / file links | 02, 05–06, 09. |
| Stories 9–11, 14–18, 29–31; D4 — owner, access, HTTP outcomes and cancellable verified bytes | 03–04, 06, 09. |
| Story 23, D5 — outline failure leaves material readable | 07–08; use the existing 07 outline error, not a new outline. |
| D7 — reuse, fixtures and ordering | Group gates above, 10–11. The [30 PRD scenarios](spec.md#prd-11-scenario-coverage) retain their scope/boundary distinction. |

08 owns [all 16 TEXT-STEP state references](issues/08-text-material.md#screens-and-snapshot-paths) and C-04/C-14; 09 owns [C-07 and C-15 image references](issues/09-source-and-image.md#screens-and-snapshot-paths). The two wide loading boards are index-only: use existing wide frame geometry and the narrow material skeleton pattern; never report pixel parity for a non-existent PNG. State relationships without boards use the existing notice or each owned component reference.

Use [What to test](../../AGENTS.md#what-to-test): one ordinary composed native RPC flow and one ordinary authorized native HTTP flow in 06. All other adapter inputs and failures use substitutes; temp fixtures check our owned storage behavior. 11 verifies learner outcomes through the installed UI, not a repeat of vendor admission, an SDK proof or a PDF-engine experiment. PDF Download retains the full CSP including `sandbox`. A later product run uses the test-only Task 60 sample, standard Playwright and no model. No port reservation, stand or model invocation for planning.

## Not in this Task

- 06 About/Markdown ownership, 07 program/outline ownership, 13 agent tools, 11 marks, 12 persisted place/restore, 09/10/50 media-specific work, exercises, 41 quotation, 48 source ingest/processing/writes, 43 diagnosis, course creation/import/export and chat control. Read their supported facts only; no code or board changes for those Tasks.
- No second store, stream, renderer or test seam, production fixture endpoint, custom replacement UI kit, standalone vendor proof, PDF header exception, or actual stand activity in this step. Product verification and screenshots are evidence of later work, not an extra ticket to validate DSH itself.

## Group 1 outcome

- 01–04 resolved after merging the four local Sol worktrees and one scoped correction branch. Review point `a757f45f642d043f29deff77049dd27ffe908aae`; reviewed merge `e7b02be7ab964ec95ef8e891af4eb96ba3d41ed3`; corrected code `df0b0b17d787b22fad8614e958e2d68424b92187`. No shared mount, public wire registration, persisted material schemas, UI or fixture was changed in the group.
- Standards recheck: 0 critical, 0 major, 1 minor. Spec recheck: 0 critical, 0 major, 1 minor. Both remaining limitations belong to [04](issues/04-course-file-bytes.md#comments): one owned post-open premature EOF test uses a real temporary file; pause/no-read-ahead has source evidence, not a separate probe. No new test seam was added.
- Merged `pnpm run check`: first merged code exit 0 (1,606 passed, 3 skipped, 3,301/3,301 branches, 47 offline helper tests); corrected code exit 0 (1,621 passed, 3 skipped, 3,336/3,336 branches, 47 offline helper tests). The final run used `TMPDIR=/dev/shm` after temporary quota/path failures and `VITEST_MAX_WORKERS=2` after tooling timeouts; no gates or time limits changed. An earlier roadmap failure was fixed by converting the Task's PRD/technical-design links to section anchors; the targeted test then passed. Ticket and review-fix failures and reruns retain separate stdout/stderr/exit logs under `.local/task-runs/dsh-learn-roadmap-08/`, alongside `group1-roadmap.*`, `group1-integrated.*` and `group1-corrected.*`. No stand ran.
- Handoff: 05 remains next. For 06, wire 01's `findPublishedSource` exact matcher from 02 and supply trusted same-opening file-use facts to both 03's file admission and link projection. The role `step-media` alone does not establish a structured image, nor does retained metadata establish permission to open a material file after erasure. No MIME shortcut. Pair 03's opened body port with 04's `openCourseFile` and keep the existing profile lifetime. The reported Task 06 `SafeMarkdown` export from `reading/index.ts` is an ownership pointer only; the actual merged interface still gates UI 07–09. The fixture gate for 10 is unchanged.

## Comments

- 2026-12-27 — Recorded the ticket plan and blocking edges against the approved specification. No product files changed.
