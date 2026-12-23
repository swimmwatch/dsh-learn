# WCAG2.2AA — статический аудит revision2066

**Завершена полная оценка captured snapshot; AA не заявляется. Никаких правок дизайна/токенов/приложения.**

Проверены все **78 633 full-style узла**, 62554 visible и 16079 hidden-self/ancestor. Все **13064 visible text IDs** имеют результат. Editable scope: **497 board roots +1 сохранённый standalone text в300**, не498экранов.

**Control56 932 и Archive1 836 — bindings-only, исключены из нового style/a11y verdict.** Их IDs используются только для атрибуции excluded legacy records; никакая визуальная/contrast-приёмка этих страниц не выдумана.

Текстовые строки: `{"pass": 11643, "inactive-exempt-candidate": 78, "fail": 121, "indeterminate": 1174, "inactive-state-review": 48}`. Группы: High19 /Medium154 /Low0; **highOrMedium=173**. Это groups, не nodecounts и не число нарушенных критериев. summary.pass=11643 означает только passing text-model rows.

Статусы групп: `{"measured-fail": 19, "capture-limitation": 38, "user-decision": 116}`. Измеренные failures отдельно от conditional user decisions и capture limitations; code-only NOT VERIFIED не включены как design fails.

## Входы и актуальность

[Каталог](<catalog-2066.json>), [receipt](<snapshot-receipt-2066.json>) и все17SHA256-allowlisted chunks загружены целиком; byte lengths/revision/непрерывность root ranges/137401unique IDs/parent-child DAG/visible counts проверены. [Token audit](<token-audit-2066.md>) использован как фактический контекст, не как разрешение менять bindings. Exact token equality не доказывает контраст.

Текущие границы: [run](<run.md#L7-L24>), [принятый handoff](<../design-workflow-2026-11-12/final-handoff.md#L3-L17>), [проверенные W3C нормы](<../design-workflow-2026-11-12/02-wcag-source-notes.md>). Причина2065→2066 неизвестна; rollback/metadata-only не предполагаются. Старые118групп не перенесены: **каждая** сверена по actual ID/current paints/bindings/geometry/status в legacyReconciliation, включая absent/excluded/changed пары.

**Visual evidence2066: static-snapshot only.** visual-*2066.png не найдены. Lead сообщил failed exports (library300HTTP500/timeout и небольшой Focus main timeout). Старые просмотренные PNG и4/4overlay runtime PASS2063/2065 сохраняют исходную атрибуцию; не повторялись и не конвертированы в новый PASS2066. Исправленные clipping/icons/loaders не переоткрыты без actual evidence; unknown clip intersections ниже — limitation solver, не новый clipping fail.

## Solver, точность и ограничения

- **compositing:** Two straight-RGBA rays, with and without tested ink. Composite local ink/background over each ancestor own fill plus earlier sibling subtree underlays; apply each native subtree/group opacity exactly once at its own level. No token alpha reapplication and no precomposited ancestor opacity multiplication.
- **coverage:** Every captured visible text is evaluated. Uniform background over the whole captured text.bounds (fallback shape bounds if glyph bounds null) is required; partial/intersecting rectangles/rounded edges become indeterminate, not five-point raster guesses. Captured visible means hidden-self/ancestor excluded, not necessarily wholly on-screen/unoccluded.
- **siblingOrder:** Use native captured children order back-to-front; any intersecting nonzero layout zIndex conflict is indeterminate. Later overlapping paint is indeterminate. Sibling source IDs, ancestor paints and per-level opacity are retained per text/test. No assumption of simultaneous gallery controls.
- **unknowns:** Mixed/range text styles without runs; unknown/multiple fills/order, images, gradients, SVG/path/glyph silhouette as underlay, partial uniform-background coverage, rounded clip intersection, nonnormal blending, shadows/rotation, later paint, and no opaque captured canvas are indeterminate. No white fallback. Fully opaque later solid paint may mask earlier unknown paint; unknownEvidence can then record masked evidence without invalidating the resolved result.
- **limits:** Not a renderer: no glyph raster/anti-alias sampling, actual image pixels, gradient stops interpolation, text decorations/run boundaries, arbitrary transform matrices, precise shadow kernels, stroke silhouettes or font rendering. Region model is deliberately conservative and may mark unobjectionable glyph whitespace/background edges indeterminate. A model pass only describes known captured solid paints; it is not whole-design conformance.
- **thresholds:** {"normalText": 4.5, "largeText": 3, "largeTextDefinition": ">=24 CSS px or >=56/3 CSS px with fontWeight>=700", "necessaryUI": 3, "minimumTargetAA": 24, "enhancedTargetAAARecommendation": 44, "compare": "full floating-point ratio; never rounded for pass/fail"}
- **inactive:** Exemption candidate only from actual named control state plus fade/native-disabled intent, not neighboring Disabled captions. Specific faded controls without pointer actions (often gated pending/saved/empty/unknown-outcome) are separately inactive-state-review: low pairs retained, exemption neither assumed nor called a new loader/Saved-state failure. No-payload/no-action alone is not proof of inactivity. ReadOnly is not disabled. Actual disabled/UA exceptions require implementation confirmation.
- **targets:** Captured click-owner bounds are the exact intended native prototype activation node. Named wrappers and unresolved component/text links are intent/proxies only; artwork never substitutes for activation. Nested proxies are retained but not independent neighbors. All same-root nonnested named peers/circle collisions retained; no cap and no proved spacing exception.
- **counts:** Group findings/highOrMedium are not node counts or failed WCAG criteria. summary.pass counts model-passing visible text rows, including UI text-symbol checks. Four editable pages contain497 boards plus1 standalone text, not498 screens.
- **authority:** Offline advisory auditor; no canvas/state/token/component/application changes. Router/overview/live capture belong to lead. Prior runtime PASS and clipping/icons/loaders repairs remain accepted in their original scoped revisions and are not repeated here.

Контрольные пары: #4176E6/white=**4.234920265946941:1**, #EC1313/white=**4.497629938189608:1**; оба ниже4.5без округления. Large threshold=24px либо56/3px bold>=700. ✓/✔ как UI-state-symbol проверяется при3:1, не притворяется обычной подписью. Group-opacity regression и nested-alpha oracle проверены.

## Все measured failures / design-only

| Finding | Scope/ownership | FG / BG | Ratio min..max | Required | Distinct nodes |
|---|---|---|---:|---:|---:|
| `a11y-text-7b5fdfc1a2a8` | editable / captured-owner-composition | #0f1115 / #0f1115 | 1..1:1 | 4.5 | 3 |
| `a11y-text-0028b720cc84` | editable / captured-owner-composition | #4176e6 / #ffffff | 4.23492026595..4.23492026595:1 | 4.5 | 40 |
| `a11y-text-d5c8a30fc6f9` | editable / captured-owner-composition | #ffffff / #4176e6 | 4.23492026595..4.23492026595:1 | 4.5 | 16 |
| `a11y-text-2ba08fcb5c37` | library / captured-owner-composition | #4176e6 / #ffffff | 4.23492026595..4.23492026595:1 | 4.5 | 6 |
| `a11y-text-7a3767a61b47` | library / owner-error-helper | #ec1313 / #ffffff | 4.49762993819..4.49762993819:1 | 4.5 | 6 |
| `a11y-text-16bc7fd3b10d` | library / owner-navigation-or-authored-content-preserve-affordance | #4176e6 / #f2f3f4 | 3.81125302685..3.81125302685:1 | 4.5 | 1 |
| `a11y-text-e10f8d06c688` | library / owner-navigation-or-authored-content-preserve-affordance | #4176e6 / #f9fafb | 4.05245513286..4.05245513286:1 | 4.5 | 1 |
| `a11y-text-2df2c336fdb8` | library / owner-navigation-or-authored-content-preserve-affordance | #4176e6 / #ffffff | 4.23492026595..4.23492026595:1 | 4.5 | 3 |
| `a11y-text-c818393aa0b5` | library / source-derived-native-constraint-needs-owner-decision | #22c55e / #e9f9ef | 2.09215329201..2.09215329201:1 | 4.5 | 1 |
| `a11y-text-fea905ba8c5c` | library / source-derived-native-constraint-needs-owner-decision | #2f9e44 / #f9fafb | 3.29695245262..3.29695245262:1 | 4.5 | 1 |
| `a11y-text-a72a190e0504` | library / source-derived-native-constraint-needs-owner-decision | #4176e6 / #ecf1fc | 3.75017273263..3.75017273263:1 | 4.5 | 1 |
| `a11y-text-4d1d21b57d78` | library / source-derived-native-constraint-needs-owner-decision | #4176e6 / #ffffff | 4.23492026595..4.23492026595:1 | 4.5 | 6 |
| `a11y-text-925b860494c1` | library / source-derived-native-constraint-needs-owner-decision | #81858c / #f9fafb | 3.54592328949..3.54592328949:1 | 4.5 | 3 |
| `a11y-text-1774fbc54cdb` | library / source-derived-native-constraint-needs-owner-decision | #81858c / #fafafa | 3.55020586238..3.55020586238:1 | 4.5 | 1 |
| `a11y-text-86df9c3676a8` | library / source-derived-native-constraint-needs-owner-decision | #81858c / #ffffff | 3.70558140876..3.70558140876:1 | 4.5 | 11 |
| `a11y-text-4a3984a9fd75` | library / source-derived-native-constraint-needs-owner-decision | #d6336c / #f9fafb | 4.41720562613..4.41720562613:1 | 4.5 | 1 |
| `a11y-text-3368ab59e9f0` | library / source-derived-native-constraint-needs-owner-decision | #e1e5ee / #ffffff | 1.26172774422..1.26172774422:1 | 4.5 | 18 |
| `a11y-text-343e8e239b56` | library / source-derived-native-constraint-needs-owner-decision | #ec1313 / #fde7e7 | 3.81525706084..3.81525706084:1 | 4.5 | 1 |
| `a11y-text-f167be280005` | library / source-derived-native-constraint-needs-owner-decision | #f59e0b / #fef3e2 | 1.96001047025..1.96001047025:1 | 4.5 | 1 |

### Конкретный priority-кейс: совпадающие label/background

| Text ID | Text | Parent / intended owner | Actual ratio | Existing-role proposal |
|---|---|---|---:|---|
| `6694e711-09ae-8097-8008-f1aa9ebc923b` | 1 | `6694e711-09ae-8097-8008-f1aa9e66c0e7` / Button / Variant=Outline, Size=Md, State=Default | 1:1 | `dsh.color.button.primary.text`; predicted 18.896452054380127 |
| `6694e711-09ae-8097-8008-f1abc26bc929` | 1 | `6694e711-09ae-8097-8008-f1abc26bc928` / Button / Variant=Outline, Size=Md, State=Default | 1:1 | `dsh.color.button.primary.text`; predicted 18.896452054380127 |
| `6694e711-09ae-8097-8008-f1ac35bbff15` | 1 | `6694e711-09ae-8097-8008-f1ac35bbff14` / Button / Variant=Outline, Size=Md, State=Default | 1:1 | `dsh.color.button.primary.text`; predicted 18.896452054380127 |

Все 121 failing IDs имеют отдельно проверенное owner-предложение в inventory.proposedOwnerTreatments; существующий role-only вариант подтвердил порог для 121IDs. Это advisory proposals с approvalRequired=true/applied=false, не изменения токенов. Для синего фона иногда недостаточно поменять только цвет текста: проверен existing dark owner action +white label pair; upstream specimen сохраняется.

Source fidelity сохраняет источник, но **не означает AA pass**. Ни новых tokens, ни общей перекраски, ни canvas/component fixes не предложено к автоматическому применению. Owner выбирает доступную адаптацию/эквивалент либо явно сохраняет measured risk; доступный semantic role проверяется с фактическим underlay и opacity до любого решения.

## Targets и user decision

Полная классификация78 633IDs; **8967 candidates/proxies**, из них 2513 captured pointer interaction owners. **69 active named/native owners** имеют wrapper dimension<24. Все bounds, interactions, component IDs, nested proxies, label/helper/artwork IDs и все same-root nonnested peers/circle collisions находятся в inventory.targetCandidates; topNcap отсутствует.

**24×24AA либо доказанное исключение.44×44 — только recommendation/AAA2.5.5.** Native interaction owner измеряется именно по его shape bounds, не glyph bounds; named component wrappers — intent, не доказанное production activation. Размеры visual16px checkbox/SVG не являются размером click area. Для каждой маленькой цели нужны actual hit region/label association либо реальное spacing/inline/equivalent/UA/essential исключение. Галерея разных states не считается одновременно живой; **verified spacing exceptions=0**, даже при чистой proxy geometry.

## Нетекстовый контраст и static focus

Инвентаризированы все **16937 painted nontext IDs**; 12428 relevant tests, 40static focus nodes. Статусы tests: `{"indeterminate": 2394, "pass": 5704, "below3-essentiality-conditional": 4180, "inactive-exempt-candidate": 150}`. Это paint/side tests, не число failing nodes. Все necessary-UI candidates требуют3:1к реально соседней поверхности. Border/graphic essentiality условна; labeled button не обязан иметь отдельную контрастную декоративную границу. Inactive/UA/decorative исключения не предполагаются молча.

Stroke alpha и group opacity учтены отдельно ровно один раз; inner stroke сравнивается с local fill, внешний author focus — с outside surface, каждый side записан. Actual indicator shape/adjacency и keyboard focus visibility/nonobscuration не сертифицированы. Rotated/path/gradient/image/effect/overlap — indeterminate, не известный цвет по белой карточке.

## Все conditional decisions и capture gaps

| Finding | Element | WCAG | Status | Distinct nodes | Measured | Issue |
|---|---|---|---|---:|---|---|
| `a11y-contrast-unknown-1bdb9176fbf0` | h3 — matching instruction | 1.4.3 | capture-limitation | 339 | 339 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: ancestor-effect-or-transform-not-rasterized. |
| `a11y-contrast-unknown-aa8de479d2a9` | p — definition | 1.4.3 | capture-limitation | 166 | 166 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: glyph-path-svg-silhouette-not-captured. |
| `a11y-contrast-unknown-5648cc754547` | label | 1.4.3 | capture-limitation | 74 | 74 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: mixed-image-gradient-or-partial-underlay. |
| `a11y-contrast-unknown-b9bedf5b330b` | editor-content | 1.4.3 | capture-limitation | 324 | 324 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: mixed-range-styles-not-captured. |
| `a11y-contrast-unknown-395540b61b62` |  Давай тогда составим план с тобой переноса, как это можно организовать. | 1.4.3 | capture-limitation | 1 | 1 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: no-opaque-captured-background. |
| `a11y-contrast-unknown-f331d7539690` | p — definition | 1.4.3 | capture-limitation | 2 | 2 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: partial-or-rounded-ancestor-background. |
| `a11y-contrast-unknown-b1591892a45d` | p — task contract | 1.4.3 | capture-limitation | 4 | 4 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: partially-clipped-sibling-region. |
| `a11y-contrast-unknown-3721d54635a8` | lesson-location | 1.4.3 | capture-limitation | 47 | 47 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: text-or-probe-crosses-captured-clip-region. |
| `a11y-contrast-unknown-b03468e5d35c` | text — diagram label / Нет | 1.4.3 | capture-limitation | 79 | 79 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: unknown-paint-order-layout-z-index-conflict. |
| `a11y-contrast-unknown-0a6f4b0dcc80` | preview-content-example | 1.4.3 | capture-limitation | 45 | 45 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: ancestor-effect-or-transform-not-rasterized. |
| `a11y-contrast-unknown-d9467642f67a` | label | 1.4.3 | capture-limitation | 24 | 24 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: effect-or-transform-not-rasterized. |
| `a11y-contrast-unknown-a297cbedb677` | a / hover | 1.4.3 | capture-limitation | 2 | 2 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: glyph-path-svg-silhouette-not-captured. |
| `a11y-contrast-unknown-d5e55cfdb6e8` | editor-content | 1.4.3 | capture-limitation | 4 | 4 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: mixed-image-gradient-or-partial-underlay. |
| `a11y-contrast-unknown-add706b45903` | gallery-title | 1.4.3 | capture-limitation | 1 | 1 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: no-opaque-captured-background. |
| `a11y-contrast-unknown-74e69035ceb0` | native-check-preview | 1.4.3 | capture-limitation | 8 | 8 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: partial-or-rounded-ancestor-background. |
| `a11y-contrast-unknown-e18830cf329a` | state-focus-visible | 1.4.3 | capture-limitation | 11 | 11 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: sibling-stroke-boundary-intersection. |
| `a11y-contrast-unknown-ad197632484c` | hint | 1.4.3 | capture-limitation | 43 | 43 distinct candidate/evidence nodes | Captured visible text contrast is indeterminate: text-or-probe-crosses-captured-clip-region. |
| `a11y-inactive-review-224d6bcf2ac3` | label | 1.4.3 | user-decision | 15 | 1.76768136055..1.76768136055:1; 15 distinct nodes | Measured low-contrast text belongs to a specific faded control with no captured pointer action (often pending/saved/empty/unknown-outcome gating). Inactive exemption needs confirmation; this is not a new loader/Saved-state failure and is not counted as a confirmed active-text failure. |
| `a11y-inactive-review-a6e7b0e923fc` | label | 1.4.3 | user-decision | 15 | 1.40833758263..1.40833758263:1; 15 distinct nodes | Measured low-contrast text belongs to a specific faded control with no captured pointer action (often pending/saved/empty/unknown-outcome gating). Inactive exemption needs confirmation; this is not a new loader/Saved-state failure and is not counted as a confirmed active-text failure. |
| `a11y-inactive-review-32f483382d52` | label | 1.4.3 | user-decision | 5 | 3.54799327084..3.54799327084:1; 5 distinct nodes | Measured low-contrast text belongs to a specific faded control with no captured pointer action (often pending/saved/empty/unknown-outcome gating). Inactive exemption needs confirmation; this is not a new loader/Saved-state failure and is not counted as a confirmed active-text failure. |
| `a11y-inactive-review-5517f67b4cfc` | label | 1.4.3 | user-decision | 5 | 2.23647573801..2.23647573801:1; 5 distinct nodes | Measured low-contrast text belongs to a specific faded control with no captured pointer action (often pending/saved/empty/unknown-outcome gating). Inactive exemption needs confirmation; this is not a new loader/Saved-state failure and is not counted as a confirmed active-text failure. |
| `a11y-inactive-review-f2e87e4f0406` | label | 1.4.3 | user-decision | 8 | 2.62299374898..2.62299374898:1; 8 distinct nodes | Measured low-contrast text belongs to a specific faded control with no captured pointer action (often pending/saved/empty/unknown-outcome gating). Inactive exemption needs confirmation; this is not a new loader/Saved-state failure and is not counted as a confirmed active-text failure. |
| `a11y-ui-46579b4aecd8` | Button / Variant=Outline, Size=Md, State=Default | 1.4.11 | user-decision | 3 | 1.01549181674..1.01549181674:1; 3 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-1e24bd6a3cd4` | Button / Variant=Outline, Size=Md, State=Default | 1.4.11 | user-decision | 25 | 1.32008353414..1.32008353414:1; 25 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-ca7eab90f332` | Button / Variant=Outline, Size=Md, State=FocusKeyboard | 1.4.11 | user-decision | 1 | 1.32008353414..1.32008353414:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-17c3ff06cd92` | Button / Variant=Outline, Size=Md, State=Hover | 1.4.11 | user-decision | 2 | 1.31674237061..1.31674237061:1; 2 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-04c711d72ad5` | Button / Variant=Outline, Size=Md, State=PressedPointer | 1.4.11 | user-decision | 1 | 1.31674237061..1.31674237061:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-66cc6610116e` | Button / Variant=Outline, Size=Sm, State=Default | 1.4.11 | user-decision | 23 | 1.32008353414..1.32008353414:1; 23 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-bff14920c325` | Button / Variant=Outline, Size=Sm, State=FocusKeyboard | 1.4.11 | user-decision | 9 | 1.32008353414..1.32008353414:1; 9 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-1046f3a06b3f` | Button / Variant=Outline, Size=Sm, State=Hover | 1.4.11 | user-decision | 1 | 1.31674237061..1.31674237061:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-f099e7c19a4b` | Button / Variant=Outline, Size=Sm, State=PressedPointer | 1.4.11 | user-decision | 1 | 1.31674237061..1.31674237061:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-e75af0c64644` | Button / Variant=Primary, Size=Md, State=Default | 1.4.11 | user-decision | 9 | 1.01549181674..1.01549181674:1; 9 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-bb32d83b0c43` | Button / pagination next | 1.4.11 | user-decision | 12 | 1.32008353414..1.32008353414:1; 12 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-9edcd5bd456e` | Button / pagination page1 | 1.4.11 | user-decision | 3 | 1.32008353414..1.32008353414:1; 3 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-b7d0bb0e4823` | Button / pagination page2 | 1.4.11 | user-decision | 12 | 1.32008353414..1.32008353414:1; 12 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-9eb5fe670edd` | Button / pagination previous | 1.4.11 | user-decision | 3 | 1.32008353414..1.32008353414:1; 3 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-64e784a52d98` | Input / State=Default | 1.4.11 | user-decision | 24 | 1.45340154431..1.45340154431:1; 24 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-3ddb979b4573` | Learn / Textarea / Error — owner validation | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-3543216fc0f6` | Learn / Textarea / Filled | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-6e58d80db54f` | Learn / Textarea / Learn / Textarea / State=Empty | 1.4.11 | user-decision | 2 | 1.45340154431..1.45340154431:1; 2 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-87877272a1fa` | Learn / Textarea / ReadOnly — native semantics; styling unspecified | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-d5b14be3b42a` | SDK / Switch / Checked=False, State=Default | 1.4.11 | user-decision | 4 | 1.32008353414..1.32008353414:1; 4 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-483563bbaa8c` | add-selected-block | 1.4.11 | user-decision | 1 | 1.30251367044..1.30251367044:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-85ef34ed5ad8` | answer / incorrect | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-fd9a82a8ee46` | answer / partial | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-3712783fab5f` | answer / retained | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-7b6e1ed52b25` | answer / success | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-24035c9505ca` | answer | 1.4.11 | user-decision | 4 | 1.45340154431..1.45340154431:1; 4 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-d6db51734724` | answer-card / Focus | 1.4.11 | user-decision | 1 | 2.61972733478..2.61972733478:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-67db9dd55255` | answer-input | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-d765e798e884` | button — check attachment status | 1.4.11 | user-decision | 20 | 1.32008353414..1.32008353414:1; 20 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-795b1f3fd4ca` | button — choose file | 1.4.11 | user-decision | 20 | 1.32008353414..1.32008353414:1; 20 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-9c683db23e17` | button — choose text | 1.4.11 | user-decision | 20 | 1.32008353414..1.32008353414:1; 20 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-e3fb00206717` | button — course contents | 1.4.11 | user-decision | 8 | 1.31879778195..1.31879778195:1; 8 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-b819adbca16b` | button — demonstrate attachment connection failure | 1.4.11 | user-decision | 20 | 1.32008353414..1.32008353414:1; 20 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-2ec194c0acaf` | button — open full course program | 1.4.11 | user-decision | 4 | 1.32008353414..1.32008353414:1; 4 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-0ee2ac8cff78` | button — reload video | 1.4.11 | user-decision | 5 | 1.32008353414..1.32008353414:1; 5 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-91390977c217` | button — return to text | 1.4.11 | user-decision | 20 | 1.32008353414..1.32008353414:1; 20 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-79521fe74711` | button — start numeric answer again | 1.4.11 | user-decision | 1 | 1.25969093504..1.25969093504:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-3d0806c3a7b0` | button — view prior answer | 1.4.11 | user-decision | 60 | 1.32008353414..1.32008353414:1; 60 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-9226069300a7` | button — Вернуться к тексту | 1.4.11 | user-decision | 40 | 1.32008353414..1.32008353414:1; 40 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-a2adf831885b` | button — Выбрать другой файл | 1.4.11 | user-decision | 20 | 1.32008353414..1.32008353414:1; 20 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-918c2b37b95d` | button — Заменить файл | 1.4.11 | user-decision | 20 | 1.32008353414..1.32008353414:1; 20 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-7fdaf07c88bb` | button — Искать | 1.4.11 | user-decision | 60 | 1.32008353414..1.32008353414:1; 60 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-07ece7d71285` | button — К материалу | 1.4.11 | user-decision | 1 | 1.32008353414..1.32008353414:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-c70dbc65fef9` | button — Назад к материалу | 1.4.11 | user-decision | 7 | 1.32008353414..1.32008353414:1; 7 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-82671835bf5f` | button — Назад | 1.4.11 | user-decision | 2 | 1.32008353414..1.32008353414:1; 2 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-707a48bf0117` | button — О курсе | 1.4.11 | user-decision | 96 | 1.32008353414..1.32008353414:1; 96 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-a4e8463341bf` | button — Повторить загрузку | 1.4.11 | user-decision | 41 | 1.32008353414..1.32008353414:1; 41 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-3f7bba2b021e` | button — Повторить загрузку | 1.4.11 | user-decision | 4 | 1.25969093504..1.25969093504:1; 4 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-0f983c1f656d` | button — Повторить | 1.4.11 | user-decision | 1 | 1.31879778195..1.31879778195:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-d4ce206c29b4` | button — Развернуть | 1.4.11 | user-decision | 9 | 1.32008353414..1.32008353414:1; 9 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-3e952930f748` | button — Текстовый вид | 1.4.11 | user-decision | 4 | 1.32008353414..1.32008353414:1; 4 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-4c60b67a7221` | button — Удалить файл | 1.4.11 | user-decision | 20 | 1.32008353414..1.32008353414:1; 20 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-01be3cd97e34` | button — Читать описание | 1.4.11 | user-decision | 1 | 1.31879778195..1.31879778195:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-dab1a1aab183` | code-editor / Filled | 1.4.11 | user-decision | 1 | 1.45129709501..1.45129709501:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-9b6e7b3f5207` | code-editor / ReadOnly | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-946d92948313` | completed-40-percent | 1.4.11 | user-decision | 74 | 1.14284906977..1.14284906977:1; 74 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-b47b10575815` | completed-60-percent | 1.4.11 | user-decision | 1 | 1.14284906977..1.14284906977:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-f3673ac1f3be` | completed-80-percent | 1.4.11 | user-decision | 1 | 1.14284906977..1.14284906977:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-e6c9b782d3c7` | core | 1.4.11 | user-decision | 4 | 2.27860934035..2.27860934035:1; 4 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-b15d4e1f1df5` | core | 1.4.11 | user-decision | 1 | 1.23129602977..1.23129602977:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-63b29a1906dc` | core | 1.4.11 | user-decision | 1 | 1.33397819208..1.33397819208:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-2b14b4ef461a` | core | 1.4.11 | user-decision | 3 | 1.48226613141..1.48226613141:1; 3 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-4b4243085785` | core | 1.4.11 | user-decision | 4 | 2.14766269176..2.14766269176:1; 4 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-cb44874c5ee0` | library / Button / Следующий шаг | 1.4.11 | user-decision | 8 | 1.01549181674..1.01549181674:1; 8 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-46eb365330c0` | library / Button / Следующий шаг | 1.4.11 | user-decision | 2 | 1.01376193141..1.01376193141:1; 2 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-b6f4da25d4ba` | native-control-preview | 1.4.11 | user-decision | 10 | 1.32008353414..1.32008353414:1; 10 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-3f4766203cbd` | numeric-input / new-limit | 1.4.11 | user-decision | 1 | 1.45340154431..1.45340154431:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-c1a6fcbcb3c2` | remaining-20-percent | 1.4.11 | user-decision | 1 | 1.14284906977..1.14284906977:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-ae80a56dc18d` | remaining-40-percent | 1.4.11 | user-decision | 1 | 1.14284906977..1.14284906977:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-c2482ed0e2c1` | remaining-60-percent | 1.4.11 | user-decision | 74 | 1.14284906977..1.14284906977:1; 74 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-098f2a16302b` | remove-selected-block | 1.4.11 | user-decision | 1 | 1.30251367044..1.30251367044:1; 1 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-aaf68033f274` | select-trigger | 1.4.11 | user-decision | 2 | 1.32008353414..1.32008353414:1; 2 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-78ad53628058` | solid-chevron-down-path | 1.4.11 | user-decision | 15 | 2.08501485256..2.08501485256:1; 15 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-54c5aede1d90` | solid-chevron-down-path | 1.4.11 | user-decision | 55 | 1.78437236752..1.78437236752:1; 55 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-39537df62f4e` | solid-chevron-down-path | 1.4.11 | user-decision | 11 | 1.31492089016..1.31492089016:1; 11 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-b59b347149c3` | sort-down-default | 1.4.11 | user-decision | 2 | 1.32008353414..1.32008353414:1; 2 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-778f6d93a6fa` | sort-up-default | 1.4.11 | user-decision | 2 | 1.32008353414..1.32008353414:1; 2 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-49855a68cff5` | status-indicator | 1.4.11 | user-decision | 3 | 2.27860934035..2.27860934035:1; 3 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-e378e226d237` | status-indicator | 1.4.11 | user-decision | 2 | 1.48226613141..1.48226613141:1; 2 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-e0760e78eee2` | status-indicator | 1.4.11 | user-decision | 2 | 2.14766269176..2.14766269176:1; 2 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-17db12471083` | step pin / 1 | 1.4.11 | user-decision | 183 | 1.4965552491..1.4965552491:1; 183 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-f9ed741dc9bb` | step pin / 2 | 1.4.11 | user-decision | 173 | 1.4965552491..1.4965552491:1; 173 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-0a0dfa92ae5f` | step pin / 3 | 1.4.11 | user-decision | 122 | 1.4965552491..1.4965552491:1; 122 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-b02728c08e19` | step pin / 4 | 1.4.11 | user-decision | 190 | 1.4965552491..1.4965552491:1; 190 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-7e01f6b511b8` | step pin / 5 | 1.4.11 | user-decision | 186 | 1.4965552491..1.4965552491:1; 186 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-dadef8197b0e` | step pin / 6 | 1.4.11 | user-decision | 201 | 1.4965552491..1.4965552491:1; 201 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-a20e52d58935` | svg-path | 1.4.11 | user-decision | 15 | 2.08501485256..2.08501485256:1; 15 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-56f6c50b0ba8` | svg-path | 1.4.11 | user-decision | 55 | 1.78437236752..1.78437236752:1; 55 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-61ed10ba0371` | svg-path | 1.4.11 | user-decision | 11 | 1.31492089016..1.31492089016:1; 11 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-847c64c9c1cb` | svg-path | 1.4.11 | user-decision | 12 | 1.11819414044..1.11819414044:1; 12 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-49bbb3aab01c` | tab / selected | 1.4.11 | user-decision | 8 | 1.32008353414..1.32008353414:1; 8 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-fe0a18dd86e1` | textarea — retained answer | 1.4.11 | user-decision | 4 | 1.45340154431..1.45340154431:1; 4 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-f212a2a6d47f` | track | 1.4.11 | user-decision | 3 | 1.31492089016..1.31492089016:1; 3 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-983424637182` | track | 1.4.11 | user-decision | 3 | 1.31492089016..1.31492089016:1; 3 distinct nodes | Captured control/state/focus paint is below 3:1 against an adjacent surface. Essentiality is conditional unless its author-focus intent is confirmed. |
| `a11y-ui-unknown-0ed3b526033d` | button — run code | 1.4.11 | capture-limitation | 274 | 274 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: ancestor-effect-or-transform-not-rasterized. |
| `a11y-ui-unknown-fd98e92550f2` | Button / Variant=Outline, Size=Md, State=Default | 1.4.11 | capture-limitation | 7 | 7 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: effect-or-transform-not-rasterized. |
| `a11y-ui-unknown-c46929e2c59b` | svg-path | 1.4.11 | capture-limitation | 8 | 8 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: ellipse-boundary-or-stroke-intersection. |
| `a11y-ui-unknown-a99c348959ba` | arc | 1.4.11 | capture-limitation | 39 | 39 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: ellipse-boundary-or-stroke-intersection. |
| `a11y-ui-unknown-4700cff320d1` | Activation specimen / FocusVisible / display-instance approximation | 1.4.11 | capture-limitation | 5 | 5 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: glyph-path-svg-silhouette-not-captured. |
| `a11y-ui-unknown-5b0fc5a83559` | svg-path | 1.4.11 | capture-limitation | 268 | 268 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: glyph-path-svg-silhouette-not-captured. |
| `a11y-ui-unknown-14740ac1c351` | native-control-preview | 1.4.11 | capture-limitation | 66 | 66 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: glyph-path-svg-silhouette-not-captured. |
| `a11y-ui-unknown-bee9de54f4f2` | svg-path | 1.4.11 | capture-limitation | 12 | 12 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: later-overlapping-sibling-paint. |
| `a11y-ui-unknown-c9464fd3a661` | svg-line | 1.4.11 | capture-limitation | 12 | 12 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: mixed-image-gradient-or-partial-underlay. |
| `a11y-ui-unknown-f3d562c79a2a` | focus-reference | 1.4.11 | capture-limitation | 4 | 4 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: partial-or-rounded-ancestor-background. |
| `a11y-ui-unknown-068ca0026ce1` | svg-line | 1.4.11 | capture-limitation | 12 | 12 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: partial-or-rounded-ancestor-background. |
| `a11y-ui-unknown-1f2b6e817e42` | thumb | 1.4.11 | capture-limitation | 14 | 14 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: partial-or-rounded-ancestor-background. |
| `a11y-ui-unknown-10fd9477ad21` | source current step triangle | 1.4.11 | capture-limitation | 1 | 1 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: partially-clipped-sibling-region. |
| `a11y-ui-unknown-e527a211b21f` | source current step triangle | 1.4.11 | capture-limitation | 43 | 43 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: partially-clipped-sibling-region. |
| `a11y-ui-unknown-dd5b43c9a424` | svg-path | 1.4.11 | capture-limitation | 65 | 65 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: sibling-stroke-boundary-intersection. |
| `a11y-ui-unknown-ca6f4f225afe` | svg-path | 1.4.11 | capture-limitation | 2 | 2 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: sibling-stroke-boundary-intersection. |
| `a11y-ui-unknown-1c124b9c18ab` | tab / selected | 1.4.11 | capture-limitation | 1 | 1 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: target-effect-or-transform-not-rasterized. |
| `a11y-ui-unknown-997425e3d7c8` | svg-path | 1.4.11 | capture-limitation | 2 | 2 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: target-effect-or-transform-not-rasterized. |
| `a11y-ui-unknown-c722525e5588` | source current step triangle | 1.4.11 | capture-limitation | 8 | 8 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: text-or-probe-crosses-captured-clip-region. |
| `a11y-ui-unknown-e5b941d0a657` | source current step triangle | 1.4.11 | capture-limitation | 125 | 125 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: text-or-probe-crosses-captured-clip-region. |
| `a11y-ui-unknown-191f91fe519e` | svg-line | 1.4.11 | capture-limitation | 14 | 14 distinct candidate/evidence nodes | Necessary-UI contrast candidate has indeterminate captured paint/adjacency: unknown-paint-order-layout-z-index-conflict. |
| `a11y-target-315679b8a3db` | course-title | 2.5.8 | user-decision | 1 | 892x23px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-0771f1998eac` | nav-label | 2.5.8 | user-decision | 24 | 252x23px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-26fac8cec868` | Activation specimen / Default / display-instance approximation | 2.5.8 | user-decision | 5 | 107x22px; 143x22px; 153x22px; 35x22px; 79x22px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-edf9592677fb` | Activation specimen / HoverFocus / display-instance approximation | 2.5.8 | user-decision | 5 | 107x22px; 143x22px; 153x22px; 35x22px; 79x22px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-5b32eeecca2d` | Learn / Radio / Checked=False, State=Default | 2.5.8 | user-decision | 1 | 117x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-c742a279d532` | Learn / Radio / Checked=True, State=Default | 2.5.8 | user-decision | 1 | 117x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-ac6847d38def` | SDK / Switch / Checked=False, State=Default | 2.5.8 | user-decision | 6 | 36x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-34c1eca0d565` | SDK / Switch / Checked=False, State=Disabled | 2.5.8 | user-decision | 1 | 36x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-f55faa257911` | SDK / Switch / Checked=True, State=Default | 2.5.8 | user-decision | 4 | 36x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-df77b46c1925` | SDK / Switch / Checked=True, State=Disabled | 2.5.8 | user-decision | 1 | 36x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-7cfd54f22829` | actionButton / Undo | 2.5.8 | user-decision | 1 | 81x22px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-4a21b3990d6d` | library / Button / К курсам | 2.5.8 | user-decision | 3 | 83x22.4px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-92ec3d7b850e` | library / Button / Продолжить | 2.5.8 | user-decision | 10 | 86.5781x22.4px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-860514106b4c` | option / first / unselected | 2.5.8 | user-decision | 1 | 136x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-4e563b1dbd30` | option / second / unselected | 2.5.8 | user-decision | 1 | 132x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-16b4f4df0d4f` | option / selected | 2.5.8 | user-decision | 2 | 250x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |
| `a11y-target-7ad77724be89` | option / unselected | 2.5.8 | user-decision | 2 | 250x20px | Actual captured prototype interaction owner or intended wrapper has a dimension below 24px; no applicable exception is proved. This is not automatically a production hit-target failure. |

## Labels / alt / heading intent / focus order

Инвентарь: **285 field candidates**, 7 choice-group intents, **225media/figure intents**, **1969heading/title intents**, 574scenario visual-order lists. Для каждого retained actual IDs labels/helper/errors/placeholder/alt/caption/transcript/actions и sourceChunk. Видимые annotations не равны HTML alt/label association; отсутствие DOM не объявлено design fail. Именование h1…h6 — intent, не доказанный document outline; галерея не одна последовательность headings.

## Code-only — NOT VERIFIED, не design fails

- **code-labels** (1.3.1, 2.5.3, 3.3.2, 4.1.2): Use inventoried persistent labels/help/errors; implement accessible names/associations, invalid/readOnly/disabled, label activation. Placeholder is not a persistent label. **NOT VERIFIED**.
- **code-media** (1.1.1, 1.2.1, 1.2.2, 1.2.3, 1.2.4, 1.2.5): Connect actual informative-image alt, captions/transcripts/player tracks/audio description where applicable; static annotations/actions are intent, not programmatic alternatives. **NOT VERIFIED**.
- **code-heading-order** (1.3.1, 1.3.2, 2.4.6): Establish headings/content relationships in each rendered route, not one document outline across gallery states. **NOT VERIFIED**.
- **code-keyboard-focus** (2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11, 2.5.7): Verify native semantics, keyboard activation/tab order, visible/nonobscured focus, modal trap/return, Escape, tooltip dismissal and keyboard alternatives to drag; visual top-left order is heuristic only. **NOT VERIFIED**.
- **code-browser-overrides** (1.4.4, 1.4.10, 1.4.12): Test200% text resize, reflow at320CSS px-equivalent, simultaneous line/paragraph/letter/word spacing overrides. Board widths do not prove this. **NOT VERIFIED**.
- **code-network-input** (3.2.2, 3.3.1, 3.3.3, 3.3.7, 4.1.3): Verify live network/actual input persistence, retry/job identity, state announcements and focus after errors. Prior4/4native overlay runtime acceptance is neither repeated nor converted into implementation PASS. **NOT VERIFIED**.
- **code-remaining-aa** (1.1.1, 1.2.1, 1.2.2, 1.2.3, 1.2.4, 1.2.5, 1.3.1, 1.3.2, 1.3.3, 1.3.4, 1.3.5, 1.4.1, 1.4.2, 1.4.4, 1.4.5, 1.4.10, 1.4.12, 1.4.13, 2.1.1, 2.1.2, 2.1.4, 2.2.1, 2.2.2, 2.3.1, 2.4.1, 2.4.2, 2.4.3, 2.4.4, 2.4.5, 2.4.6, 2.4.7, 2.4.11, 2.5.1, 2.5.2, 2.5.3, 2.5.4, 2.5.7, 3.1.1, 3.1.2, 3.2.1, 3.2.2, 3.2.3, 3.2.4, 3.2.6, 3.3.1, 3.3.2, 3.3.3, 3.3.4, 3.3.7, 3.3.8, 4.1.2, 4.1.3): Assess content applicability and remaining A/AA criteria in the real application: orientation, language, timing, flashing, audio, shortcuts, gestures/cancellation, navigation/help consistency, error prevention and authentication. No N/A or failure inferred from a missing app. **NOT VERIFIED**.

## Полная матрица55действующих A/AA критериев WCAG2.2

| SC | Criterion | Status |
|---|---|---|
| 1.1.1 | Non-text Content | NOT VERIFIED |
| 1.2.1 | Audio-only and Video-only | NOT VERIFIED |
| 1.2.2 | Captions Prerecorded | NOT VERIFIED |
| 1.2.3 | Audio Description or Media Alternative | NOT VERIFIED |
| 1.2.4 | Captions Live | NOT VERIFIED |
| 1.2.5 | Audio Description Prerecorded | NOT VERIFIED |
| 1.3.1 | Info and Relationships | NOT VERIFIED |
| 1.3.2 | Meaningful Sequence | NOT VERIFIED |
| 1.3.3 | Sensory Characteristics | NOT VERIFIED |
| 1.3.4 | Orientation | NOT VERIFIED |
| 1.3.5 | Identify Input Purpose | NOT VERIFIED |
| 1.4.1 | Use of Color | NOT VERIFIED |
| 1.4.2 | Audio Control | NOT VERIFIED |
| 1.4.3 | Contrast Minimum | measured-fail-and-indeterminate |
| 1.4.4 | Resize Text | NOT VERIFIED |
| 1.4.5 | Images of Text | NOT VERIFIED |
| 1.4.10 | Reflow | NOT VERIFIED |
| 1.4.11 | Non-text Contrast | measured-low-pairs-essentiality-conditional-and-indeterminate |
| 1.4.12 | Text Spacing | NOT VERIFIED |
| 1.4.13 | Content on Hover or Focus | NOT VERIFIED |
| 2.1.1 | Keyboard | NOT VERIFIED |
| 2.1.2 | No Keyboard Trap | NOT VERIFIED |
| 2.1.4 | Character Key Shortcuts | NOT VERIFIED |
| 2.2.1 | Timing Adjustable | NOT VERIFIED |
| 2.2.2 | Pause Stop Hide | NOT VERIFIED |
| 2.3.1 | Three Flashes or Below Threshold | NOT VERIFIED |
| 2.4.1 | Bypass Blocks | NOT VERIFIED |
| 2.4.2 | Page Titled | NOT VERIFIED |
| 2.4.3 | Focus Order | NOT VERIFIED |
| 2.4.4 | Link Purpose In Context | NOT VERIFIED |
| 2.4.5 | Multiple Ways | NOT VERIFIED |
| 2.4.6 | Headings and Labels | NOT VERIFIED |
| 2.4.7 | Focus Visible | NOT VERIFIED |
| 2.4.11 | Focus Not Obscured Minimum | NOT VERIFIED |
| 2.5.1 | Pointer Gestures | NOT VERIFIED |
| 2.5.2 | Pointer Cancellation | NOT VERIFIED |
| 2.5.3 | Label in Name | NOT VERIFIED |
| 2.5.4 | Motion Actuation | NOT VERIFIED |
| 2.5.7 | Dragging Movements | NOT VERIFIED |
| 2.5.8 | Target Size Minimum | measured-wrapper-geometry-exceptions-NOT-VERIFIED |
| 3.1.1 | Language of Page | NOT VERIFIED |
| 3.1.2 | Language of Parts | NOT VERIFIED |
| 3.2.1 | On Focus | NOT VERIFIED |
| 3.2.2 | On Input | NOT VERIFIED |
| 3.2.3 | Consistent Navigation | NOT VERIFIED |
| 3.2.4 | Consistent Identification | NOT VERIFIED |
| 3.2.6 | Consistent Help | NOT VERIFIED |
| 3.3.1 | Error Identification | NOT VERIFIED |
| 3.3.2 | Labels or Instructions | NOT VERIFIED |
| 3.3.3 | Error Suggestion | NOT VERIFIED |
| 3.3.4 | Error Prevention Legal Financial Data | NOT VERIFIED |
| 3.3.7 | Redundant Entry | NOT VERIFIED |
| 3.3.8 | Accessible Authentication Minimum | NOT VERIFIED |
| 4.1.2 | Name Role Value | NOT VERIFIED |
| 4.1.3 | Status Messages | NOT VERIFIED |

4.1.1Parsing исключён из WCAG2.2; AAA2.5.5не включён как AA gate. Неизвестная применимость критериев (например live captions/authentication) не заменяется на N/A без настоящего содержания/реализации.

## Проверки и передача

PASS: SHA256/bytes/revision/ranges/IDs/parentgraph/visible-text coverage; geometry/opacities; unrounded blue/red threshold oracles; group-opacity и nested-alpha oracles; every failing/indeterminate text ID mapped exactly once to its category group; unique stable hash finding IDs; all shape references in current full-style scope;55criterion matrix; skill JSONschema и derived highOrMedium; ссылки и no-topNcoverage. Export/runtime/network/code проверки не запускались и не объявлены PASS.

[Отчёт JSON](<accessibility-audit-2066.json>), [весь inventory](<accessibility-inventory-2066.json>), [operational Python helper](<audit_accessibility_2066.py>). Helper использует только локальные входы; исходные исторические helper/report не изменены. Local ledger отражён в обоих JSON; in-file ledger запрещён, не изменялся.

**Следующее действие / владелец:** lead сверяет measured failures и conditional owner decisions с token audit и представляет пользователю точный список на согласование. До согласования canvas/token/component/state не менять. Code-only checks остаются критериями будущей реализации, не разрешением её начать.
