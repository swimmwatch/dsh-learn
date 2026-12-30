# 05: Audit the native launcher and open Learn tab

**What to build:** Evidence that the learner can find and operate the approved Learn entry and
open tab with a clear name and visible focus inside Better Sidebar.

**Blocked by:** None (can start immediately after Dot dispatches the audit group).

**Status:** ready-for-agent

## Inputs and exact specimens

- [Spec DSL-83 handoff](../spec.md#L139-L145), [Task 83 handoff and approved open-book A](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#L72-L80),
  [prior installed matrix and frame identifiers](../../dsh-learn-roadmap-83/issues/03-approved-tab-glyph.md#installed-evidence).
- Native launcher and open-tab specimens, **no Penpot group**. Target the four 320 px mode cells,
  the eight historical observed open-tab cells and the four 640 px launcher cells, distinguishing
  reachable entry from a missing visible guide. Use the common verified pin/readback; 320 px is
  not a new sample elsewhere in the stage-2 matrix.

## Files and existing seam

Only this ticket and ignored receipts change. Read the [Learn descriptor](../../../packages/learn/src/client/index.ts#L43-L69)
against the native rendered item. Existing [mounted descriptor assertion](../../../tests/client/panel.test.tsx#L77-L98)
can prove Learn's label/icon output; installed Playwright observation proves the actual native
name, focus paint and axe result. No edits to native sidebar or theme internals.

## Acceptance criteria

- [ ] Record native launcher reachability in Base/Claude Light/Dark at 320 without assuming
  a 640 result. Confirm the approved Learn glyph/descriptor in the actual reachable surfaces.
- [ ] Measure Claude Light open-tab focus at 320/640 and launcher focus at 640 in all four modes
  against `3:1` without rounding; account for the historic `2.995346:1` case without treating it
  as this run's result.
- [ ] Revisit `nested-interactive` and `DSH Learn Close` vs `DSH Learn` in the eight observed
  open-tab cells, name mismatch in four 640 launcher cells, and launcher `color-contrast` in
  Base Light and Claude Light at 640. Do not treat DOM names as a speech test.
- [ ] Separate Learn descriptor evidence from native/themed output; keep unproved causes and
  missed cells explicit, not passed. Reuse, do not replay, the 24 historic crops.

## Comments

- 2026-12-30 UTC — **Not run on the current build.** The [shared G1 start](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#comments) failed before the browser; no effective Better Sidebar client or glyph observed. The four 320 px reachability and four 640 px launcher cells, eight open-tab cells, name/axe findings and focus measurements remain open. Historical missing guide does not establish unreachability; `2.995346:1` does not meet `3:1` and is not a current measurement. `g1-handoff-index.md` separates the descriptor, native sidebar and themed paint; cause remains unresolved. No replay of the 24 crops.
- 2026-12-30 UTC — **First operational observation failed at the Base Light 640 locator.** Its
  `has` locator repeated the outer sidebar scope inside each candidate tab. The missed match is
  not evidence that the actual tab or launcher is absent. No focus, name, glyph or axe result was
  recorded. See `g1-operational/` for the first failure and successful theme restoration. Only a
  corrected, isolated sidebar test can provide the still-missing observations.
- 2026-12-30 UTC — **Corrected browser witness ran; 05 failed.** The expected `16×16` book glyph
  was present on the selected tab in all eight mode/width cells and on the launcher in all four
  wide cells. At requested 320 no launcher was reached through the observed Guide or More path
  in any mode; the closed native sidebar measured 321 px. This is not a claim that no other
  entry exists. At requested 640 it measured 641 px closed; direct reopening succeeded at actual
  640 in all four modes. The eight tab specimens exposed `DSH Learn Закрыть`, not `DSH Learn`,
  with one `nested-interactive` violation and one `color-contrast` incomplete node each. The four
  wide launcher specimens each showed one `label-content-name-mismatch` and two `color-contrast`
  incomplete nodes. The Claude Light tab ring measured `2.9953461357088114:1` at both widths, below
  `3:1`; wide launcher rings (Base Light/Dark, Claude Light/Dark) were `1.4534015443120838:1`,
  `1.9170324613561143:1`, `1.4534015443120838:1`, and `1.9048673241435468:1`. These are native
  rendered outcomes; no proven defect in Learn's decorative descriptor, no speech test or vendor
  correction. See `g1-operational-followup-bare/05-native-sidebar/`. No crop replay.

## Draft native sidebar triage report

**Draft only; no recipient assigned or contacted.** DSH `0.3.0-rc.4`, installed Better Sidebar
`0.36.0` and Claude Style `0.24.0`; precise loaded native bundle identity was not independently
captured. The retained run used the Russian UI, Base and Claude Light/Dark, and actual selected
Learn widths of 320/640 CSS px. `g1-operational-followup-bare/05-native-sidebar/` in the
[Task evidence directory](../map.md#shared-run-and-evidence) holds the per-cell JSON; no screenshots.

| Surface | Observed failure | Source owner and attribution limit |
| --- | --- | --- |
| Selected tab | All eight specimens: `DSH Learn Закрыть` instead of `DSH Learn`; one `nested-interactive` violation and one `color-contrast` incomplete node each. Claude Light focus: `2.9953461357088114:1` at both widths, below `3:1`. | [Learn supplies the title/description and decorative glyph](../../../packages/learn/src/client/index.ts#L17-L40) via its [public descriptor](../../../packages/learn/src/client/index.ts#L60-L68). Better Sidebar fills the native title slot (`src/client/native/tab-adapter.tsx:724–756,782–811`). DSH dockkit's `src/client/components/TabPanel.tsx:304–307,351–370` owns `role=tab` and its nested labelled close button. That is consistent with the name and axe result, but the exact runtime axe node and winning focus rule were not retained. |
| Wide launcher | `DSH Learn Библиотека курсов и уроки`, one `label-content-name-mismatch` and two `color-contrast` incomplete nodes per mode. Focus ratios in Base Light/Dark and Claude Light/Dark order: `1.4534015443120838`, `1.9170324613561143`, `1.4534015443120838`, `1.9048673241435468`:1, all below `3:1`. | Better Sidebar constructs the guide button name from title and description (`src/client/native/guide.tsx:230–255`) and declares the focus outline using `--dsw-alias-border-l4` (`src/client/native/guide.module.css:85–92`). The effective theme paint and the exact axe mismatch target were not attributed; incomplete is not a measured text-contrast failure. |
| Narrow entry | After closing the 320 px tab, no launcher was reached through the observed Guide or More path in any mode; the closed native sidebar measured 321 px. The direct wide fallback reopened Learn at actual 640 px in all modes (641 px closed). | Better Sidebar implements Guide capacity/overflow and More (`src/client/native/guide-layout.ts:6–10,128–155`; `src/client/native/guide.tsx:290–332`). DSH's right sidebar owns the slot wrapper (`src/client/shell/SidebarRight.tsx:204–228`). The actual reason the narrow path was not reached is unresolved; this does not exclude other entry routes. |

**Request for triage:** Confirm the native role/name and close structure, the guide label's axe
target, and the focus and overflow behavior before assigning a package-level fix. The expected
16 × 16 decorative glyph was present; no Learn descriptor defect or speech-output claim is made.
Source references are to the installed `@deepseek-ai/dsh-client-ui-dockkit` and
`@deepseek-ai/dsh-client-ui-sidebar-right` `0.3.0-rc.4` packages and
[Better Sidebar's published `0.36.0` package](https://registry.npmjs.org/dsh-better-sidebar/0.36.0).
[DSL-83's handoff](../../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md#acceptance-criteria)
accepted the glyph, not these failures. Source trace: `g1-sidebar-vendor-source.md`.
