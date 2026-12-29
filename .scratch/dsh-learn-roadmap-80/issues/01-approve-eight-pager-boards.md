# 01: Move only the pager on eight boards

**What to build:** In Courses the pager sits between search and the first course row. In «Моё обучение» it sits between «Прохожу сейчас» and the first course row, below the activity cards. The owner sees and explicitly approves the actual eight revised boards before product code starts.

**Blocked by:** None within DSL-80. Execution requires a separate authorized start and an already-authorized editor for the existing file; planning does not supply either.

**Status:** ready-for-agent

## Inputs

- [Spec D1, S15 and exact inventory](../spec.md#L30-L40) ([page/board pairs](../spec.md#L101-L110), [visual evidence](../spec.md#L119-L129)); [Task scope and criterion](../../dsh-learn-roadmap/issues/80-polish-course-library.md#L29-L36) ([criterion](../../dsh-learn-roadmap/issues/80-polish-course-library.md#L70-L72)).
- [Owner decision](../../dsh-learn-roadmap/issues/64-accept-reading.md#L89-L99), [approved position LIB-36](../../../docs/business-logic/library-and-navigation.md#L129-L135), [index limit](../../dsh-learn-roadmap/screens.md#L15-L18), [Material](../../../docs/agents/design-acceptance.md#L33-L41), and [addresses and original paths](../map.md#L17-L33).

## Screen and state addresses

Only `LIB-LIST` [`LIST-ALL-1` and `LIST-MY-1`](../map.md#lib-list-board-addresses) in **DSH Learn**. The first is `01 Normal / Courses <w> / All / Full content`; the second is `01 Normal / Sidebar <w> / 01 library / Full content` at 300/480/640, and `01 Normal / S1 — Моё обучение / Full content` at 1440. Use the exact [page IDs](../map.md#current-evidence-gate-and-paths) and these exact board IDs; save each actual original by its ID in `design/01/before/` and `design/01/after/` under the [Task evidence directory](../map.md#current-evidence-gate-and-paths).

| Page | Courses / All, page 1 | «Моё обучение», page 1 |
| --- | --- | --- |
| 03 Mobile — 300 | `cce83b1c-a731-8066-8008-f1042ed81bf4` | `cce83b1c-a731-8066-8008-f1042ed5ea7f` |
| 04 Mobile — 480 | `6355b972-e08b-8059-8008-f104ef88ada5` | `6355b972-e08b-8059-8008-f104ef876b9c` |
| 05 Panel — 640 | `6355b972-e08b-8059-8008-f1051e8ca6d6` | `6355b972-e08b-8059-8008-f1051e88aca7` |
| 06 Desktop — 1440 | `f8154918-27cf-80ee-8008-f1980f3efdee` | `56dfeee2-bda7-806c-8008-f105dc76d30c` |

## Expected changes and witness

Eight existing Penpot pager groups only: range, numbered pages and arrows moved as a group. No product, test, fixture, shared component/asset, other board or SDK files. This ticket's record holds the verified pre-edit identity, evidence paths and exact owner answer; original PNGs stay outside Git. Planning estimate: about 10–14 KB of document excerpts, no code inputs or code diff.

| Rule | Owner if it fails | Smallest sufficient witness |
| --- | --- | --- |
| D1 identity and LIB-36 placement | Exact editable board's pager group and owning layout; this ticket if its identity receipt is wrong. | Read eight live board identities, structure before/after, positions and immutable neighboring roles/labels. Inspect eight actual full 1× PNGs, not an SDK test or an image mock-up. |
| D1 approval before code | This ticket's owner gate and blocking record. | Owner's explicit reply to the eight actual post-move images correlated by ID. Record the reply and then resolve 01. No product check, aggregate or plan approval proves this criterion. |

## Acceptance criteria

- [ ] Before the first write, verify an already-authorized editor with read/edit/save/export on the existing file and all four pages; read and record **all eight** exact live page/board pairs, names, widths, present pager, list and enclosing layout. If access fails, stop and report; if mapping or the allowed move is ambiguous, stop and ask. No lookalike or permission change.
- [ ] Move only the existing pager group from below to immediately above the list on those eight boards: after search on Courses and after «Прохожу сейчас» on My Learning. No changes to other content, roles, labels, states or shared assets except displacement directly caused by the move.
- [ ] Save and read back all eight IDs and the affected subtrees. Export and inspect all eight actual 1× post-edit PNGs with real pager text and arrow glyphs. In particular resolve the 640 My Learning textless evidence by the documented export recheck, not redrawing. Record identity, dimensions, digest and actual images; an incomplete export is not a pass.
- [ ] Show the eight actual exports to the owner together. Record explicit approval of those exports and resolve 01 only after it arrives. No product code starts before both facts; silence, earlier layout authorization and approval of the spec/map do not count.
