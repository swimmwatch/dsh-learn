# 03: Acquire only a proved conversation file

**What to build:** Accept an ordinary attachment belonging to this chat or a stable file under a native allowed path. Return the typed refusal before content can enter ready-text processing when that proof is missing.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** resolved

**States/boards:** Chat `file`; authorized, `access-denied`, `not-found`, `not-a-file`, `changed-while-reading`. No screen/state ID or board.

**Inputs:** [Spec D1](../spec.md#L51), [Task tests](../../dsh-learn-roadmap/issues/48-add-materials.md#L161-L174); [native file boundary](../../../docs/contracts/tools.md#L184-L193), [Task 01 limits of proof](../../dsh-learn/technical-design.md#L190-L204), [path recheck precedent](../../../packages/learn/src/host/authoring/tools/read-course-icon.ts#L59-L94), [diagnostics](../../../docs/INTEGRATIONS.md#L31-L36).

**Expected changes:** New `packages/learn/src/host/materials/tools/scoped-material-file.ts`, new `packages/learn/src/host/materials/service/acquire-material-file.ts`, new `tests/host/materials/scoped-material-file.test.ts`. Plan: about 13 KB, 5 code inputs, 230–290 changed lines / 3–4 files.

## Acceptance criteria

- [x] A native proved, stable ordinary file is passed as authorized input; use checked metadata/staged bytes rather than a second arbitrary lookup. No new local file size ceiling.
- [x] Attachment provenance and path scope are checked in their respective native contexts, not inferred from `resolve`, OS success, a model-supplied claim or a different chat/host. Missing proof or services gives `access-denied` before reading.
- [x] Revalidate target, version and chat scope around the read; distinguish missing, wrong-kind, changed and denied inputs. No resolved path, secret, partial material or fallback leaks.

**Verification:** Existing native-file adapter seam from the icon reader, one owned file success and synthetic deny/missing-service/changed-target cases. Do not claim attachment support if the installed native service cannot prove it.

## Comments

- 2026-12-28 — Resolved in G2: `16874cf9`, then `fecdb0a4`. The same Spec reviewer
  closed server-only source metadata and disk staging. Installed native workspace
  filesystem verified with an owned fixture; attachment proof used source and substitutes,
  not a live upload. Ticket 10 consumes the checked copy only within its scoped callback.

Implementer self-check. [Adapter](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts), [G1 handoff](../../../packages/learn/src/host/materials/service/acquire-material-file.ts) and [tests](../../../tests/host/materials/scoped-material-file.test.ts). No screen, registry, persistence or generation change.

| Rule | Code | Test |
| --- | --- | --- |
| D1 and native file boundary: resolve relative paths from the current DSH working directory; require canonical containment, not path spelling or OS success | `captureScope`, `workspaceTarget` | `reads an owned workspace file through the installed native filesystem service`; `rejects native containment failure before metadata or content` |
| D1 and Task 01 proof limit: missing caller, native services or directory proof, or a remote host, means `access-denied` without bytes | `acquireConversationFile`, `captureScope` | `denies %s without reading content`; `denies a failed directory proof even when the native cause says not-found`; `refuses workspace content when the directory becomes remote` |
| D1: an attachment needs the current Session's native human file reference, mapped to the exact requested path, never an inherited, synthetic or model-supplied reference | `findAttachment`, `mappedPath` | `reads only a file reference proved by the calling conversation` (including the inherited-prefix offset); `never uses $kind as attachment proof`; `does not read an attachment that lacks a native execution-world mapping` |
| D1: do not fall back after a proved attachment's read is refused; verify it to the end and recheck its mapping and conversation | `copyAttachment`, `attachmentFile` | `discards staged attachment bytes when the native stream ends with %s`; `refuses an attachment with %i rather than 15 staged bytes`; `does not release an attachment after its execution mapping changes`; `does not release or read an attachment under a changed scope at %i` |
| D1 and icon precedent: only an ordinary file is read; check target, version, byte count and conversation before and after; late cancellation does not expose a copy | `workspaceTarget`, `workspaceFile`, `recheckWorkspace` | `does not read unchecked metadata %j (%s)`; `discards staged bytes when the %s retargets`; `discards staging when post-read metadata is %j`; `discards short reads without exposing partial bytes`; `denies a scope change at checkpoint %i`; `does not release staged bytes after the caller changes conversation`; `propagates cancellation after a native read without handing off content` |
| Task 48 tests and tool file boundary: preserve typed missing, wrong-kind, changed and denied outcomes | `nativeFailure`, `workspaceTarget` | `maps a %s from the initial native metadata lookup`; `maps %s during copying without exposing the native error`; `fails closed without a usable native error code (%j)` |
| D1, G1 and diagnostics: no new local size ceiling, second content lookup, path/error disclosure or modification to the original | `localFilename`, `workspaceFile`, `withAcquiredMaterialFile` | `hands off the checked byte copy without reopening the workspace file` checks the native range and independent replays; `denies a non-file location %j before native resolution`; the owned native-file test replaces the original after staging |

Installed SDK evidence is source-level for attachments. In rc.4, `dsh-client-file-upload/src/index.ts:194–212` and `dsh-api-session-controller/src/commands.ts:366–401` tie upload receipts to the admitted Agent prompt; `dsh-session/src/session.ts:43–44,92–99` exposes the owning Session's event slice. `dsh-llm/src/index.ts:1038–1055` defines the projected execution path and `dsh-attachment-local/src/file-store.ts:143–182` verifies the immutable file stream. The test uses an isolated native filesystem service and a substituted directory; attachment cases are substituted. No live upload, model or stand was used. Native before/after observations are not an atomic guarded read; binary windows always use the already admitted native target.

| Review correction | Code | Test |
| --- | --- | --- |
| D1 and `MaterialRecord.sourceLocation`: relative input resolves against the native working directory; the canonical absolute path is source metadata for the server only, never an opener or a displayed address. | `workspaceFile` takes `sourceLocation` from native `processPath`; attachment metadata uses the exact proved mapping; the private callback receives the path separately from `address`. | `reads an owned workspace file through the installed native filesystem service` passes a relative input, checks the absolute private location and display basename, overwrites the original and reads only the staged bytes; `denies a native target without a canonical absolute source location before content`. |
| D1: bounded-memory copy with no local length ceiling; prove before content, recheck after copying and return no partial source. Retire ephemeral storage on every settled path. | `copyWorkspace` uses `readByteRange` windows and `copyAttachment` uses native streaming; `withAcquiredMaterialFile` spools to a private per-call directory and keeps its descriptor only through the awaited consumer. | `acquires a multi-window file through bounded native reads`; `requires a content read even for an empty native file`; `reports disk exhaustion without releasing bytes and retires private staging`; `does not silently replay a damaged staged copy and retires its directory`; the pre/post scope, cancellation and retargeting tests above. |

Ticket 10 must finish reading `source.open()` inside the callback, use it for the existing course file staging (not for another lookup of `sourceLocation`), and store `sourceLocation` only in private material metadata. The scratch copy is never a course file or a recovery reference; close and removal precede a durable deciding write. On a refusal or a staging error, do not publish; `ENOSPC` maps to `write-failed`/`disk-full`. Ticket 10 retains ownership of its own course-stage retirement and native acknowledgement.
