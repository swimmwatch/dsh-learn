# 03: Acquire only a proved conversation file

**What to build:** Accept an ordinary attachment belonging to this chat or a stable file under a native allowed path. Return the typed refusal before content can enter ready-text processing when that proof is missing.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** ready-for-agent

**States/boards:** Chat `file`; authorized, `access-denied`, `not-found`, `not-a-file`, `changed-while-reading`. No screen/state ID or board.

**Inputs:** [Spec D1](../spec.md#L51), [Task tests](../../dsh-learn-roadmap/issues/48-add-materials.md#L161-L174); [native file boundary](../../../docs/contracts/tools.md#L184-L193), [Task 01 limits of proof](../../dsh-learn/technical-design.md#L190-L204), [path recheck precedent](../../../packages/learn/src/host/authoring/tools/read-course-icon.ts#L59-L94), [diagnostics](../../../docs/INTEGRATIONS.md#L31-L36).

**Expected changes:** New `packages/learn/src/host/materials/tools/scoped-material-file.ts`, new `packages/learn/src/host/materials/service/acquire-material-file.ts`, new `tests/host/materials/scoped-material-file.test.ts`. Plan: about 13 KB, 5 code inputs, 230–290 changed lines / 3–4 files.

## Acceptance criteria

- [ ] A native proved, stable ordinary file is passed as authorized input; use checked metadata/staged bytes rather than a second arbitrary lookup. No new local file size ceiling.
- [ ] Attachment provenance and path scope are checked in their respective native contexts, not inferred from `resolve`, OS success, a model-supplied claim or a different chat/host. Missing proof or services gives `access-denied` before reading.
- [ ] Revalidate target, version and chat scope around the read; distinguish missing, wrong-kind, changed and denied inputs. No resolved path, secret, partial material or fallback leaks.

**Verification:** Existing native-file adapter seam from the icon reader, one owned file success and synthetic deny/missing-service/changed-target cases. Do not claim attachment support if the installed native service cannot prove it.
