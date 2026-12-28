# 03: Acquire only a proved conversation file

**What to build:** Accept an ordinary attachment belonging to this chat or a stable file under a native allowed path. Return the typed refusal before content can enter ready-text processing when that proof is missing.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** ready-for-agent

**States/boards:** Chat `file`; authorized, `access-denied`, `not-found`, `not-a-file`, `changed-while-reading`. No screen/state ID or board.

**Inputs:** [Spec D1](../spec.md#L51), [Task tests](../../dsh-learn-roadmap/issues/48-add-materials.md#L161-L174); [native file boundary](../../../docs/contracts/tools.md#L184-L193), [Task 01 limits of proof](../../dsh-learn/technical-design.md#L190-L204), [path recheck precedent](../../../packages/learn/src/host/authoring/tools/read-course-icon.ts#L59-L94), [diagnostics](../../../docs/INTEGRATIONS.md#L31-L36).

**Expected changes:** New `packages/learn/src/host/materials/tools/scoped-material-file.ts`, new `packages/learn/src/host/materials/service/acquire-material-file.ts`, new `tests/host/materials/scoped-material-file.test.ts`. Plan: about 13 KB, 5 code inputs, 230–290 changed lines / 3–4 files.

## Acceptance criteria

- [x] A native proved, stable ordinary file is passed as authorized input; use checked metadata/staged bytes rather than a second arbitrary lookup. No new local file size ceiling.
- [x] Attachment provenance and path scope are checked in their respective native contexts, not inferred from `resolve`, OS success, a model-supplied claim or a different chat/host. Missing proof or services gives `access-denied` before reading.
- [x] Revalidate target, version and chat scope around the read; distinguish missing, wrong-kind, changed and denied inputs. No resolved path, secret, partial material or fallback leaks.

**Verification:** Existing native-file adapter seam from the icon reader, one owned file success and synthetic deny/missing-service/changed-target cases. Do not claim attachment support if the installed native service cannot prove it.

## Comments

Implementer self-check. [Adapter](../../../packages/learn/src/host/materials/tools/scoped-material-file.ts), [G1 handoff](../../../packages/learn/src/host/materials/service/acquire-material-file.ts) and [tests](../../../tests/host/materials/scoped-material-file.test.ts). No screen, registry, persistence or generation change.

| Rule | Code | Test |
| --- | --- | --- |
| D1 and native file boundary: resolve relative paths from the current DSH working directory; require canonical containment, not path spelling or OS success | `captureScope`, `workspaceTarget` | `reads an owned workspace file through the installed native filesystem service`; `rejects native containment failure before metadata or content` |
| D1 and Task 01 proof limit: missing caller, native services or directory proof, or a remote host, means `access-denied` without bytes | `acquireConversationFile`, `captureScope` | `denies %s without reading content`; `denies a failed directory proof even when the native cause says not-found`; `refuses workspace content when the directory becomes remote` |
| D1: an attachment needs the current Session's native human file reference, mapped to the exact requested path, never an inherited, synthetic or model-supplied reference | `findAttachment`, `mappedPath` | `reads only a file reference proved by the calling conversation` (including the inherited-prefix offset); `never uses $kind as attachment proof`; `does not read an attachment that lacks a native execution-world mapping` |
| D1: do not fall back after a proved attachment's read is refused; verify it to the end and recheck its mapping and conversation | `copyAttachment`, `attachmentFile` | `discards staged attachment bytes when the native stream ends with %s`; `refuses an attachment with %i rather than 15 staged bytes`; `does not release an attachment after its execution mapping changes`; `does not release or read an attachment under a changed scope at %i` |
| D1 and icon precedent: only an ordinary file is read; check target, version, byte count and conversation before and after; late cancellation does not expose a copy | `workspaceTarget`, `workspaceFile`, `recheckWorkspace` | `does not read unchecked metadata %j (%s)`; `discards staged bytes when the %s retargets`; `discards staging when post-read metadata is %j`; `discards short reads without exposing partial bytes`; `denies a scope change at checkpoint %i`; `does not release staged bytes after the caller changes conversation`; `propagates cancellation after a native read without handing off content` |
| Task 48 tests and tool file boundary: preserve typed missing, wrong-kind, changed and denied outcomes | `nativeFailure`, `workspaceTarget` | `maps a %s from the initial native metadata lookup`; `maps %s during copying without exposing the native error`; `fails closed without a usable native error code (%j)` |
| D1, G1 and diagnostics: no new local size ceiling, second lookup, path/error disclosure or modification to the original | `localFilename`, `workspaceFile`, `acquiredMaterialFile` | `hands off the checked byte copy without reopening the workspace file` asserts the exact observed read bound and independent replays; `denies a non-file location %j before native resolution`; the owned native-file test replaces the original after staging |

Installed SDK evidence is source-level for attachments. In rc.4, `dsh-client-file-upload/src/index.ts:194–212` and `dsh-api-session-controller/src/commands.ts:366–401` tie upload receipts to the admitted Agent prompt; `dsh-session/src/session.ts:43–44,92–99` exposes the owning Session's event slice. `dsh-llm/src/index.ts:1038–1055` defines the projected execution path and `dsh-attachment-local/src/file-store.ts:143–182` verifies the immutable file stream. The ticket exercises a real isolated native filesystem service with an owned file and a substituted directory; attachment cases are substituted. No live upload, model or stand was used. Native before/after observations are not an atomic guarded read; staging holds the verified copy in memory, and no new configurable or fixed file-size ceiling is imposed.
