# 07: Preserve answers across conflicts and versions

**What to build:** Two windows editing the same draft see the stored and local answers and can actually keep the intended one. A new semantic version has a separate, copyable earlier answer and never silently replaces the current form. A presentation-only edit retains the current draft. All of this stays in the ordinary exercise context and uses the existing stream and save queue.

**Blocked by:** [06 — Autosave a draft without blocking navigation](06-autosave-draft-without-blocking.md) (acknowledged draft write, version/conflict refusals, revision/variant identity and the shared timer/queue).

**Status:** ready-for-agent

## Inputs and states

- [Spec D4–D7](../spec.md#L75-L99), [exact refusal replies](../../../docs/contracts/exercises.md#L38-L54), [current/historical view](../../../docs/contracts/reading.md#L548-L595), [PreviousAnswer](../../../docs/contracts/entities/practice.md#L1175-L1187), [stream](../../../docs/contracts/conventions.md#L603-L632) and [Q2](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L193-L197). Use the same proved store opening, current step identity and publication history as the ordinary read; keep saved earlier answer and unsaved old-version input distinct. No change to source question/approval and no additional recovery or consent.
- **C-05** common local message parts, **C-06** ordinary one-line text and **C-12** distinct draft failure, ordinary **`READING`** frame with/without outline; [exact IDs and original paths](../map.md#existing-state-ids-and-original-paths). The conflict and previous-answer message have no dedicated board. Reuse shared Learn composition and native copy/button primitives, never a new nonapproved dialog or visual layout.

## Expected file writes

- `packages/learn/src/host/reading/storage/step-snapshot.ts`, `packages/learn/src/host/reading/service/step.ts` and narrow `packages/learn/src/host/types.ts` view projection: reuse 05's draft reader/publication facts for `previousAnswer`. No new store table or rewrite of 06's native save/acknowledgement logic.
- `packages/learn/src/client/watch-changes.ts` (draft event decode only), `packages/learn/src/client/library/window.ts` (scoped read/edition admission), the 06 draft-state owner in `packages/learn/src/client/reading/` and its existing fixture surface/`step-material.tsx` plus `packages/learn/src/client/reading/lesson-copy.ts`. Do not redo focus/router/visibility from 01–06; no new window, provider or local persistence.
- Own focused cases in `tests/host/reading/step-snapshot.test.ts`, `tests/client/draft-save.test.tsx` (continued from 06) and `tests/client/step-window.test.tsx`. Reuse 06's valid/replay/unknown-write and ordinary native scenarios rather than duplicate them. Target ≈260–325 changed lines.

## Acceptance criteria

- [ ] A relevant `draft` invalidation refreshes the matching visible exercise only when its input is clean, through the existing cursor/stream. A dirty second window keeps its edit, an unrelated event or late reply cannot replace it, and two copies in the first window cannot conflict with themselves. No event carries learner text.
- [ ] A conflict presents both answers; keeping own sends the read `current.revision` with the original variant, and keeping stored loads exactly that version/variant without writing. Repeated changes are addressed by the same typed conflict path, never silent overwrite, automatic conflict choice or extra consent.
- [ ] Formatting-only change keeps the same draft; a new semantic version starts empty unless that version already has a saved draft. Show the previous saved answer separately with «Скопировать» and its original condition context; don't delete, move or autofill it. A version refusal rereads the step and leaves old unsaved input separately copyable in memory while it is open. An actual historical edition remains read-only.
- [ ] A removed exercise leaves typed text copyable while the step context is open and reuses the established program reread; `record-newer` and `failed` retain their existing safe presentation. No new queue, success promise or restart handling. Keyboard actions and existing regions remain accessible without moving another copy's focus.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D5/T2–T3; `host/reading/storage/step-snapshot.ts` and read projection | Seed real distinct version/variant records through the existing snapshot fixture and assert independent current, historical, earlier-answer and absent representations, not the writer's DTO echoed in a mock. Preserve prior content identity. |
| D4/D6/D7 / T4; existing draft state, window and material surface | Two mounted windows and a supplied `current` answer with independent field/operation assertions; clean vs dirty invalidation, old-response fence, version change/copy and no event-driven replacement or extra save. Reuse 06's timer/failure coverage. |

## Comments

- Planned only. This finishes the owned draft states; T5 and final integrated review remain separate workflow steps.
