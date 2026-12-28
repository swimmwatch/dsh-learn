# 03: Restore the centered reading column

**What to build:** Give the learner a readable material hierarchy in a single centered column,
with bounded prose, local code overflow, intact attribution and an accessible Next area.

**Blocked by:** [01 — Restore the lesson strip and current marker](01-restore-lesson-strip.md)
(shared lesson stylesheet and installed text-step appearance assertions).

**Status:** ready-for-agent

## Inputs

- [Spec D3–D4](../spec.md#L73-L92), [Task S4/S5](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#L29-L35),
  [STEP-07/11/32–34](../../../docs/business-logic/lesson-steps.md#L24-L36), [step reread rules](../../../docs/contracts/reading.md#L599-L633)
  and [DESIGN typography and reading components](../../../DESIGN.md#L239-L265), [Lesson Text/Code/Reference](../../../DESIGN.md#L323-L342).
- [Ready material and edition guard](../../../packages/learn/src/client/reading/step-material.tsx#L126-L265),
  [scoped material/Next styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L69-L105),
  [Next and outline boundary](../../../packages/learn/src/client/reading/lesson-styles.ts#L118-L142),
  [safe Markdown](../../../packages/learn/src/client/reading/safe-markdown.tsx#L18-L51) as read-only.

## Boards and states

- `TEXT-STEP` ready at 300/480/640 and 1440 adjacent/hidden: exact [IDs and paths](../map.md#text-step-originals).
  Compare the title, subtitle, prose, code, reading width and lower action in the full-height originals,
  especially `design/56dfeee2-bda7-806c-8008-f105dc76d4eb.png` and
  `design/56dfeee2-bda7-806c-8008-f105dc7728ee.png`. Preserve lower text and Next in the known
  1440 outline-only error, `design/56dfeee2-bda7-806c-8008-f105dc772764.png`.
- `C-04` `design/e24280e9-9035-8039-8008-eaad04ad1a0b.png`: code versus inline code, local overflow,
  copy and language fallback, not an editor. `C-14` `design/e24280e9-9035-8039-8008-eaad045a527f.png`:
  headings, prose, lists and attribution; use the retained lesson and typography source for the three
  labels that did not paint. `C-07` `design/e24280e9-9035-8039-8008-eaad05658600.png`: pinned source
  states only. Edition offers are existing behavior, not a separate design board.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/reading/lesson-styles.ts` (material/reading rules only),
  `step-material.tsx` if its locally owned markup needs adjustment, `tests/client/step-material.test.tsx`
  and `tests/e2e/text-step-appearance.ts`. Keep the figure owner from 02, `SafeMarkdown` shared with
  About, the source dialog, route state and study actions unchanged. Budget: about 180–250 lines in
  up to four files.
- Use [mounted safe material](../../../tests/client/step-material.test.tsx#L145-L235) for independent
  expectations about heading order, attribution, safe/literal links, code copy and reachable Next.
  A failure belongs to `step-material.tsx`; retain existing protections, rather than retest Markdown
  internals. Reuse its [edition tests](../../../tests/client/step-material.test.tsx#L421-L477) for the
  retained edition and explicit action; do not add another request path.
- Use [installed text-step appearance](../../../tests/e2e/text-step-appearance.ts#L21-L73) and the
  existing [native Russian ready capture](../../../tests/e2e/russian-design-reading.ts#L195-L226) on
  the authorized stand. Compare actual content bounds, code scrollport and stable pane, keeping the
  visible lower material and Next in the capture. A geometry or typography failure belongs to
  `lesson-styles.ts`. No test of third-party syntax generation or speculative vendor limits.

## Acceptance criteria

- [ ] The material title and subtitle lead with a centered hierarchy; the lesson name stays subordinate and Russian body and code remain readable without unintended blank space.
- [ ] At 1440 prose and code occupy the same centered reading column with and without the adjacent outline. Prose retains a line-length limit; code/tables can extend within the column, and long code scrolls locally without shifting or widening the pane.
- [ ] Safe native rendering, code copy/fallback, pinned source attribution and the lower theory and Primary «Следующий шаг» area remain available; no edit, run, mark or quote action is introduced.
- [ ] Same-step reread and outline-only error retain the same confirmed material and Next; a new edition is offered without moving either, and new-target loading/Retry stays in its existing region.
