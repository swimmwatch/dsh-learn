# 02: Restore program hierarchy and read states

**What to build:** A learner scanning the program can distinguish modules, lesson numbers and results, open any available prepared lesson, and keep the program context if the structure is waiting or its read fails. This slice owns the program heading, structure and content; the course identity and return rail are left to 03.

**Blocked by:** None within DSL-81 (can start immediately; DSL-79 is merged).

**Status:** ready-for-agent

## Input sections

- [Spec stories 9–18](../spec.md#L25-L34), [D3–D5](../spec.md#L49-L62), [program capture and test scope](../spec.md#L100-L102), and [Task P1/P3/P4 and state criteria](../../dsh-learn-roadmap/issues/81-polish-about-program.md#L72-L74).
- [NAV structure/access and diagnostic exception](../../../docs/business-logic/library-and-navigation.md#L253-L268), [NAV-46/50](../../../docs/business-logic/library-and-navigation.md#L296-L297), [Program states](../../../docs/business-logic/library-and-navigation.md#L305-L313), [getProgram request/response and errors](../../../docs/contracts/reading.md#L388-L428) and [DSL-07 preparation decisions](../../dsh-learn-roadmap/issues/07-course-program.md#L160-L163). [Fixture and Program visual facts](../../dsh-learn-roadmap/issues/81-polish-about-program.md#L90-L92).
- [DESIGN navigation and progress](../../../DESIGN.md#L344-L350), [design acceptance: comparison and interactions](../../../docs/agents/design-acceptance.md#L7-L31) and [What to test](../../../AGENTS.md#L68-L76).

## Screen states and boards

`NAV-PROGRAM` ready: `01 Normal / Sidebar {w} / 02 syllabus / Full content` at 300/480/640 and `01 Normal / S2 — Программа курса / Full content` at 1440. `NAV-LOAD` is `Loading / syllabus / {w} / page1`; `NAV-ERROR` is `02 Errors / Error / syllabus / load / {w} / Full content`. The lesson outline variants in those groups are not part of this slice.

| Pane width | Ready | Pending | Program load error |
| --- | --- | --- | --- |
| 300 | `cce83b1c-a731-8066-8008-f1042ed63cac` | `f66d7d1d-7e5f-802a-8008-f3092c1dc11d` | `cce83b1c-a731-8066-8008-f1042ed63d5e` |
| 480 | `6355b972-e08b-8059-8008-f104ef8795ed` | `f66d7d1d-7e5f-802a-8008-f30a345d7c73` | `6355b972-e08b-8059-8008-f104ef87969f` |
| 640 | `6355b972-e08b-8059-8008-f1051e895c2c` | `f66d7d1d-7e5f-802a-8008-f30af4742a3a` | `6355b972-e08b-8059-8008-f1051e895cde` (2295 only) |
| 1440 | `56dfeee2-bda7-806c-8008-f105dc774f0a` | `bb65c48f-7d07-8089-8008-f30e2987e6ec` | `56dfeee2-bda7-806c-8008-f105dc775049` (2295 only) |

- Read `.local/task-runs/dsh-learn-roadmap-81/design/<board ID>.png` from the owning Task worktree; the two error references marked 2295 use `<board ID>.rev2295.png` and do not close [the final live PNG debt](../map.md#board-files-and-comparison-scope). No export or fresh-image claim in implementation handoff.
- Narrow program: measured breathing room from metrics to «Программа курса» to the first module. Wide: first module close to the title separator. Use one solid number tile per lesson, a wrapping label and separately legible module and lesson metrics. The partial load keeps the matching context; only the missing structure waits or shows its error. `C-11` `e24280e9-9035-8039-8008-eaad0591e88d` and `C-02` `e24280e9-9035-8039-8008-ea7c612156f9`, in the same design directory, establish wrapping and row modality, not an outline or breadcrumbs.

## Expected changes

- Program [page](../../../packages/learn/src/client/reading/program-page.tsx#L48-L138) and [styles](../../../packages/learn/src/client/reading/program-style.ts#L7-L88): structure, rows, number treatment and regional read appearance. Preserve the course header/rail element and return contract for 03. [Program mounted tests](../../../tests/client/program-page.test.tsx#L217-L309) only if existing assertions do not cover the changed user outcome.
- For addressed Program load-error pairs, extend only the [About/Program capture owner](../../../tests/e2e/russian-design-about-program.ts#L22-L101), its [supplemental registry](../../../tests/e2e/russian-design-cells.ts#L688-L727) entries and the [existing phase dispatch](../../../tests/e2e/stand.spec.ts#L2389-L2404) for those IDs. Distinguish the About Retry follow-up from the Program failure family so the latter cannot invoke the former. Reuse the [exact typed read refusal and cleanup](../../../tests/e2e/russian-reading-route.ts#L161-L220) unchanged. Register 300/480 from their verified native digests; use the two other exact addresses in the plan and admit their digest-backed capture entries only when the live PNGs are verified. No changes to the earlier 98-board selection, default captures or other families. Up to six changed files, about 220–280 lines.

## Acceptance criteria

- [ ] Each visible program lesson has one solid accent number with readable digits, a wrapping title and the existing step/point figures. At 300/480/640 px provide the reference spacing before and after the program heading; at 1440 the first module sits close to its separator.
- [ ] Module/lesson order, module weights/maxima and lesson access are unchanged. An available prepared lesson opens on its first step even if earlier work is incomplete. Diagnostic restriction stays intact. Unprepared modules show their weight, maximum, caption and existing chat hint without lesson rows or a preparation action.
- [ ] Short first read does not flash; a long unseen structure uses one regional skeleton. On transient error keep the correct known course and metrics, show the error and Retry in the structure region rather than empty content, and retry the same course. A reread keeps confirmed structure; removed/damaged/newer outcomes do not gain an invalid retry.
- [ ] Owned lesson rows respond visibly to hover and press without reflow. Keyboard focus remains visible; actual pointer input does not leave an intrusive ring. Check meaningful contrast and axe on the scoped candidate, not by retesting the SDK.
- [ ] The existing scoped capture can distinguish and compare the four exact Program load errors without invoking the About Retry or an outline scenario. 640/1440 remain explicitly pending for final design comparison until both verified fresh PNGs exist; no historical image earns a final pass.

## Verification plan

| Obligation | Smallest owned witness |
| --- | --- |
| Content, availability and exact Retry (criteria 1–3) | Reuse [ordered lessons and diagnostic rules](../../../tests/client/program-page.test.tsx#L217-L281), [transient and nonretryable outcomes](../../../tests/client/program-page.test.tsx#L284-L350) and the [confirmed refresh witness](../../../tests/client/program-refresh.test.tsx#L702-L760). If a changed projection in the view fails, inspect `program-page.tsx`; leave `window.ts` and fixtures unchanged. Reuse existing mounted first-step and Retry assertions, not a second RPC test. |
| Rendered row hierarchy/modality (criteria 1, 4) | `program-style.ts` owns the affected behavior; the ordinary prepared Program path and same-state comparison observe tiles, spacing, wraps and real pointer/keyboard. Preserve separate metrics; use the shared measurements when proven on the candidate instead of a second geometry test. |
| Error captures (criterion 5) | The [family verifier/capture loop](../../../tests/e2e/russian-design-about-program.ts#L581-L655) owns the exact address and localized error; reuse it for matching context, not-empty state and available Retry, then the four widths of the same state. At most one representative real retry/settlement observation for this path; the mounted check already proves the exact retry address. No new fixture fault mechanism and no new stand start by the implementer. |
