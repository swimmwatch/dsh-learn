# 19: Compose the five material operations in native chat

**What to build:** Through the existing agent context, resume a draft, add a material, see its unread parts, request eligible stored text and record the choice. This is the single coordinator integration of the five verified routes, not another implementation of their rules.

**Blocked by:** [03](03-conversation-files.md), [04](04-checked-links.md), [08](08-draft-readiness.md), [11](11-guarded-continuation.md), [13](13-publish-gap-choice.md), [15](15-list-materials.md), [17](17-presentation-ready-text.md), [18](18-link-video-transcript.md).

**Status:** ready-for-agent

**States/boards:** Existing `draft`/`missingForPlan`, material `partial`/`candidate`, guarded `text`/`more`, native `applied`/`no-answer`; scenario 22 denial. No screen/state ID or board.

**Inputs:** [Spec scenario mapping](../spec.md#L41-L47) and [D7](../spec.md#L63-L79), [Task operation table](../../dsh-learn-roadmap/issues/48-add-materials.md#L130-L152) and [acceptance](../../dsh-learn-roadmap/issues/48-add-materials.md#L161-L167), [existing registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L224-L276), [Host readiness](../../../packages/learn/src/host/index.ts#L415-L454) (also 587–630), [test rule](../../../AGENTS.md#L68-L76). Use blocker exports instead of rereading their full inputs.

**Expected changes:** `packages/learn/src/host/index.ts`, `packages/learn/src/host/library/tools/register-course-tools.ts`, `packages/learn/src/host/materials/index.ts`, new `packages/learn/src/host/materials/tools/material-tool-requests.ts`, new `tests/integration/material-chat-workflow.test.ts`, `docs/ARCHITECTURE.md` only for actual ownership/seams if needed. Plan: about 18 KB, 9 code inputs, 260–315 changed lines / 5–6 files. No shared inventory writes here.

## Acceptance criteria

- [ ] Register only `learn_material_write:add/update`, `learn_material_read:list/text` (with the approved guarded continuation) and `learn_material_decide:gaps` in the existing Tool stage and visibility. Do not widen unrelated tool scopes or add a panel/RPC/upload path. Wire prepared-file/HTML/format results and startup under the existing readiness and native storage.
- [ ] One ordinary composed `apply(ctx)` path on own synthetic data shows `add` and metadata `list`, explicit unread places, an eligible text page, native choice and draft readiness. Role, consent and scope are native, not model-provided admissions; no declaration of success for an unproved path.
- [ ] Preserve the integrated denial boundary via actual rendering/pagination: forbidden source does not read bytes, unproved recipient/consent gives no stored content in either answer form, and generic continuation is no escape. Pick only the integration cases that prove composition, not the per-module failure matrix again.
- [ ] Add/choice errors, update/readback and draft readiness use the same confirmed state and native outcome types. No hidden event or plan approval; the task-wide required check runs without a browser, external material or live model in this group.

**Verification:** Existing native `apply(ctx)` wiring fixtures and owned synthetic sources; reuse the durable restart proof from 10/13/18 rather than duplicating their writes. The later workflow product check is not a ticket-group run.
