# Design acceptance

Decided by the owner on 2026-12-27, after the screens of milestone 1 had passed their checks and still did not look like the designs. Every Task with a `**Designs:**` line other than `none` ends its [product check](../../WORKFLOW.md#product-check) with this one: a fresh reviewer compares the running panel with the designs, uses it like a learner, and writes findings; they are corrected and checked again before the pull request.

The designs were not drawn with the components of DSH, so the panel is no copy of them. It keeps their **substance and details**; the look of a single element may differ.

## What has to match

| Group | Question |
| --- | --- |
| Composition | The same blocks in the same order and grouping? What stands on its own line, on its own surface, centred or beside something, does so here too |
| Hierarchy | Does the same thing catch the eye first? Sizes and weights of titles, text, captions and code relate as on the board; the primary action is recognisable as such |
| Details | Is every icon, marker, divider, caption, count, progress bar and button of the board there, in its place and kind? |
| Accents and states | Are the current, selected, finished, disabled, loading, empty and error states told apart as clearly as on the board? |
| Density | Seen side by side at the same width, is the air between and inside the blocks alike? |

**May differ** without a finding: the font family, colours, radii, borders and shadows of DSH and its theme; the wording of the language in use; real data; parts that a later Task builds, named with its number. **Contrast wins over the board** (owner, 2026-12-27): when a role of the theme or the 3:1 rule needs another shade, the element keeps its place, kind and emphasis. A dark strip may become another surface of the theme, but it stays a strip; an accent may get another colour, but not disappear.

**No component in the SDK** is no reason to leave a part out or to replace it by something simpler: build it by the design system of DSH, from its semantic roles, sizes and states, in the shared place of the client, once for all screens.

## Transitions and response

The reviewer clicks through the panel; screenshots alone do not show this:

- **Every control** of the changed screens: at rest, under the pointer, pressed, focused by keyboard, selected, disabled. Each change is visible, fits DSH and does not move its neighbours. After a mouse click no keyboard focus frame appears around a title or a button.
- **Every way between pages** and back, tabs, paging, search, opening and closing: nothing jumps. The frame of the page, its scroll position and the parts that both pages share keep their place while content loads; no content flashes, disappears and returns, or is pushed down by a notice.
- **Loading** that is short and loading that is long, by a delayed answer; then the error and the retry.
- **Animations**, where there are any: smooth, short, the same for the same thing, interruptible, and off with `prefers-reduced-motion`. A change that DSH itself animates is animated here too.
- **Fast use**: two quick clicks, a click during loading, back during loading, and a change of the panel's width.

A jump is proved, not described: a Playwright test takes the positions of the shared parts and the scroll position before, during and after the transition. What needs the eye is recorded as a short video or a series of frames.

## Material

- **Designs come from live Penpot.** The Light snapshots of revision 2295 are older than the file and lack states; use them to find a board quickly. A Session gets the boards of its Task once, during the preparation, into `.local/task-runs/<id>/design/<board ID>.png` and does not hold Penpot longer: all Sessions share one editor. Reading only; a design is changed only when the owner asks for it.
  1. `~/.local/bin/penpot-connect`, then the rules of the kit that the Host's `AGENTS.md` names.
  2. `export_shape` with the board ID and without `filePath`; copy the file that the answer names. **Look at each picture: the first export of a board can lack all its text.** Export it again; if the text is still missing, export its sections.
  3. Sizes, spacing, icons and roles in question are read from the board by `execute_code`.
- **The same content.** The stand shows a course with the texts, counts and states of the board, in Russian, at the widths of the boards. What the sample course lacks is added to the fixture. Without it only half of a board can be compared.
- **Pairs.** One picture per state and width with the board on the left and the panel on the right, in base Light. Base Dark and `dsh-claude-style` are looked at without a board. States that are hard to reach, such as loading and errors, are produced by the fixture, not skipped.

## Steps

1. **While building.** The implementer opens the boards before writing code and compares his own pairs before `ticket-self-check`. A part that the panel cannot show like the board is asked about then, not reported afterwards.
2. **Collect.** `simple` subagents take the pairs and videos.
3. **Review.** A fresh `reviewer`, not an author of the Task, uses the skill `penpot-design-to-code-review` for the comparison, answers the two sections above for every state, and clicks through the panel himself. The owner is not asked at the checkpoints of the skill; equal pixels, tokens and px deltas are no criteria here. The result is a table: state, board ID, what differs, severity, picture.
4. **Correct** every critical and major finding, and the minor ones in the files that are touched.
5. **Check again**, the same reviewer: his findings and everything the corrections touched. Repeat until no critical or major finding is open; after `stuck.attempts` rounds: [Stuck runs](../../WORKFLOW.md#stuck-runs).
6. **Record** the table and the paths of the pairs in the outcome entry. Dot looks at the pairs itself and names in its report to the owner what still differs, in plain words.

| Severity | Meaning |
| --- | --- |
| Critical | A state, control or content of the board is missing or cannot be used |
| Major | Composition, hierarchy, an accent or a detail is lost; a transition jumps or flashes; a control does not respond visibly |
| Minor | A learner would not notice it without the board beside it |

A difference that was found and only written down is not accepted. Only the owner accepts a critical or major one, and the entry quotes him.
