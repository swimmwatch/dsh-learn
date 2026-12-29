# 03: Restore the centered reading column

**What to build:** Give the learner a readable material hierarchy in a single centered column,
with bounded prose, local code overflow, intact attribution and an accessible Next area.

**Blocked by:** [01 — Restore the lesson strip and current marker](01-restore-lesson-strip.md)
(shared lesson stylesheet and installed text-step appearance assertions).

**Status:** resolved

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
| S4, D4, C-14: leading title and subtitle; subordinate lesson name; later section headings remain in flow | [Reading styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L131-L147) style the opening headings by position, without rewriting Markdown. See the correction below for the precise boundary. | [Mounted material](../../../tests/client/step-material.test.tsx#L145-L203) checks levels, order and computed alignment (including the later heading). [Installed column](../../../tests/e2e/text-step-appearance.ts#L21-L59) adds centering and title/lesson size comparison; not run in this review pass. |
| S4, D4, DESIGN typography: readable Russian prose/code and no unintended gap | [Reading styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L99-L155) use the host faces and font-size delta, with a tighter subtitle/fence inset. | Exact originals versus pre-03 baseline below. [Installed column](../../../tests/e2e/text-step-appearance.ts#L21-L59) checks prose/code sizes; actual density through Next and the Russian subtitle still need the ready pairs. |
| STEP-33, S5, D4, C-14: one centered column at 1440 beside and hidden; bounded prose but space for tables and code | [Reading styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L95-L130) cap the ready column relative to its pane and put the narrower measure on prose, not on tables or fences. | [Installed column](../../../tests/e2e/text-step-appearance.ts#L21-L59) checks aligned leading edges, center and bounded measure; [both layouts](../../../tests/e2e/text-step-appearance.ts#L294-L312) check equal code widths. Mounted material retains a real table; installed bounds (including table appearance) remain unverified. |
| STEP-11, S5, C-04: no wrap/widening of the pane while a long fence scrolls | [Reading styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L148-L155) retain the native nonwrapping code viewport. | [Mounted material](../../../tests/client/step-material.test.tsx#L210-L222) checks preformatted code; [installed viewport](../../../tests/e2e/text-step-appearance.ts#L93-L131) scrolls a deliberately widened example at 300 and checks stationary prose and pane; not run in this review pass. |
| STEP-07, D4, C-14: native heading/body/list/quote/table/inline-code semantics, inert literal markup and protected links | [Step body](../../../packages/learn/src/client/reading/step-material.tsx#L145-L165) still delegates without replacing [SafeMarkdown](../../../packages/learn/src/client/reading/safe-markdown.tsx#L18-L51); About is unaffected. | [Mounted material](../../../tests/client/step-material.test.tsx#L188-L235) checks semantic tags and DOM order, the safe external link and its programmatic focusability, inert HTML, non-HTTP destinations and absence of automatic media loads. It does not check keyboard traversal or focus paint. |
| STEP-32, C-04: native code, no editor/runner, plain fallback, copy and localized confirmation | [Step body](../../../packages/learn/src/client/reading/step-material.tsx#L136-L151) still sets native localized copy labels. | [Mounted material](../../../tests/client/step-material.test.tsx#L210-L259) retains known/absent/unknown fence text and verifies exact indented plain text and «Скопировано» at the clipboard seam; no vendor syntax test. Installed copy states remain to see. |
| D4, C-14/C-07: block-level model attribution; pinned source used/earlier/unavailable, protected access, focus returns to chip | [Step body](../../../packages/learn/src/client/reading/step-material.tsx#L145-L165) and source dialog are unchanged. | [Mounted material](../../../tests/client/step-material.test.tsx#L237-L261) checks attribution placement; [mounted source](../../../tests/client/step-source-image.test.tsx#L204-L240) checks exact pinned request and return focus, and [unavailable chip](../../../tests/client/step-source-image.test.tsx#L757-L803) stays inert. Source appearance not newly witnessed. |
| STEP-34, D4, full-height ready/error originals: lower theory, consistently spaced Primary Next and no mark/quote action | [ReadyStep](../../../packages/learn/src/client/reading/step-material.tsx#L233-L263) and [Next styling](../../../packages/learn/src/client/reading/lesson-styles.ts#L190-L201) unchanged; Next follows the material inside the same column. | [Mounted material](../../../tests/client/step-material.test.tsx#L236-L261) checks DOM order and axe, not visual placement. [Mounted Next](../../../tests/client/step-material.test.tsx#L428-L481) observes programmatic focus, skip description and next/back intent. [Installed keyboard](../../../tests/e2e/text-step-appearance.ts#L314-L320) sends Tab from the last source chip and checks Next, contrast and axe; not run in this review pass. |
| D3 and reread contract: retained material/Next, same-edition navigation, explicit new presentation/version, no rollback from late response | [ReadyStep](../../../packages/learn/src/client/reading/step-material.tsx#L205-L263) and the existing read owners unchanged. | [Mounted offers](../../../tests/client/step-material.test.tsx#L552-L609) preserve material, Next node and focus until explicit change; [late replacement](../../../tests/client/step-window.test.tsx#L519-L560) and [exact marker](../../../tests/client/step-window.test.tsx#L562-L623) check order and stale delivery. Browser position through an edition offer is still unverified. |
| D3: exact new target, quick/long loading, local Retry; outline-only failure keeps confirmed material and retries outline only | [StepMaterial](../../../packages/learn/src/client/reading/step-material.tsx#L289-L315), [unsettled styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L96-L110) and navigation unchanged. | [Mounted local load/Retry](../../../tests/client/step-material.test.tsx#L368-L425), [long material wait](../../../tests/client/step-material.test.tsx#L757-L800), [retained outline retry](../../../tests/client/step-material.test.tsx#L729-L754), and [exact Next retry](../../../tests/client/step-window.test.tsx#L265-L322). The 1440 outline-only error retained the lower action in the baseline; candidate pair still needed. |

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

### Group 2 review correction — 2026-12-29 UTC

| Finding and cited rule | Owner and behavior | Smallest observable evidence |
| --- | --- | --- |
| Major Spec / minor Standards — D4, S4, STEP-07 and TEXT-STEP opening hierarchy | The retained 640 and both 1440 ready [boards](../map.md#text-step-originals) distinguish the centered title/subtitle from the later left-aligned section. The [exact Russian fixture](../../../tests/fixtures/sample-course/russian-reading-data.ts#L91-L96) represents that pair as H1/H2. [Material CSS](../../../packages/learn/src/client/reading/lesson-styles.ts#L131-L147) also allows H2/H3: only the opening H1 or H2 of the first material block when it is text, and its immediately adjacent next-lower heading. [TextBlockView](../../../packages/learn/src/host/types.ts#L83-L89) has no subtitle role, so an ordinary heading pair in the same opening position is indistinguishable and receives the same visual treatment. No cross-block inference, semantic promotion, or markup/DTO change. | [Mounted H1/H2](../../../tests/client/step-material.test.tsx#L145-L196), [H2/H3](../../../tests/client/step-material.test.tsx#L264-L284) and [no subtitle / body and separate block controls](../../../tests/client/step-material.test.tsx#L287-L316) assert native heading levels and computed alignment independently of the CSS selector. Exact typography and density are still browser evidence. |
| Minor Spec — D4, STEP-33, C-14 and C-04 list prose and wide children | [Material CSS](../../../packages/learn/src/client/reading/lesson-styles.ts#L123-L130) preserves the existing whole-list measure for lists without wide content. In a wider list, prose-only items get the measure directly; loose-list paragraphs stay bounded even inside an item with a wide child. The list/item hosting a fence or table is not capped. Native compact inline text in the **same item** as a fence has no independent paragraph box: CSS cannot measure or cap that text separately here without also narrowing the wide container or changing the rendered structure. | [Compact list with fence](../../../tests/client/step-material.test.tsx#L319-L339) checks the computed cap on its prose item, uncapped fence item and preserved nonwrapping pre. [Loose list with table](../../../tests/client/step-material.test.tsx#L342-L365) checks bounded paragraph and an uncapped table item. Neither measures real line boxes or actual table overflow. |
| Minor Spec / evidence accuracy — STEP-11/34, S5 and installed reading geometry | [Installed mixed-language sample](../../../tests/fixtures/sample-course/reading-fixture.ts#L108-L124) is H2 without a subtitle. The owned [appearance assertions](../../../tests/e2e/text-step-appearance.ts#L21-L131) check its actual heading level, title/lesson/prose size and order, centered width beside and hidden, and aligned lower theory/Next geometry. At 300 the deliberately enlarged fence must have positive intrinsic overflow, actually scroll, and leave horizontal bounds and enclosing scroll offsets unchanged. | The existing [appearance entry](../../../tests/e2e/text-step-appearance.ts#L5-L13) selects the mixed sample only. The exact Russian capture uses the separate [ready entry](../../../tests/e2e/russian-design-reading.ts#L499-L511), so the new appearance assertions do not pass through it. No changes to that entry, its registry, the fixture, the stand or the shared reading code. Type/lint checks do not prove pixels; programmatic focus and DOM order do not prove keyboard traversal or visual layout. |

**Final witnessed evidence still needed (coordinator).** On the authorized integrated build, use the
unchanged Russian full-height ready captures at 300/480/640, both 1440 outline layouts and the 1440
outline-only error, with the exact IDs in the [board map](../map.md#text-step-originals). Witness the
centered «Зачем нужна асинхронность» and «Пока одна операция ждёт, другая может работать», the retained
«Проверьте понимание» section, measured title/prose/code widths and positions at narrow and wide sizes,
local scrolling for genuinely overlong code with a stationary pane, and the theory and Primary
«Следующий шаг» spacing, visibility and keyboard focus. Mixed-sample Playwright checks are also unrun
in this pass. No browser, Penpot, stand or aggregate was run; the 12-board gate remains unchanged.

**Correction receipts.** Review starting point `e6651a3b130831d95fd5bdf34391b97c2127b209`; applicable
`origin/main` `42d3c50653cdda8dabb4706650019987d09f81bd`. The review worktree holds separate `.command`,
`.head`, `.base`, `.stdout`, `.stderr`, `.exit` and working-tree patch receipts (where applicable) in
its ignored `.local/task-runs/dsh-learn-roadmap-82/g2-correction/`.

| Receipts | Exact command and scope | Head / result |
| --- | --- | --- |
| `codegraph-init`, `frozen-install`, `prerequisite-build` | `codegraph init . </dev/null`; `pnpm install --frozen-lockfile`; `pnpm run build` (generated imports needed by the mounted test). | Review starting point; each exit 0. |
| `red-heading`, `green-heading` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx -t 'adjacent level-three subtitle'`; then same file with `-t 'adjacent level-three subtitle\|leads with centered material headings'`. | Review starting point plus recorded patches: exit 1, H3 `start` rather than `center`; exit 0, 2 passed. |
| `red-list`, `green-list`, `green-list-rerun` | Same mounted file with `-t 'bounds compact list prose'`; then `-t 'centers a title without\|bounds compact list prose'`; then `-t 'centers a title without\|bounds compact list prose\|bounds loose list paragraphs'`. | Review starting point plus patches: exit 1, the prose item had no cap; exit 1, computed `704px` rather than the test's literal `88ch`; corrected assertion checks a bounded measure, exit 0, 3 passed. |
| `final-types` and `final-*` | First committed pass: scoped mounted tests, both TS projects, scoped ESLint/Prettier, diff and commit message checks. | `164550bf7ede0b9c0038e460347fd707fca3fa50`: root TypeScript exit 2 (`Math.max` received possibly undefined sizes); others exit 0. Used a fixed `Promise.all` tuple and reran. The first window filter selected one related case; `final-window-selected` used the three intended cases and passed (exit 0). |
| `corrected-client`, `corrected-window` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx tests/client/step-source-image.test.tsx tests/client/lesson-frame.test.tsx`; then same project, `tests/client/step-window.test.tsx -t 'Next revalidates published order\|an accepted replacement supersedes\|lesson and marker selection read exactly'`. | `6603accd86307869cc33319520791ee83c584905`: exits 0, 49/49 and 3/3 selected. |
| `corrected-types`, `corrected-client-types`, `corrected-lint`, `corrected-format`, `corrected-whitespace`, `corrected-commitlint` | `pnpm exec tsc -p tsconfig.json`; `pnpm exec tsc -p tsconfig.client.json`; `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check` on the three owned TS/TSX files; `git diff --check e6651a3b130831d95fd5bdf34391b97c2127b209..HEAD`; `pnpm run lint:commit` on the corrected commit's message. | Same corrected code head, all exits 0. |

### Integrated review — 2026-12-29 UTC

- Standards and Spec reviewed `ab58b7a...e6651a3` independently, then rechecked only their findings on
  `cee091824b35bd8ac4b5c02eb7e251f0f2d752a2`. Standards closed both minor findings. Spec closed the
  major opening hierarchy and minor list-measure findings; the exact Russian installed appearance
  witness remains deferred to final product acceptance. No open critical or major finding.
- The coordinator verified the integrated tree matches the correction branch and its code/tests
  match the focused candidate `6603accd86307869cc33319520791ee83c584905`. Retained receipts:
  `.local/task-runs/dsh-learn-roadmap-82/g2-focused/` in the Task worktree. No Group 1 read, image or
  outline behavior changed. No stand restart, guard experiment, or review of current narrow outline
  variants. The 16 Group 1 observations remain pre-03 evidence only.

- 2026-12-29 — Resolved with group 2. One locked `pnpm run check` on
  `d5a1a30c7ce54510cf1b5c7eb2f6dae6f9cae9ae`, based on `42d3c50653cdda8dabb4706650019987d09f81bd`,
  exited 0: 2,590 Node/client tests passed, three skipped; 141 offline stand tests passed. Command and
  split receipt: `.local/task-runs/dsh-learn-roadmap-82/g2-aggregate-d5a1a30/`. Group 2 did not run
  the installed browser checks. The exact Russian title/subtitle, column geometry and lower Next
  still need the authorized final product check. The 12-board evidence gate remains unchanged.

### Final review correction — 2026-12-29 UTC

| Rule / finding | Owner and witness |
| --- | --- |
| D3 / NAV-30 / design transitions: a different step uses the same material region while held or refused | [Material CSS](../../../packages/learn/src/client/reading/lesson-styles.ts#L95-L107) now sizes and pads the same centered outer region in every state. Only the unsettled minimum height remains conditional. The existing card, Retry, skeleton, frame and read lifecycle are unchanged. The [mounted regression](../../../tests/client/step-material.test.tsx#L367-L391) checks the same node and applied column styles from pending through refusal and recovery; it does not measure rendered boxes. |
| D3–D4 / S4–S5: no geometry jump at 1440 beside or hidden | The [Russian capture check](../../../tests/e2e/russian-design-reading.ts#L750-L800) compares the actual pane-relative position, material width and insets of the existing matched ready, held and typed refusal cases separately per layout. It uses the original readiness checks, records each board's measurements before screenshot resizing and adds no resize or request. Material height can vary with its content. This check is implemented and type-checked, not run against the installed panel. |
| STEP-33 / C-14: remaining compact-list limitation | A tight item containing both bare text and a fence has no independent paragraph box to cap. The [existing rule](../../../packages/learn/src/client/reading/lesson-styles.ts#L120-L127) keeps that wide child usable, and still caps prose-only items and loose paragraphs. No shared SafeMarkdown/SDK rewrite or markup change is in scope. |

**Receipts.** Local correction starts at `dd2bbd2fa3a873c93dcf39c3073546b1c8eb61a8`, with
`origin/main` at `42d3c50653cdda8dabb4706650019987d09f81bd`. Checked code head:
`4de8e9b742222d4e8a1e9fdfb3af2bd38b2c34c1`. The ignored
`.local/task-runs/dsh-learn-roadmap-82/final-correction/` in `review-dsh-learn-roadmap-82-final`
retains separate `.command`, `.head`, `.base`, `.stdout`, `.stderr`, `.exit` and, for working-tree
checks, `.inputs.diff` receipts. Commands using `<owned files>` check `lesson-styles.ts`,
`step-material.test.tsx` and `russian-design-reading.ts` only.

| Receipt | Command / checked input | Actual exit / result |
| --- | --- | --- |
| `index`, `install`, `build` | `codegraph init . </dev/null`; `pnpm install --frozen-lockfile`; `pnpm run build` at the starting head | Each 0; build produced the local imports needed by the mounted checks and was not installed. |
| `mounted-red`, `mounted-red-rerun`, `mounted-green` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx -t 'keeps the centered material region'` at the starting head with recorded patches | 1 initially (the test did not await Retry dispatch); 1 after correcting the test (pending `content-box`, no width cap or auto margins vs ready); 0 after the material CSS fix (one selected test passed). |
| `eslint-first`, `format-first`, `format-write` | Scoped ESLint with `--max-warnings 0` and `pnpm exec prettier --check <owned files>` on the starting head plus patch; then Prettier `--write` on `russian-design-reading.ts` only | 1 (two unnecessary optional chains), 1 (format), 0 (formatting edit). |
| `scoped-eslint` and `scoped-*` | First committed check on `970e20f3900615d439886f207370588117ee8764` | ESLint 1 (missing JSDoc properties); client, types, format and code diff each 0. Added only the missing property documentation before rerunning. |
| `final-client`, `final-types` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx tests/client/lesson-frame.test.tsx`; `pnpm run typecheck` on the checked code head | Both 0; 30/30 mounted tests, type coverage 99.79% / 100.00%. |
| `final-eslint`, `final-format`, `final-code-diff`, `task-merge` | `pnpm exec eslint --max-warnings 0 <owned files>`; `pnpm exec prettier --check <owned files>`; `git diff --check dd2bbd2fa3a873c93dcf39c3073546b1c8eb61a8..HEAD`; `git merge --no-edit task-dsh-learn-roadmap-82` into the correction branch only | Each 0; the local merge reported `Already up to date`. |

The coordinator's authorized final witness still needs the Russian installed geometry and hierarchy
checks and the separate [open witnesses](04-restore-ready-outline.md#final-review-correction--2026-12-29-utc).
No browser, stand, reconciliation, Penpot, aggregate, push or PR was run in this correction.

### Product correction: Majors A and B — 2026-12-29 UTC

| Affected rule | Owner and smallest witness |
| --- | --- |
| A — D1/D3/D4 and S4–S5: stable reading column start through ready, held and refused | [Lesson-only width and gutter](../../../packages/learn/src/client/reading/lesson-styles.ts#L87-L114) preserve the existing material dimensions and beside styling. See [Ticket 01](01-restore-lesson-strip.md#product-correction-major-a--2026-12-29-utc) for the title and metrics. The [retained mounted material region case](../../../tests/client/step-material.test.tsx#L367-L391) checks a stable node and applied styles; the [Russian geometry recorder](../../../tests/e2e/russian-design-reading.ts#L755-L813) adds the actual alignment check, not run here. |
| B — D3/D6 and design composition: material refusal is open on its own surface, with a circled exclamation and a separate title, explanation and soft Retry | [Material refusal](../../../packages/learn/src/client/reading/step-material.tsx#L42-L82) selects the pinned public SDK `IconWarningOutlineMedium` at `0.3.0-rc.4`, verified in the `./client` declarations and matching circled-exclamation artwork. The redundant icon is hidden from assistive technology; the alert title and hint are unchanged. [Local CSS](../../../packages/learn/src/client/reading/lesson-styles.ts#L114-L129) removes the card fill, gives wrapped heading lines a common start, and restores text and action spacing. Existing outline/ghost DSH buttons are unchanged. The [mounted refusal and Retry](../../../tests/client/step-material.test.tsx#L393-L460) checks the requested message, hidden icon choice, axe, exact read and Back. The [existing Russian refused cells](../../../tests/e2e/russian-design-reading.ts#L924-L1018) now check the open surface, heading wrap and indentation, geometry, exact Russian copy and both actions at the four widths, including both wide layouts; not executed here. |
| D3 and read errors: preserve the addressed read, restore program focus on Back, refuse Retry for diagnosis and unprepared targets, and leave the outline and ready/edition/Next behavior alone | [Mounted diagnostic and preparation refusals](../../../tests/client/step-material.test.tsx#L647-L698), [exact marker failure and recovery](../../../tests/client/step-window.test.tsx#L625-L725) and the existing mounted edition, image/source and outline recovery cases passed. No state/wire, route, shared style, outline or ready-material branch changed. |

Before edits, opened the retained matching originals/product PNGs from the independent visual report:
hidden 1440 ready `56dfeee2-bda7-806c-8008-f105dc7728ee`, held `bb65c48f-7d07-8089-8008-f30e1f6038e7`,
refused `56dfeee2-bda7-806c-8008-f105dc774eba`; beside held `bb65c48f-7d07-8089-8008-f30e14cb564a`
and refused `56dfeee2-bda7-806c-8008-f105dc7727fd`; narrow errors `cce83b1c-a731-8066-8008-f1042ed63c64`,
`6355b972-e08b-8059-8008-f104ef8795a5`, `6355b972-e08b-8059-8008-f1051e895be4`. These are
pre-correction evidence, not acceptance. The reference omits Back, but the existing contract keeps it.

**Focused receipts.** Worktree `review-dsh-learn-roadmap-82-product`, initial head
`1fa3f37931b7a0ae89392c7cf6d13776c7641195`, applicable `origin/main`
`42d3c50653cdda8dabb4706650019987d09f81bd`, checked code `182040798f74341a009b88ec857a643259307880`.
Under `.local/task-runs/dsh-learn-roadmap-82/product-correction/` each receipt has `.meta` (head, base,
command and actual exit), separate `.stdout` and `.stderr`, and `.inputs.diff` for working patches.
Scoped files are `lesson-styles.ts`, `step-material.tsx`, `step-material.test.tsx` and
`russian-design-reading.ts`; commands use the worker pnpm and DSH binaries on `PATH`.

| Receipts | Exact command and result |
| --- | --- |
| `codegraph-01`, `install-01`, `build-01` | `codegraph init . </dev/null`, `pnpm install --frozen-lockfile --offline`, `pnpm run build`: each exit 0 at the initial head. Build prepared mounted imports only. |
| `error-red-01`, `error-green-01` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx -t 'material loading preserves lesson controls'` at the initial head with recorded patches: exit 1 (missing circled-exclamation icon), then exit 0 (one test passed). No browser red/green was authorized. |
| `types-01`, `prettier-01`, `prettier-write-01` | `pnpm run typecheck` exit 2 (a Playwright-only option in the mounted assertion); `pnpm exec prettier --check <scoped files>` exit 1 (reading helper formatting); `pnpm exec prettier --write tests/e2e/russian-design-reading.ts` exit 0. Both first failures were corrected before the final head. |
| `mounted-01`, `mounted-02` | `pnpm exec vitest run --project client tests/client/step-material.test.tsx tests/client/lesson-frame.test.tsx tests/client/step-source-image.test.tsx tests/client/step-window.test.tsx`: exit 0 and 76 passed on each, first working patch and final code head. |
| `types-02`, `eslint-02`, `prettier-02`, `whitespace-code-01`, `commitlint-code-01` | `pnpm run typecheck` (99.79% / 100%); `pnpm exec eslint --max-warnings 0 <scoped files>`; `pnpm exec prettier --check <scoped files>`; `git diff --check 1fa3f37931b7a0ae89392c7cf6d13776c7641195..HEAD`; `git log -1 --format=%B HEAD \| pnpm run lint:commit`: each exit 0 on the checked code. |
| `browser-list-02` | `DSH_LEARN_STEP6_CONTINUE_READING=russian-design-batch pnpm exec playwright test --list --grep 'outline and material'`: exit 0, one test listed, no browser execution. |

The coordinator and same reviewer still need the authorized installed A/B recheck: compare the
updated PNG pairs, run the new geometry checks, and observe theme contrast and Retry/Back interaction.
No stand, browser execution, Penpot, aggregate or network work was performed in this correction.
The separate 12 current narrow outline structures and raster comparisons remain outstanding.
