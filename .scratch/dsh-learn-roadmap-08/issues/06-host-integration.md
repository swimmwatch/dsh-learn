# 06: Connect the owned reads to native DSH

**What to build:** Make the published text and pinned source reads available from the registered Host, and give the admitted owner the actual course-file response over native HTTP.

**Blocked by:** 01, 03, 04, 05 (which requires 02).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D1–D4 and D7](../spec.md#L52-L58), [normal adapter checks](../spec.md#L60-L63), [Host import/adapter boundaries](../../../docs/ARCHITECTURE.md#L64-L90), [RPC build and package](../../../docs/RPC-BUILD.md#L5-L16) and [native test boundary](../../../docs/RPC-BUILD.md#L43-L49).
- [Current Host composition](../../../packages/learn/src/host/index.ts#L33-L122), [typed program adapter](../../../packages/learn/src/host/rpc.ts#L80-L125), [publication inventory](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts#L13-L37), [native RPC fixture](../../../tests/integration/library/native-rpc.test.ts#L68-L142) and [temporary native store](../../../tests/integration/fixtures/native-store.ts#L12-L49). Native file registration evidence is in [Preparation](../../dsh-learn-roadmap/issues/08-text-step.md#L168-L169); recheck the installed public route and Peer declarations for the matching SDK.
- Bind the same verified file/metadata ownership, published-history evidence and ready-profile lifetime to step, source and file workflows, including disposal during body reads. Bind the 05 source readers into the existing preservation/ownership inventory rather than introducing a second cleanup authority. Use the same `dshLearn` service and `dsh-learn/types` entry; one canonical wire declaration per contract. No direct file store or RPC loopback from HTTP. Resolve shared planned changes in this ticket only.

## Screens and snapshot paths

None built; this is the native boundary the Client consumes.

## Expected changes

Edit `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts`, `packages/learn/src/host/types.ts`, `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/authoring/storage/publication-inventory.ts`, and `tests/integration/library/native-rpc.test.ts`; add `tests/integration/reading/native-course-file-http.test.ts`. Conditional only if required by actual SDK/archives: `packages/learn/package.json`, `packages/learn/cordis.patch.yml` and the existing lockfile if a documented dependency entry changes. Do not mount a second WebServer or hand-edit generated files. Estimate: ~30–38 KB input, ~10 code references, ~330–380 changed lines; seven core files are one coordinated composition change.

## Acceptance criteria

- [ ] The actual mounted readiness/profile scope binds 01/02/03/04/05, including source ownership facts for the existing recovery checks, without moving feature decisions into `apply`, bypassing the store fence, adding a write, or replacing 07/13 projection owners.
- [ ] `getStep` and `getSource` are registered on the existing generated typed RPC with public request/response declarations, typed error paths/codes and no server-only fields; one normal composed flow verifies both and the generated/package checks retain prior methods.
- [ ] One ordinary authenticated native GET/HEAD prefix resource with a disposer serves the file through the owned handler/stream. Use one real normal authorized HTTP response to assert our fixture bytes and required headers (not an in-process `readResource` substitute, and not a carrier proof matrix). 03/04 already own all failure permutations through substitutes/temporary storage.
- [ ] No stand-only production hook, redundant host service, test gate waiver or PDF CSP exception. If native manifest/entry wiring changes, hand off the activation check to the existing later workflow gate.

## Comments

### Implementer rule self-check

| Rule | Code | Test |
| --- | --- | --- |
| D1 and 01 handoff: one ready course basis; validate method inputs; only acting or committed pairs; exact revision, removed history and unprepared targets retain typed outcomes | `getStep` → `bindPublishedReads` → `createStepService` + `bindStepSnapshot`; `readingError` projects classified outcomes | Existing `reads only acting and committed revisions and follows the current published order`; adapter refusals `maps step read refusal …` including required `stepVersion` |
| D2: program owner supplies order; preserve full StoredText, local file loss, null text-only state, and no last-place/progress write | `readStoredText` reuses the authored opening's file owner; `bindStepSnapshot`, `projectStep`, `projectImage` | `the generated Client receives the profile page, course, program, step, source and stream opening` checks the complete text DTO; existing `step-snapshot`/`stored-text` cases cover typed unavailable text and navigation variants |
| D3 and 02/05 handoffs: course and active basis first, exact matcher on published evidence, removed history, no substitute version, original not fetched | `createSourceService` consumes `findPublishedSource`, `bindSourceSnapshot`, and `readCopy`; `projectSourceChip` uses the same service | Normal generated RPC flow opens the proved source; existing `rejects a published reference with a different …`, `opens the exact reference of a removed step without substituting a newer read`, and `projects a safe chip for …` |
| D3/D4: browser links and HTTP use the same material and image ownership; copy bytes verified, unavailable/erased copies omitted; result JSON and StoredText are not images | `bindCourseFileAccess`, `readMaterialFileUse`, `readStructuredImageUse`, `readCopy` | `only projects a saved copy when its original proof and checksum still hold`; `proves structured images only from acting or committed content of the same course`; existing `requires a current same-course version and explicit file association, including retained erasure` |
| D3/05 and existing fence: one inventory for numbered recovery, guarded writes and leftover scope; damaged/newer/foreign data preserved; no second cleanup authority or new stamp | `inspectPublicationInventory` and Host `snapshots` consume the classified source readers; unchanged `courseFileCleanupBlock` and generation history | `classifies damaged, newer, missing and foreign records without changing them` now invokes actual numbered recovery; existing storage generation inventory/shape gates |
| D4 and installed native route: one ordinary authenticated GET/HEAD prefix on optional WebServer, native Connection admission before owner/file rules, unload via disposer | Host's `webServer` injection registers the 03 handler and aborts its request lifetime at unregistration; no manifest/dependency change | `serves a published course image to an authenticated owner over native HTTP GET and HEAD` uses the real listener, native owner Peer, test-only in-memory credential, exact bytes and required headers |
| D4: ordered refusals, indistinguishable excluded-file 404, diagnostic icon exception, range/conditional metadata, closed MIME, no PDF CSP exception | Existing 03 handler/policy; admission is rechecked before a retained descriptor can supply the response | Existing `course-file-http` substitute matrix and `closes a selected file when the erasure arrives during …`; native successful HEAD ignores Range and sends no body |
| D4 and 04: selected body returned from the same directory proof; no orphan on shutdown, readiness transition, disconnect or failed response setup | `bindFileOpener` tracks opening and descriptor close, combines profile/request signals; `openCourseFile` owns placement, size, offset/length and descriptor retirement | `disposes late and failed bodies with an already admitted substitute and unregisters on unload`; `keeps typed reading refusals through an in-flight store error and a drained opening`; existing stream disconnect test also awaits descriptor settlement |
| D7 / RPC build, package, native boundaries: one service, one public type entry, previous methods retained, no paths/checksums/server-only data; About/Program/agent work untouched | `DshLearnService`, `types.ts`; build-generated declarations only; no Client, Task 13, stand or profile edits | Generated normal RPC whole-object assertions, archive endpoint/type/negative-field sentinel test, and unchanged aggregate/package commands |

Additional paths are limited to the owner seams: authored readback exposes the existing StoredText reader; Materials and Reading bind classification, exact matching, shared links and structured-image proof; common storage drains opened descriptors; existing substitute/temporary-store tests verify the new wiring and package tooling checks the exported ABI. Architecture/RPC notes describe the mounted boundaries. No new runtime package or database schema was introduced. Context7 returned a quota error; the matching installed DSH `0.3.0-rc.4` WebServer, Connection and Typert declarations/README were used without reading any credential files.

Existing Client tests only separate the generated descriptor assertion from the observed invocation order so adding these two descriptors does not change the slice used to assert the old client behavior. No Client production code, UI or later-ticket records changed.

- 2026-12-27 — Both normal native adapter tests ran on `0.3.0-rc.4`, including real authenticated GET/HEAD on an isolated loopback socket. `pnpm run check` exited 0 (1,711 passed, 3 skipped, 3,774/3,774 branches, 47 offline helper tests); `pnpm run check:package` exited 0 on the same product sources. The ordinary adapter tracers failed before registration as expected. Earlier check runs caught type/lint findings, outdated descriptor-count expectations and incomplete branch coverage; separate stdout, stderr and real exits are under `.local/task-runs/dsh-learn-roadmap-08/` (`06-check-ninth` and `06-package-final` are the passing gates). No stand or installed-product activation ran; activation remains with the coordinated later gate.
