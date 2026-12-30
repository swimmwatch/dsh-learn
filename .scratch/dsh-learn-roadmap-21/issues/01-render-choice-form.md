# 01: Render the isolated choice form

**What to build:** Let the learner select one or several presented options with the keyboard or pointer, see what counts as success, and correct an empty choice without losing the supplied selection or sending an answer. Verify the form on its own; this ticket does not mount it in the lesson.

**Blocked by:** None (group 1; apply the shared [pre-dispatch path check](../map.md#independent-group-write-sets)).

**Status:** resolved

## Inputs and boards

- [Spec A](../spec.md#L42-L46), [CHOICE-01–04](../../../docs/business-logic/exercises.md#L164-L175), [FormItem and ChoiceForm](../../../docs/contracts/entities/practice.md#L119-L140), [accepted placement and SDK limits](../../dsh-learn-roadmap/issues/21-choice-exercises.md#L197-L204).
- [Exact archived matrix and source paths](../map.md#design-evidence): S5/S6 `normal` and `required` at 300, 480, 640 and 1440 (outline shown/hidden); reuse `selection-retained` at 640 as a local selection example. 640 anchors: normal `6355b972-e08b-8059-8008-f1051e895cfc` / `6355b972-e08b-8059-8008-f1051e8aa8c4`, required `6355b972-e08b-8059-8008-f1051e8aa719` / `6355b972-e08b-8059-8008-f1051e8ac17b`, retained `6355b972-e08b-8059-8008-f1051e8aa63b` / `6355b972-e08b-8059-8008-f1051e8ac08f`. C-03 radio/checkbox and C-16/C-13 placement are in the same archive. Keep a named group, multiline rows and option focus/disabled states; do not implement shell, result, skeleton or settings Switch here.

## Expected file writes

- `packages/learn/src/client/practice/choice-form.tsx`
- `packages/learn/src/client/practice/choice-form-styles.ts` only if needed
- `tests/client/practice/choice-form.test.tsx`

Public display inputs and caller-owned callbacks only. Use existing safe Markdown without changing its owner. No storage, RPC, shared locale or composition, temporary production entry or test data in production. No import from 02/03.

## Acceptance criteria

- [x] One choice uses a named radio group, replacing the previous selection; multiple choices toggle independently. Native semantics expose checked, disabled and keyboard-focus states, and preserve formatted labels without making a link act as a choice.
- [x] Show the supplied ordered IDs and exactly the supplied selections, including retained selection. Multiline labels and meaningful states follow the C-03 and S5/S6 references; use DSH controls where semantics and formatted content permit, otherwise native HTML with DSH roles.
- [x] Three separate lines for maximum, scoring and success condition sit inside the card after the options and before Send; the form neither grades nor derives success from points.
- [x] Empty single keeps Send disabled and uses the prescribed required feedback on leaving the group; empty multiple can show its own required feedback on Send without emitting a submission. A valid selection forwards only the intended action.

## Evidence

Use the direct [component precedent](../../../tests/client/library/course-items.test.tsx#L4-L7) for this form's rendered names, input, actions and ordered/retained selections. The owned form is the failure boundary; mounted interaction, exact visual pairs and theme contrast remain 06/07.

## Comments

### G1 implementation evidence

| Rule | Owner and witness |
| --- | --- |
| CHOICE-01/02: native controls, ordered and retained IDs, formatted labels and separate link actions | [Form](../../../packages/learn/src/client/practice/choice-form.tsx#L49-L153), [selection, order and Markdown tests](../../../tests/client/practice/choice-form.test.tsx#L180-L253). |
| EX-01/02/09, C-13/C-16: maximum, scoring and success condition before Send | [Placement](../../../packages/learn/src/client/practice/choice-form.tsx#L161-L173), [zero-point display and order](../../../tests/client/practice/choice-form.test.tsx#L40-L67). |
| CHOICE-03/04, EX-10/24: empty single vs multiple and disabled dispatch | [Actions and field state](../../../packages/learn/src/client/practice/choice-form.tsx#L88-L173), [required and disabled tests](../../../tests/client/practice/choice-form.test.tsx#L69-L178). Single required passed the isolated axe check (no contrast measurement). |
| C-03 and S5/S6: multiline layout and semantic DSH styling | [Styles](../../../packages/learn/src/client/practice/choice-form-styles.ts); reviewed archived normal/required 300/480/640/1440 and retained 640. No mounted or theme comparison in G1. |

- `pnpm exec vitest run --project client tests/client/practice/choice-form.test.tsx` on `ceefd2a1681437ce9738beeeaac7e0cc783c3693`, task base `2cee120d703f77ac6af992dfe1121f66ab0428fc`: 6/6, exit 0.
- Retained `.local/task-runs/dsh-learn-roadmap-21/g1/01/final.{head,stdout,stderr,exit}`. Red component runs and first ESLint exited 1; corrected focused tests, ESLint, formatting, diff and commit checks exited 0. No panel, Host, storage or RPC wiring.

### G1 review at `2ad105fb`

- Spec, minor: use an associated native label, do not carry the required message across kinds, and apply the disabled tone to the option text as well as its control. The isolated evidence does not claim an actual keyboard or theme comparison.
- Standards, minor: show pressed feedback for the selection area. Avoid styling an incidental child tag in `SafeMarkdown`; that part of the finding is a maintainability judgement. Coverage for an unused event guard was a risk noted in review, not a measured failure of the aggregate.

### G1 corrections at `9e566db7`

- Associated the native control with a real label while keeping block Markdown and its interactive content as siblings. Prevented required feedback from persisting across either switch of choice kind. Added pressed/disabled semantics via the owned wrapper and role tokens, not the Markdown renderer's child tag.
- The targeted Vitest coverage run for both corrected tickets passed 39/39 (01: 9, 03: 30; 89/89 branches in the three changed source files), exit 0. Retained exact command, stdout, stderr and exit under `.local/task-runs/dsh-learn-roadmap-21/g1/corrections/g1-coverage-first.*`; checked source/test bytes match `9e566db7`. Initial label/required regressions each failed as expected, exit 1, retained separately. Live theme behavior remains for the composed product check.
- The same Spec and Standards reviewers closed their respective findings on the corrected diff at `9e566db7` with the matching focused evidence. No repeat of the full review or of unchanged focused tests.
- Resolved after the [locked group aggregate](../../dsh-learn-roadmap/issues/21-choice-exercises.md#comments) at `f278ca54`: all 9 component cases passed. No mounted or product design comparison in this group.
