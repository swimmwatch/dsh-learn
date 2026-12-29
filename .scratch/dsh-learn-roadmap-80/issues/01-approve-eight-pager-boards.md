# 01: Move only the pager on eight boards

**What to build:** In Courses the pager sits between search and the first course row. In «Моё обучение» it sits between «Прохожу сейчас» and the first course row, below the activity cards. The owner sees and explicitly approves the actual eight revised boards before product code starts.

**Blocked by:** None within DSL-80. Execution requires a separate authorized start and an already-authorized editor for the existing file; planning does not supply either.

**Status:** resolved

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

- [x] Read all eight exact live page/board pairs, names, widths, existing pagers, lists and enclosing layouts before the first write. The owner authorized using the first intended move to prove Edit because the API exposes no read-only permission check; the move saved and read back on the existing authenticated editor. No permission change or probe edit.
- [x] Move only the existing pager group from below to immediately above the list on those eight boards: after search on Courses and after «Прохожу сейчас» on My Learning. Preserve other content, roles, labels, states and shared assets except the direct displacement.
- [x] Save and read back all eight IDs and affected subtrees. Inspect all eight actual 1× post-edit PNGs, including visible text and arrows on My Learning at 640. Record dimensions, digest and actual images.
- [x] Record the owner's explicit approval of all eight actual revised boards after delivery of the two overview PNGs made from those originals. Resolve 01 before any product code.

## Answer

**Owner approval, 2026-12-29 11:14:28 MSK (08:14:28 UTC):** «Да, окей, хорошо, давай согласовывать». The owner confirmed all eight boards at revision 2350 and the above-list pager after receiving both overview PNGs via Library. The overviews use unmodified pixel crops from the eight actual post-edit originals, with labels outside the crops. They are delivery views, not replacement originals.

Live readback in **DSH Learn**, file `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, confirmed the [four pages and eight existing board IDs](#screen-and-state-addresses) at revision 2346. The saved revision 2350 kept all eight pager IDs and layout parents, texts, styles, sizes and sibling order other than the pager moves. Every visible list moved down 100 px; no other geometry changes were observed outside the pager and displaced rows. All eight 1× post-edit PNGs were inspected. Courses 1440 timed out before the move: no current pre-edit PNG was captured, but its original subtree and geometry were read and compared (pager `y=1442` → `y=248`; first row `y=340` after). The post-edit Courses 1440 PNG came from the native Penpot plugin `shape.export` at scale 1 after the MCP convenience exporter timed out. The shared editor was released at 10:54:39 MSK (`penpot-connect stop`, exit 0).

Evidence retained outside Git: `.local/task-runs/dsh-learn-roadmap-80/design/01/`. Each approved original below is `after/<board ID>.png` under that directory. `exports.tsv` also records the seven pre-edit PNGs and the one missing pre-edit PNG; `geometry.tsv` records all eight live comparisons. `DSL-80-Penpot-2350-PNGs.zip` retains the eight originals and both registers (SHA-256 `1c0d9e5ce6d22b9defe460ac5e243457f1d97e4de30cc73f185ccd757923658f`).

| State | Board ID / filename stem | Dimensions | Bytes | SHA-256 |
| --- | --- | --- | ---: | --- |
| Courses 300 | `cce83b1c-a731-8066-8008-f1042ed81bf4` | 300 × 2585 | 112994 | `9b9483b64ca30e2f34ea5ceb3072f4f063838b8d3305a2af97b82e7b1f213505` |
| My Learning 300 | `cce83b1c-a731-8066-8008-f1042ed5ea7f` | 300 × 1745 | 101729 | `378f36c62b27da7dc17a5193ce425a624640d7788527ae568252c25c30fee0cd` |
| Courses 480 | `6355b972-e08b-8059-8008-f104ef88ada5` | 480 × 2102 | 113540 | `316242f1c45886ce38aa2b0076740028fb6cd3837d60b2fd370305b4eec3d6ee` |
| My Learning 480 | `6355b972-e08b-8059-8008-f104ef876b9c` | 480 × 1575 | 104036 | `0ca14eb12b3cc3def470c0cbc3446b5ca913741f6ab0b893c05ec766ef167826` |
| Courses 640 | `6355b972-e08b-8059-8008-f1051e8ca6d6` | 640 × 2102 | 114776 | `f010a8a7249fcad92410b891f143311314bd3d5ef0875726bf69993b548913c7` |
| My Learning 640 | `6355b972-e08b-8059-8008-f1051e88aca7` | 640 × 1506 | 105234 | `dc5926995f4afe95ba6457872f874fa29d93554008ffa31463965d80ac6b0293` |
| Courses 1440 | `f8154918-27cf-80ee-8008-f1980f3efdee` | 1440 × 1552 | 125720 | `83ff6e70a343d1ef3247c6d65d18c03417d80cacf429c4359a129f6c3d8a9a35` |
| My Learning 1440 | `56dfeee2-bda7-806c-8008-f105dc76d30c` | 1440 × 901 | 102803 | `af1996426bf0bc7928de4b2bff4be4bc53d831a13bf91f9e8d0a26dfb418c992` |

| Library delivery file | Dimensions | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `DSL-80-Courses-overview.png` | 1220 × 899 | 74032 | `d81d49c9398d663ee08ac9c9b5e1ff2328b8853186af726a0b121cbeb25b66f3` |
| `DSL-80-My-Learning-overview.png` | 1220 × 730 | 65868 | `95365f49ee9cdb2e78145bdaa86c20f971a00788a969b1457a852ce52e7cd2b5` |

## Comments

- 2026-12-29 — G1 is approved and closed. This was design and tracker documentation only; product tests, aggregate and stand runs do not apply. G2 uses these eight approved originals and retains its separate evidence requirements for the other states.
