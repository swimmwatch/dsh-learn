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

## Comments

### Implementer self-check — 2026-12-29 UTC

| Rule / state | Owner and behavior | Smallest observable evidence |
| --- | --- | --- |
| S4, D4, C-14: leading title and subtitle; subordinate lesson name; ordinary section headings remain in flow | [Reading styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L119-L141) style the opening headings only, without rewriting Markdown. | [Mounted material](../../../tests/client/step-material.test.tsx#L145-L203) checks levels, order and alignment (including the later heading). [Installed column](../../../tests/e2e/text-step-appearance.ts#L15-L46) adds centering and title/lesson size comparison; not run on this head. |
| S4, D4, DESIGN typography: readable Russian prose/code and no unintended gap | [Reading styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L99-L148) use the host faces and font-size delta, with a tighter subtitle/fence inset. | Exact originals versus pre-03 baseline below. [Installed column](../../../tests/e2e/text-step-appearance.ts#L15-L46) checks prose/code sizes; actual density through Next and the Russian subtitle still need the ready pairs. |
| STEP-33, S5, D4, C-14: one centered column at 1440 beside and hidden; bounded prose but space for tables and code | [Reading styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L95-L125) cap the ready column relative to its pane and put the narrower measure on prose, not on tables or fences. | [Installed column](../../../tests/e2e/text-step-appearance.ts#L15-L46) checks aligned leading edges, center and bounded measure; [both layouts](../../../tests/e2e/text-step-appearance.ts#L272-L290) check equal code widths. Mounted material retains a real table; installed bounds (including table appearance) remain unverified. |
| STEP-11, S5, C-04: no wrap/widening of the pane while a long fence scrolls | [Reading styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L142-L149) retain the native nonwrapping code viewport. | [Mounted material](../../../tests/client/step-material.test.tsx#L210-L222) checks preformatted code; [installed viewport](../../../tests/e2e/text-step-appearance.ts#L81-L112) scrolls a deliberately widened example at 300 and checks stationary prose and pane; not run on this head. |
| STEP-07, D4, C-14: native heading/body/list/quote/table/inline-code semantics, inert literal markup and protected links | [Step body](../../../packages/learn/src/client/reading/step-material.tsx#L145-L165) still delegates without replacing [SafeMarkdown](../../../packages/learn/src/client/reading/safe-markdown.tsx#L18-L51); About is unaffected. | [Mounted material](../../../tests/client/step-material.test.tsx#L188-L235) checks semantic tags and order, safe external link/keyboard focus, inert HTML, non-HTTP destinations and automatic media loads. |
| STEP-32, C-04: native code, no editor/runner, plain fallback, copy and localized confirmation | [Step body](../../../packages/learn/src/client/reading/step-material.tsx#L136-L151) still sets native localized copy labels. | [Mounted material](../../../tests/client/step-material.test.tsx#L210-L259) retains known/absent/unknown fence text and verifies exact indented plain text and «Скопировано» at the clipboard seam; no vendor syntax test. Installed copy states remain to see. |
| D4, C-14/C-07: block-level model attribution; pinned source used/earlier/unavailable, protected access, focus returns to chip | [Step body](../../../packages/learn/src/client/reading/step-material.tsx#L145-L165) and source dialog are unchanged. | [Mounted material](../../../tests/client/step-material.test.tsx#L237-L261) checks attribution placement; [mounted source](../../../tests/client/step-source-image.test.tsx#L204-L240) checks exact pinned request and return focus, and [unavailable chip](../../../tests/client/step-source-image.test.tsx#L757-L803) stays inert. Source appearance not newly witnessed. |
| STEP-34, D4, full-height ready/error originals: lower theory, consistently spaced Primary Next and no mark/quote action | [ReadyStep](../../../packages/learn/src/client/reading/step-material.tsx#L233-L263) and [Next styling](../../../packages/learn/src/client/reading/lesson-styles.ts#L184-L195) unchanged; Next follows the material inside the same column. | [Mounted material](../../../tests/client/step-material.test.tsx#L236-L261) checks visible order and axe. [Mounted Next](../../../tests/client/step-material.test.tsx#L324-L377) observes focus, skip description, and next/back intent. [Installed keyboard](../../../tests/e2e/text-step-appearance.ts#L292-L298) follows a source with Tab and checks Next, contrast and axe; not run on this head. |
| D3 and reread contract: retained material/Next, same-edition navigation, explicit new presentation/version, no rollback from late response | [ReadyStep](../../../packages/learn/src/client/reading/step-material.tsx#L205-L263) and the existing read owners unchanged. | [Mounted offers](../../../tests/client/step-material.test.tsx#L448-L505) preserve material, Next node and focus until explicit change; [late replacement](../../../tests/client/step-window.test.tsx#L519-L560) and [exact marker](../../../tests/client/step-window.test.tsx#L562-L623) check order and stale delivery. Browser position through an edition offer is still unverified. |
| D3: exact new target, quick/long loading, local Retry; outline-only failure keeps confirmed material and retries outline only | [StepMaterial](../../../packages/learn/src/client/reading/step-material.tsx#L289-L315), [unsettled styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L96-L110) and navigation unchanged. | [Mounted local load/Retry](../../../tests/client/step-material.test.tsx#L264-L321), [long material wait](../../../tests/client/step-material.test.tsx#L653-L696), [retained outline retry](../../../tests/client/step-material.test.tsx#L625-L650), and [exact Next retry](../../../tests/client/step-window.test.tsx#L265-L322). The 1440 outline-only error retained the lower action in the baseline; candidate pair still needed. |

**Before editing.** Compared the six exact ready/error material pairs in [the board map](../map.md#text-step-originals): 300/480/640 ready, 1440 beside and hidden ready, and 1440 outline-only error. Originals were `design/<board ID>.png`; pre-03 product frames were `design-<board ID>.png` under `playwright-DfGi0h/stand-placeholder-Russian--1cb73--batch-outline-and-material/`. Read each through theory and Next. The baseline had leading headings at the prose start, smaller body/code, an oversized blank area to the right of short desktop prose against a much wider fence, and asymmetric composition with the outline hidden. The known error retained the lower material and Next. Opened C-04 (fenced/inline, copy, plain fallback), C-14 (headings/prose, lists, attribution; missing preview labels checked against the retained hierarchy and [DESIGN source](../../../DESIGN.md#L239-L265)), and C-07 (pinned source only). No fixture, StepImage owner, source dialog, shared Markdown, strip, navigation or shell change.

**Receipts.** Ticket integration `ab58b7aae5e4f901bd65e7e350f60860ce148abd` was already an ancestor when merged locally; applicable `origin/main`: `42d3c50653cdda8dabb4706650019987d09f81bd`. Retained locally under this worktree's ignored `.local/task-runs/dsh-learn-roadmap-82/`: each prefix has separate sanitized `.stdout`, `.stderr`, `.exit`, and `.head`; final scoped receipts also have `.command` and `.base`. Red/green working-tree changes have `.inputs.diff`.

| Prefix | Command and scope | Checked head / actual exit |
| --- | --- | --- |
| `codegraph`, `install` | `codegraph init . </dev/null`; `pnpm install --frozen-lockfile` | Integration base; both 0. Installed MarkdownText / CodeBlock source checked at pinned `0.3.0-rc.4`; Context7 returned quota exceeded. |
| `03-red`, `03-red-mounted`, `03-green-mounted` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx -t 'leads with centered material headings'` | Integration base with recorded test patch. First exit 1: generated `dsh-learn/remote` missing. `03-build-prerequisite` (`pnpm run build`) exit 0. Red rerun exit 1 (`start` instead of `center`); with the style change, exit 0. |
| `03-head-build`, `03-head-lint` | `pnpm run build`; `pnpm exec eslint --max-warnings 0` on the three changed TypeScript files | `b7694d3943c1fcefb1177e13dd34867f57b5fc6b`: build 0, lint 1 (Node guard rejected bare `navigator` in the test). Corrected to `window.navigator`; production inputs to the build did not change. |
| `03-final-client`, `03-final-window` | `pnpm exec vitest run --project client` on `step-material`, `step-source-image`, `lesson-frame`; then `step-window` limited to accepted replacement, marker selection and exact Next retry | `64692c45d7705f1f6e67471cf15b2cbd945055a5`: exits 0; 45/45 and 3/3 selected. |
| `03-final-types`, `03-final-client-types`, `03-final-lint`, `03-final-format`, `03-final-whitespace`, `03-final-commitlint` | `pnpm exec tsc -p tsconfig.json`; `pnpm exec tsc -p tsconfig.client.json`; scoped ESLint and Prettier; integration-range `git diff --check`; Conventional Commit check on stdin | Same corrected code head; all 0. |

**Deferred post-change witness — coordinator's authorized acceptance.** No stand activation, browser driver or aggregate in this ticket. Re-run the reading-only installed assertions and the unchanged Russian full-height capture at 300/480/640 ready, 1440 beside/hidden ready and the known 1440 outline-only error. Compare material hierarchy, wrapping and local scroll, attribution, theory/Next and absence of movement during retry/edition offer. Include C-04 copy/fallback, C-14 typography, C-07 pinned-source states, keyboard Next and contrast/axe in base Light, base Dark and Claude. Pre-change pairs and mounted results do not prove these pixels or transitions. The 12-board evidence gate remains untouched.
