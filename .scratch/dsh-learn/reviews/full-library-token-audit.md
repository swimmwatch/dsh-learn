# Full-library token governance audit — COMPLETE

**Assessment complete; governance FAILS.** Ready for owner review, not screen construction. No mutation or auto-fix was performed.

Severity findings (groups, not shapes): **High 0 / Medium 189 / Low 64**. Low includes role-review proposals and retained unused/duplicate observations; it is not all blocking debt.

## Evidence and actual coverage

Source: [complete snapshot](<full-library-audit-snapshot.json>), 5,229,735 bytes, SHA-256 `afa751259e0f6f38ec85218943e973caaace5dee9774f980cbc337f0788e82fb`. Loaded in full with Python `json.load`, not reconstructed from tool output.
File `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, page `585ce1b5-f426-8075-8008-ea64d1615f4a`; active captured set `modes/light`.

- 2,707 rows: **2,590 visible styles assessed**, 117 hidden-self/ancestor shapes retained but excluded from visible style verdict.
- All **363 tokens / 13 sets / 240 assets**; 290 active and 73 inactive-mode records.
- All **10,672 bindings** (10,344 visible + 328 hidden); **136 nested alias reference occurrences**, including 104 active-definition edges.
- **2,588 groups / 38,307 property occurrences**: 960 bound groups, 1,628 raw groups; 1,461 groups excluding size/constraints.
- 1,918 fills, 300 strokes, 2,590 shadow arrays (83 entries), 1,210 scalar text records. Image fills are not raw color defects.
- 13 owner families plus shared galleries/title = 17 root labels. All 13 previously accepted static matrices remain accepted; historical partial build notes are not current matrix failures.

### Grouping and property schema

Group = family + property + current serialized value (full paint alpha/metadata retained) + token name/null. Each visible non-null slot counts once. Four corners and four margins are separate slots; empty `shadow[]` counts once and is valid. Width/height/constraints are included but not treated as spacing. Coordinates are preserved, not rounded. Aggregate margin getters are retained, not double-counted over sides.

**1352, 1107 and this audit count use different inclusion/grouping definitions, not independent expectations.** No count was forced to equal another definition. Full IDs, source rows, raw/bound groups, candidates, classifications and references are in the [complete inventory](<full-library-token-inventory.json>).

| Property | Bound groups | Bound occurrences | Raw groups | Raw occurrences |
|---|---:|---:|---:|---:|
| borderRadiusBottomLeft | 43 | 519 | 20 | 693 |
| borderRadiusBottomRight | 43 | 519 | 20 | 693 |
| borderRadiusTopLeft | 43 | 519 | 20 | 693 |
| borderRadiusTopRight | 43 | 519 | 20 | 693 |
| columnGap | 35 | 301 | 34 | 772 |
| fill | 178 | 1905 | 5 | 13 |
| fontFamily | 19 | 1150 | 5 | 60 |
| fontSize | 53 | 1157 | 8 | 53 |
| fontWeight | 13 | 112 | 21 | 1098 |
| height | 49 | 397 | 355 | 2193 |
| layoutItemMaxW | 1 | 1 | 0 | 0 |
| layoutItemMinH | 3 | 19 | 8 | 24 |
| layoutItemMinW | 1 | 1 | 1 | 2 |
| lineHeight | 0 | 0 | 73 | 1210 |
| marginBottom | 9 | 80 | 16 | 2234 |
| marginLeft | 10 | 82 | 18 | 2232 |
| marginRight | 8 | 79 | 16 | 2235 |
| marginTop | 10 | 84 | 20 | 2230 |
| opacity | 22 | 196 | 19 | 2394 |
| paddingBottom | 45 | 376 | 48 | 697 |
| paddingLeft | 60 | 458 | 51 | 615 |
| paddingRight | 58 | 456 | 52 | 617 |
| paddingTop | 45 | 378 | 49 | 695 |
| rowGap | 45 | 337 | 35 | 736 |
| shadow | 11 | 30 | 17 | 2560 |
| strokeColor | 54 | 300 | 0 | 0 |
| strokeWidth | 36 | 235 | 11 | 65 |
| width | 23 | 134 | 686 | 2456 |

## Conformance verdicts

- **Captured alias/binding resolution: PASS.** No missing name, cyclic reference or null definition in either offline Light/Dark definition graph; every captured shape binding resolves. Empty shadow tokens are valid.
- **Bound value consistency: PASS with explicit serialization tolerance.** All bindings match recursively source-resolved values exactly or within captured paint-alpha serialization tolerance. Alpha is resolved from original token values; the API `resolved` field can discard it. Tolerant matches are never advertised as exact swaps.
- **Semantic governance/raw values: FAIL.** Medium groups are concrete existing-role repairs or non-exact owner preview decisions. Low groups with no established role remain explicit proposals, not made-up semantic swaps.
- **Grid:** 123 non-4px spacing groups / 956 occurrences, all source/approved-preview values; **0 proven unapproved grid violations**. A missing binding can still require repair while its source geometry stays unchanged. No rounding is authorized.
- **Unused:** 32 unreachable token records by the defined visible transitive reachability test; metadata mirrors, planned palette and preview roles are retained. No deletion recommendation.
- **Duplicates:** 155 per-context equal-value groups; 73 intentional Light/Dark same-name pairs. Distinct semantic roles must not be merged by HEX or number.
- **Reuse:** all registered IDs resolve. Main/copy counts are node flags, not unique assets. No detached instance is proven; historical detach provenance is absent, so no false detach-conformance pass.

## Concrete owner fix groups

**248 owner groups / 517 distinct shapes / 1428 property occurrences**: 187 exact existing-candidate groups, 2 non-exact decisions, 59 groups with no established existing semantic candidate. These are grouped findings, not 248 components or all raw values.

Every row below is an exact finite owner group. All shape IDs are listed; properties are not inferred from a count. `exact=true` means value equality only, not authority to mutate. Existing candidate `none` means an explicit owner role decision/proposal is required. Preserve source values, shared assets, host inheritance and alpha.

| Owner | Fix groups | Distinct shapes | Property occurrences |
|---|---:|---:|---:|
| Checkbox, Radio, Switch | 14 | 41 | 104 |
| CodeBlock и inline code | 7 | 30 | 33 |
| Dialog, Tooltip, Popover и общие состояния | 56 | 82 | 182 |
| Input, Textarea, поиск, числовой ввод | 9 | 29 | 36 |
| ReferenceChip, вложения и источники | 18 | 25 | 78 |
| Select и Combobox | 17 | 33 | 86 |
| Tabs и переключатели разделов | 17 | 25 | 100 |
| gallery-title | 4 | 1 | 4 |
| Навигация курса, Tree и breadcrumbs | 12 | 35 | 89 |
| Программирование, SQL, данные, HTML / CSS, Парсонс | 17 | 52 | 201 |
| Прогресс, баллы, попытки и feedback | 13 | 53 | 151 |
| Текст и Markdown урока | 23 | 39 | 79 |
| Формулы и медиа урока | 20 | 43 | 175 |
| Формы базовых практик | 21 | 29 | 110 |

### TG-001 · Medium · Checkbox, Radio, Switch
- Property: `columnGap`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab3723be569`.

### TG-002 · Medium · Checkbox, Radio, Switch
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb103f6fc100`, `644554f3-9c28-803f-8008-eb1074d42c07`, `644554f3-9c28-803f-8008-eb2a87501543`, `644554f3-9c28-803f-8008-eb2c6f68e9ee`, `644554f3-9c28-803f-8008-eb2c8ab4cea1`, `644554f3-9c28-803f-8008-eb2d22642a7d`.

### TG-003 · Medium · Checkbox, Radio, Switch
- Property: `paddingBottom`; current: `2`; unbound.
- Existing semantic candidate: `learn.choice.inset.track`; **exact=true**, confidence **medium**.
- Issue/impact: Source Switch 2px track inset is approved geometry; only repair the missing binding to its own existing role, never round it. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaadc81a19d6`, `e24280e9-9035-8039-8008-eaadea50f7f5`, `e24280e9-9035-8039-8008-eaadfc809a9f`, `e24280e9-9035-8039-8008-eab2ddbdd94f`, `e24280e9-9035-8039-8008-eab2e9c19856`, `e24280e9-9035-8039-8008-eab2f59423bd`, `e24280e9-9035-8039-8008-eab3003752af`, `e24280e9-9035-8039-8008-eab30b684320`, `e24280e9-9035-8039-8008-eab31f0c8cef`, `e24280e9-9035-8039-8008-eab33b36cfdc`, `e24280e9-9035-8039-8008-eab3731da4bb`, `e24280e9-9035-8039-8008-eab37323d654`.

### TG-004 · Medium · Checkbox, Radio, Switch
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad0429bd64`.

### TG-005 · Medium · Checkbox, Radio, Switch
- Property: `paddingLeft`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb103f6fc100`, `644554f3-9c28-803f-8008-eb1074d42c07`, `644554f3-9c28-803f-8008-eb2a87501543`, `644554f3-9c28-803f-8008-eb2c6f68e9ee`, `644554f3-9c28-803f-8008-eb2c8ab4cea1`, `644554f3-9c28-803f-8008-eb2d22642a7d`.

### TG-006 · Medium · Checkbox, Radio, Switch
- Property: `paddingLeft`; current: `2`; unbound.
- Existing semantic candidate: `learn.choice.inset.track`; **exact=true**, confidence **medium**.
- Issue/impact: Source Switch 2px track inset is approved geometry; only repair the missing binding to its own existing role, never round it. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaadc81a19d6`, `e24280e9-9035-8039-8008-eaadea50f7f5`, `e24280e9-9035-8039-8008-eaadfc809a9f`, `e24280e9-9035-8039-8008-eab2ddbdd94f`, `e24280e9-9035-8039-8008-eab2e9c19856`, `e24280e9-9035-8039-8008-eab2f59423bd`, `e24280e9-9035-8039-8008-eab3003752af`, `e24280e9-9035-8039-8008-eab30b684320`, `e24280e9-9035-8039-8008-eab31f0c8cef`, `e24280e9-9035-8039-8008-eab33b36cfdc`, `e24280e9-9035-8039-8008-eab3731da4bb`, `e24280e9-9035-8039-8008-eab37323d654`.

### TG-007 · Medium · Checkbox, Radio, Switch
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad0429bd64`.

### TG-008 · Medium · Checkbox, Radio, Switch
- Property: `paddingRight`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb103f6fc100`, `644554f3-9c28-803f-8008-eb1074d42c07`, `644554f3-9c28-803f-8008-eb2a87501543`, `644554f3-9c28-803f-8008-eb2c6f68e9ee`, `644554f3-9c28-803f-8008-eb2c8ab4cea1`, `644554f3-9c28-803f-8008-eb2d22642a7d`.

### TG-009 · Medium · Checkbox, Radio, Switch
- Property: `paddingRight`; current: `2`; unbound.
- Existing semantic candidate: `learn.choice.inset.track`; **exact=true**, confidence **medium**.
- Issue/impact: Source Switch 2px track inset is approved geometry; only repair the missing binding to its own existing role, never round it. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaadc81a19d6`, `e24280e9-9035-8039-8008-eaadea50f7f5`, `e24280e9-9035-8039-8008-eaadfc809a9f`, `e24280e9-9035-8039-8008-eab2ddbdd94f`, `e24280e9-9035-8039-8008-eab2e9c19856`, `e24280e9-9035-8039-8008-eab2f59423bd`, `e24280e9-9035-8039-8008-eab3003752af`, `e24280e9-9035-8039-8008-eab30b684320`, `e24280e9-9035-8039-8008-eab31f0c8cef`, `e24280e9-9035-8039-8008-eab33b36cfdc`, `e24280e9-9035-8039-8008-eab3731da4bb`, `e24280e9-9035-8039-8008-eab37323d654`.

### TG-010 · Medium · Checkbox, Radio, Switch
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad0429bd64`.

### TG-011 · Medium · Checkbox, Radio, Switch
- Property: `paddingTop`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb103f6fc100`, `644554f3-9c28-803f-8008-eb1074d42c07`, `644554f3-9c28-803f-8008-eb2a87501543`, `644554f3-9c28-803f-8008-eb2c6f68e9ee`, `644554f3-9c28-803f-8008-eb2c8ab4cea1`, `644554f3-9c28-803f-8008-eb2d22642a7d`.

### TG-012 · Medium · Checkbox, Radio, Switch
- Property: `paddingTop`; current: `2`; unbound.
- Existing semantic candidate: `learn.choice.inset.track`; **exact=true**, confidence **medium**.
- Issue/impact: Source Switch 2px track inset is approved geometry; only repair the missing binding to its own existing role, never round it. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaadc81a19d6`, `e24280e9-9035-8039-8008-eaadea50f7f5`, `e24280e9-9035-8039-8008-eaadfc809a9f`, `e24280e9-9035-8039-8008-eab2ddbdd94f`, `e24280e9-9035-8039-8008-eab2e9c19856`, `e24280e9-9035-8039-8008-eab2f59423bd`, `e24280e9-9035-8039-8008-eab3003752af`, `e24280e9-9035-8039-8008-eab30b684320`, `e24280e9-9035-8039-8008-eab31f0c8cef`, `e24280e9-9035-8039-8008-eab33b36cfdc`, `e24280e9-9035-8039-8008-eab3731da4bb`, `e24280e9-9035-8039-8008-eab37323d654`.

### TG-013 · Medium · Checkbox, Radio, Switch
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad0429bd64`.

### TG-014 · Medium · Checkbox, Radio, Switch
- Property: `rowGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb103f6fc100`, `644554f3-9c28-803f-8008-eb1074d42c07`, `644554f3-9c28-803f-8008-eb2a87501543`, `644554f3-9c28-803f-8008-eb2c6f68e9ee`, `644554f3-9c28-803f-8008-eb2c8ab4cea1`, `644554f3-9c28-803f-8008-eb2d22642a7d`, `e24280e9-9035-8039-8008-eab02ead3722`, `e24280e9-9035-8039-8008-eab032389d28`, `e24280e9-9035-8039-8008-eab03674c089`, `e24280e9-9035-8039-8008-eab03b288f99`, `e24280e9-9035-8039-8008-eab0e2a696d2`, `e24280e9-9035-8039-8008-eab1478ad146`, `e24280e9-9035-8039-8008-eab17429dca4`, `e24280e9-9035-8039-8008-eab1be13019d`, `e24280e9-9035-8039-8008-eab20f01679d`, `e24280e9-9035-8039-8008-eab25ddab58a`, `e24280e9-9035-8039-8008-eab26ff4ccff`, `e24280e9-9035-8039-8008-eab2dd4e9ea4`, `e24280e9-9035-8039-8008-eab2e98296df`, `e24280e9-9035-8039-8008-eab2f533dd75`, `e24280e9-9035-8039-8008-eab2ffafd642`, `e24280e9-9035-8039-8008-eab30af1781d`, `e24280e9-9035-8039-8008-eab31ec385f7`, `e24280e9-9035-8039-8008-eab33aac9d67`, `e24280e9-9035-8039-8008-eab36755641f`, `e24280e9-9035-8039-8008-eab367c31546`, `e24280e9-9035-8039-8008-eab368826d8c`.

### TG-015 · Medium · CodeBlock и inline code
- Property: `columnGap`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1013a35bba`, `644554f3-9c28-803f-8008-eb101f64ce02`, `644554f3-9c28-803f-8008-eb1024841384`, `644554f3-9c28-803f-8008-eb1047ab7a43`, `644554f3-9c28-803f-8008-eb10527f5b49`, `644554f3-9c28-803f-8008-eb10595a6ced`, `644554f3-9c28-803f-8008-eb106bcdcfee`, `644554f3-9c28-803f-8008-eb1073a50000`, `644554f3-9c28-803f-8008-eb1908170d64`.

### TG-016 · Medium · CodeBlock и inline code
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad04ad1a0b`.

### TG-017 · Medium · CodeBlock и inline code
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad04ad1a0b`.

### TG-018 · Medium · CodeBlock и inline code
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad04ad1a0b`.

### TG-019 · Medium · CodeBlock и inline code
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad04ad1a0b`.

### TG-020 · Medium · CodeBlock и inline code
- Property: `rowGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1013f978b5`, `644554f3-9c28-803f-8008-eb1014e55540`, `644554f3-9c28-803f-8008-eb101fd085a9`, `644554f3-9c28-803f-8008-eb1021193cf6`, `644554f3-9c28-803f-8008-eb1024dcc859`, `644554f3-9c28-803f-8008-eb1025ab9167`, `644554f3-9c28-803f-8008-eb1048420ca3`, `644554f3-9c28-803f-8008-eb10495572c8`, `644554f3-9c28-803f-8008-eb1052d7418b`, `644554f3-9c28-803f-8008-eb1053a28cef`, `644554f3-9c28-803f-8008-eb1059b9e2f4`, `644554f3-9c28-803f-8008-eb105ab6797d`, `644554f3-9c28-803f-8008-eb106c24e83a`, `644554f3-9c28-803f-8008-eb106ced8152`, `644554f3-9c28-803f-8008-eb107406e048`, `644554f3-9c28-803f-8008-eb190825d1ae`, `644554f3-9c28-803f-8008-eb192dc6a401`, `e24280e9-9035-8039-8008-eaae2b1058db`.

### TG-021 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusBottomLeft`; current: `16`; unbound.
- Existing semantic candidate: `dsh.radius.lg`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22b50c121c`.

### TG-022 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusBottomLeft`; current: `4`; unbound.
- Existing semantic candidate: `dsh.radius.xs`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22690b4fb5`, `644554f3-9c28-803f-8008-eb5658736a80`.

### TG-023 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusBottomLeft`; current: `8`; unbound.
- Existing semantic candidate: `dsh.radius.sm`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de0f8430e`.

### TG-024 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusBottomRight`; current: `16`; unbound.
- Existing semantic candidate: `dsh.radius.lg`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22b50c121c`.

### TG-025 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusBottomRight`; current: `4`; unbound.
- Existing semantic candidate: `dsh.radius.xs`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22690b4fb5`, `644554f3-9c28-803f-8008-eb5658736a80`.

### TG-026 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusBottomRight`; current: `8`; unbound.
- Existing semantic candidate: `dsh.radius.sm`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de0f8430e`.

### TG-027 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusTopLeft`; current: `16`; unbound.
- Existing semantic candidate: `dsh.radius.lg`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22b50c121c`.

### TG-028 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusTopLeft`; current: `4`; unbound.
- Existing semantic candidate: `dsh.radius.xs`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22690b4fb5`, `644554f3-9c28-803f-8008-eb5658736a80`.

### TG-029 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusTopLeft`; current: `8`; unbound.
- Existing semantic candidate: `dsh.radius.sm`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de0f8430e`.

### TG-030 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusTopRight`; current: `16`; unbound.
- Existing semantic candidate: `dsh.radius.lg`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22b50c121c`.

### TG-031 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusTopRight`; current: `4`; unbound.
- Existing semantic candidate: `dsh.radius.xs`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22690b4fb5`, `644554f3-9c28-803f-8008-eb5658736a80`.

### TG-032 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `borderRadiusTopRight`; current: `8`; unbound.
- Existing semantic candidate: `dsh.radius.sm`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de0f8430e`.

### TG-033 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `columnGap`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22dcf64fcb`, `644554f3-9c28-803f-8008-eb22dead801d`, `644554f3-9c28-803f-8008-eb22f7977bfa`, `644554f3-9c28-803f-8008-eb2c9355e6ca`, `644554f3-9c28-803f-8008-eb2c957c31f0`, `644554f3-9c28-803f-8008-eb52a70aa1b5`.

### TG-034 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `columnGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb2268ce2734`, `e24280e9-9035-8039-8008-eab04d1f1aa5`, `e24280e9-9035-8039-8008-eab10071ec30`, `e24280e9-9035-8039-8008-eab11d9a7e19`.

### TG-035 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `fontFamily`; current: `"Inter"`; unbound.
- Existing semantic candidate: `dsh.font.text.family`; **exact=true**, confidence **high**.
- Issue/impact: Use the existing code/UI preview family role; retain host font inheritance in implementation. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb0fe440e395`, `644554f3-9c28-803f-8008-eb0ffb149b81`, `644554f3-9c28-803f-8008-eb1de11ab6ce`, `644554f3-9c28-803f-8008-eb1e30187f79`, `644554f3-9c28-803f-8008-eb2236dcae19`, `644554f3-9c28-803f-8008-eb22379df811`, `644554f3-9c28-803f-8008-eb22420e06a9`, `644554f3-9c28-803f-8008-eb224acf52ee`, `644554f3-9c28-803f-8008-eb2268f1eae3`, `644554f3-9c28-803f-8008-eb22692d4c91`, `644554f3-9c28-803f-8008-eb22a365150d`, `644554f3-9c28-803f-8008-eb22a431849a`, `644554f3-9c28-803f-8008-eb22a515a05a`, `644554f3-9c28-803f-8008-eb22b576d774`, `644554f3-9c28-803f-8008-eb22b5a6fa9d`, `644554f3-9c28-803f-8008-eb22c0578b16`, `644554f3-9c28-803f-8008-eb22ecc4b238`, `644554f3-9c28-803f-8008-eb22edbb390a`, `644554f3-9c28-803f-8008-eb22ee6cd65f`, `644554f3-9c28-803f-8008-eb2c6aec9bd4`, `644554f3-9c28-803f-8008-eb2c6c1b13a8`, `644554f3-9c28-803f-8008-eb2c6ccd1c99`, `644554f3-9c28-803f-8008-eb2c7853ab52`, `644554f3-9c28-803f-8008-eb2c7942cefe`, `644554f3-9c28-803f-8008-eb52a72957f1`, `644554f3-9c28-803f-8008-eb52b5ea49c7`, `644554f3-9c28-803f-8008-eb52c3e54e50`, `644554f3-9c28-803f-8008-eb52c577b4bd`, `644554f3-9c28-803f-8008-eb5658736a81`, `644554f3-9c28-803f-8008-eb566e4732a4`.

### TG-036 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `fontSize`; current: `"14"`; unbound.
- Existing semantic candidate: `dsh.font.text.size`; **exact=true**, confidence **high**.
- Issue/impact: Exact existing UI/body-inline-code size role applies; bind without rounding source typography. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb0ffb149b81`, `644554f3-9c28-803f-8008-eb22b576d774`, `644554f3-9c28-803f-8008-eb22b5a6fa9d`, `644554f3-9c28-803f-8008-eb52a72957f1`, `644554f3-9c28-803f-8008-eb52b5ea49c7`, `644554f3-9c28-803f-8008-eb52c3e54e50`, `644554f3-9c28-803f-8008-eb52c577b4bd`.

### TG-037 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `marginTop`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab1006c7bd6`, `e24280e9-9035-8039-8008-eab11d972756`.

### TG-038 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad88e17da6`.

### TG-039 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `learn.overlays.toast.padding.block`; **exact=true**, confidence **medium**.
- Issue/impact: Toast inset matches its component token exactly; binding-only repair. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1e2fe657d5`, `644554f3-9c28-803f-8008-eb22b50c121c`.

### TG-040 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `learn.overlays.modal.header.bottom`; **exact=true**, confidence **medium**.
- Issue/impact: Modal header source inset is already represented by an exact owner token; preserve its value. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab0409f7f34`.

### TG-041 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb3520fc1a49`, `e24280e9-9035-8039-8008-eaad05365601`, `e24280e9-9035-8039-8008-eab04040ef22`.

### TG-042 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `learn.overlays.modal.inset`; **exact=true**, confidence **medium**.
- Issue/impact: RiskConfirmation uses the documented Modal inset; preserve source grouping and value. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab0fee977f2`, `e24280e9-9035-8039-8008-eab11bf830ef`.

### TG-043 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingBottom`; current: `3`; unbound.
- Existing semantic candidate: `learn.overlays.tooltip.padding.block`; **exact=true**, confidence **medium**.
- Issue/impact: Tooltip has a matching source-role token; binding-only repair, preserving approved 3/7px geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de0f8430e`, `644554f3-9c28-803f-8008-eb2241fed909`, `644554f3-9c28-803f-8008-eb224ab6cd2a`, `644554f3-9c28-803f-8008-eb2268ce2734`, `644554f3-9c28-803f-8008-eb56579670c7`, `644554f3-9c28-803f-8008-eb566e4732a3`.

### TG-044 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingBottom`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Inline-media inset has an exact compact layout candidate; owner must confirm source role before binding. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb52a753e7a4`.

### TG-045 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingLeft`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad88e17da6`.

### TG-046 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingLeft`; current: `16`; unbound.
- Existing semantic candidate: `learn.overlays.toast.padding.inline`; **exact=true**, confidence **medium**.
- Issue/impact: Toast inset matches its component token exactly; binding-only repair. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1e2fe657d5`, `644554f3-9c28-803f-8008-eb22b50c121c`.

### TG-047 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb3520fc1a49`, `e24280e9-9035-8039-8008-eaad05365601`, `e24280e9-9035-8039-8008-eab0409f7f34`, `e24280e9-9035-8039-8008-eab041c2c6bf`, `e24280e9-9035-8039-8008-eab04d1f1aa5`.

### TG-048 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `learn.overlays.modal.inset`; **exact=true**, confidence **medium**.
- Issue/impact: RiskConfirmation uses the documented Modal inset; preserve source grouping and value. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab0fee977f2`, `e24280e9-9035-8039-8008-eab11bf830ef`.

### TG-049 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingLeft`; current: `7`; unbound.
- Existing semantic candidate: `learn.overlays.tooltip.padding.inline`; **exact=true**, confidence **medium**.
- Issue/impact: Tooltip has a matching source-role token; binding-only repair, preserving approved 3/7px geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de0f8430e`, `644554f3-9c28-803f-8008-eb2241fed909`, `644554f3-9c28-803f-8008-eb224ab6cd2a`, `644554f3-9c28-803f-8008-eb566e4732a3`.

### TG-050 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingLeft`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Inline-media inset has an exact compact layout candidate; owner must confirm source role before binding. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb52a753e7a4`.

### TG-051 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingRight`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad88e17da6`.

### TG-052 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingRight`; current: `14`; unbound.
- Existing semantic candidate: `learn.overlays.modal.header.end`; **exact=true**, confidence **medium**.
- Issue/impact: Modal header source inset is already represented by an exact owner token; preserve its value. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab0409f7f34`.

### TG-053 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingRight`; current: `16`; unbound.
- Existing semantic candidate: `learn.overlays.toast.padding.inline`; **exact=true**, confidence **medium**.
- Issue/impact: Toast inset matches its component token exactly; binding-only repair. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1e2fe657d5`, `644554f3-9c28-803f-8008-eb22b50c121c`.

### TG-054 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb3520fc1a49`, `e24280e9-9035-8039-8008-eaad05365601`, `e24280e9-9035-8039-8008-eab041c2c6bf`, `e24280e9-9035-8039-8008-eab04d1f1aa5`.

### TG-055 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `learn.overlays.modal.inset`; **exact=true**, confidence **medium**.
- Issue/impact: RiskConfirmation uses the documented Modal inset; preserve source grouping and value. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab0fee977f2`, `e24280e9-9035-8039-8008-eab11bf830ef`.

### TG-056 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingRight`; current: `7`; unbound.
- Existing semantic candidate: `learn.overlays.tooltip.padding.inline`; **exact=true**, confidence **medium**.
- Issue/impact: Tooltip has a matching source-role token; binding-only repair, preserving approved 3/7px geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de0f8430e`, `644554f3-9c28-803f-8008-eb2241fed909`, `644554f3-9c28-803f-8008-eb224ab6cd2a`, `644554f3-9c28-803f-8008-eb2268ce2734`, `644554f3-9c28-803f-8008-eb566e4732a3`.

### TG-057 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingRight`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Inline-media inset has an exact compact layout candidate; owner must confirm source role before binding. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb52a753e7a4`.

### TG-058 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingTop`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad88e17da6`.

### TG-059 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingTop`; current: `12`; unbound.
- Existing semantic candidate: `learn.overlays.toast.padding.block`; **exact=true**, confidence **medium**.
- Issue/impact: Toast inset matches its component token exactly; binding-only repair. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1e2fe657d5`, `644554f3-9c28-803f-8008-eb22b50c121c`.

### TG-060 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingTop`; current: `22`; unbound.
- Existing semantic candidate: `learn.overlays.modal.header.top`; **exact=true**, confidence **medium**.
- Issue/impact: Modal header source inset is already represented by an exact owner token; preserve its value. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab0409f7f34`.

### TG-061 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb3520fc1a49`, `e24280e9-9035-8039-8008-eaad05365601`.

### TG-062 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `learn.overlays.modal.inset`; **exact=true**, confidence **medium**.
- Issue/impact: RiskConfirmation uses the documented Modal inset; preserve source grouping and value. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab0fee977f2`, `e24280e9-9035-8039-8008-eab11bf830ef`.

### TG-063 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingTop`; current: `3`; unbound.
- Existing semantic candidate: `learn.overlays.tooltip.padding.block`; **exact=true**, confidence **medium**.
- Issue/impact: Tooltip has a matching source-role token; binding-only repair, preserving approved 3/7px geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de0f8430e`, `644554f3-9c28-803f-8008-eb2241fed909`, `644554f3-9c28-803f-8008-eb224ab6cd2a`, `644554f3-9c28-803f-8008-eb2268ce2734`, `644554f3-9c28-803f-8008-eb56579670c7`, `644554f3-9c28-803f-8008-eb566e4732a3`.

### TG-064 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingTop`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Inline-media inset has an exact compact layout candidate; owner must confirm source role before binding. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb52a753e7a4`.

### TG-065 · Medium · Dialog, Tooltip, Popover и общие состояния
- Property: `rowGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb2236cfc59a`, `644554f3-9c28-803f-8008-eb2237857235`, `644554f3-9c28-803f-8008-eb22a35344f4`, `644554f3-9c28-803f-8008-eb22a4218ec0`, `644554f3-9c28-803f-8008-eb22a50478bc`, `644554f3-9c28-803f-8008-eb22c03f7f7c`, `644554f3-9c28-803f-8008-eb22ecafede2`, `644554f3-9c28-803f-8008-eb22edac67fd`, `644554f3-9c28-803f-8008-eb22ee5f249b`, `644554f3-9c28-803f-8008-eb2b1f841593`, `644554f3-9c28-803f-8008-eb2b2ae92bb3`, `644554f3-9c28-803f-8008-eb2c6acc5ccb`, `644554f3-9c28-803f-8008-eb2c6c05832b`, `644554f3-9c28-803f-8008-eb2c6cb784dc`, `644554f3-9c28-803f-8008-eb2c783df3fd`, `644554f3-9c28-803f-8008-eb2c7920d2b4`, `644554f3-9c28-803f-8008-eb52a71cfc2f`, `644554f3-9c28-803f-8008-eb52c3d0fd8b`, `644554f3-9c28-803f-8008-eb566e0d7236`.

### TG-066 · Medium · Input, Textarea, поиск, числовой ввод
- Property: `columnGap`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb21ff36402f`.

### TG-067 · Medium · Input, Textarea, поиск, числовой ввод
- Property: `fill`; current: `{"fillColor":"#0f1115","fillColorGradient":null,"fillColorRefFile":null,"fillColorRefId":null,"fillImage":null,"fillOpacity":1}`; unbound.
- Existing semantic candidate: `dsh.color.text.primary`; **exact=true**, confidence **high**.
- Issue/impact: Actual saved input/textarea value is primary text (including two stale placeholder layer names with filled content). Bind without changing paint. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab160a1dc88`, `e24280e9-9035-8039-8008-eab166ef64b6`, `e24280e9-9035-8039-8008-eab16e4cb861`, `e24280e9-9035-8039-8008-eab17367b8eb`, `e24280e9-9035-8039-8008-eab17851a5a9`.

### TG-068 · Medium · Input, Textarea, поиск, числовой ввод
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc50cb5ec`, `e24280e9-9035-8039-8008-eab0900c7002`.

### TG-069 · Medium · Input, Textarea, поиск, числовой ввод
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc50cb5ec`, `e24280e9-9035-8039-8008-eab0900c7002`.

### TG-070 · Medium · Input, Textarea, поиск, числовой ввод
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc50cb5ec`, `e24280e9-9035-8039-8008-eab0900c7002`.

### TG-071 · Medium · Input, Textarea, поиск, числовой ввод
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc50cb5ec`, `e24280e9-9035-8039-8008-eab0900c7002`.

### TG-072 · Medium · Input, Textarea, поиск, числовой ввод
- Property: `rowGap`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb21ff468d9a`, `644554f3-9c28-803f-8008-eb21ff543004`.

### TG-073 · Medium · Input, Textarea, поиск, числовой ввод
- Property: `rowGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc50cb5ec`.

### TG-074 · Medium · ReferenceChip, вложения и источники
- Property: `fontWeight`; current: `"600"`; unbound.
- Existing semantic candidate: `dsh.font.weight.heading`; **exact=true**, confidence **high**.
- Issue/impact: Owner gallery/ownership heading has raw semibold although the heading-weight role exists. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb104c3ac3bb`, `644554f3-9c28-803f-8008-eb29c8f99b05`, `644554f3-9c28-803f-8008-eb29c90b2cb0`, `644554f3-9c28-803f-8008-eb29c91b45f2`, `644554f3-9c28-803f-8008-eb29c92f0f55`, `644554f3-9c28-803f-8008-eb29c93e8c44`.

### TG-075 · Medium · ReferenceChip, вложения и источники
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14e2378380`, `644554f3-9c28-803f-8008-eb14e2659aca`, `644554f3-9c28-803f-8008-eb14e293b9f3`, `644554f3-9c28-803f-8008-eb14e2bd8a14`, `644554f3-9c28-803f-8008-eb14e2e96cb3`.

### TG-076 · Medium · ReferenceChip, вложения и источники
- Property: `paddingBottom`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1905966ea7`.

### TG-077 · Medium · ReferenceChip, вложения и источники
- Property: `paddingBottom`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb104cf9efa7`, `644554f3-9c28-803f-8008-eb104d92e687`, `644554f3-9c28-803f-8008-eb104e8a362e`, `644554f3-9c28-803f-8008-eb104f57bd16`, `644554f3-9c28-803f-8008-eb104feb9b20`, `644554f3-9c28-803f-8008-eb156a4050cd`, `644554f3-9c28-803f-8008-eb15713a0eef`, `644554f3-9c28-803f-8008-eb1581a7eaa1`, `644554f3-9c28-803f-8008-eb159441b983`, `644554f3-9c28-803f-8008-eb15a0d49ad9`.

### TG-078 · Medium · ReferenceChip, вложения и источники
- Property: `paddingLeft`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14e2378380`, `644554f3-9c28-803f-8008-eb14e2659aca`, `644554f3-9c28-803f-8008-eb14e293b9f3`, `644554f3-9c28-803f-8008-eb14e2bd8a14`, `644554f3-9c28-803f-8008-eb14e2e96cb3`.

### TG-079 · Medium · ReferenceChip, вложения и источники
- Property: `paddingLeft`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1905966ea7`.

### TG-080 · Medium · ReferenceChip, вложения и источники
- Property: `paddingLeft`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb104cf9efa7`, `644554f3-9c28-803f-8008-eb104d92e687`, `644554f3-9c28-803f-8008-eb104e8a362e`, `644554f3-9c28-803f-8008-eb104f57bd16`, `644554f3-9c28-803f-8008-eb104feb9b20`.

### TG-081 · Medium · ReferenceChip, вложения и источники
- Property: `paddingRight`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14e2378380`, `644554f3-9c28-803f-8008-eb14e2659aca`, `644554f3-9c28-803f-8008-eb14e293b9f3`, `644554f3-9c28-803f-8008-eb14e2bd8a14`, `644554f3-9c28-803f-8008-eb14e2e96cb3`.

### TG-082 · Medium · ReferenceChip, вложения и источники
- Property: `paddingRight`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1905966ea7`.

### TG-083 · Medium · ReferenceChip, вложения и источники
- Property: `paddingRight`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb104cf9efa7`, `644554f3-9c28-803f-8008-eb104d92e687`, `644554f3-9c28-803f-8008-eb104e8a362e`, `644554f3-9c28-803f-8008-eb104f57bd16`, `644554f3-9c28-803f-8008-eb104feb9b20`.

### TG-084 · Medium · ReferenceChip, вложения и источники
- Property: `paddingTop`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14e2378380`, `644554f3-9c28-803f-8008-eb14e2659aca`, `644554f3-9c28-803f-8008-eb14e293b9f3`, `644554f3-9c28-803f-8008-eb14e2bd8a14`, `644554f3-9c28-803f-8008-eb14e2e96cb3`.

### TG-085 · Medium · ReferenceChip, вложения и источники
- Property: `paddingTop`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1905966ea7`.

### TG-086 · Medium · ReferenceChip, вложения и источники
- Property: `paddingTop`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb104cf9efa7`, `644554f3-9c28-803f-8008-eb104d92e687`, `644554f3-9c28-803f-8008-eb104e8a362e`, `644554f3-9c28-803f-8008-eb104f57bd16`, `644554f3-9c28-803f-8008-eb104feb9b20`.

### TG-087 · Medium · Select и Combobox
- Property: `columnGap`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad03904399`.

### TG-088 · Medium · Select и Combobox
- Property: `fontFamily`; current: `"Inter Tight"`; unbound.
- Existing semantic candidate: `dsh.font.text.family`; **exact=false**, confidence **medium**.
- Issue/impact: Select state captions use Inter Tight rather than the agreed Inter preview. Current family has no exact family token; confirm preview normalization before binding. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1df9b10d61`, `644554f3-9c28-803f-8008-eb1dfa30750e`, `644554f3-9c28-803f-8008-eb1dfaa7bbe5`, `644554f3-9c28-803f-8008-eb1dfb1f86e7`, `644554f3-9c28-803f-8008-eb1e0545e5a4`, `644554f3-9c28-803f-8008-eb1e0db7c0d6`, `644554f3-9c28-803f-8008-eb1e0e0c53ad`, `644554f3-9c28-803f-8008-eb1e0e5d67c3`, `644554f3-9c28-803f-8008-eb1e0ef37383`, `644554f3-9c28-803f-8008-eb1e0f7cc08b`, `644554f3-9c28-803f-8008-eb1e0fcbfd10`, `644554f3-9c28-803f-8008-eb1e101af5e7`, `644554f3-9c28-803f-8008-eb1e19185058`, `644554f3-9c28-803f-8008-eb222e00cf4d`, `644554f3-9c28-803f-8008-eb4fe633fff9`.

### TG-089 · Medium · Select и Combobox
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1df97f573d`, `644554f3-9c28-803f-8008-eb1dfa009078`, `644554f3-9c28-803f-8008-eb1dfa78e3d2`, `644554f3-9c28-803f-8008-eb1dfaf53c76`, `644554f3-9c28-803f-8008-eb1e05136369`, `644554f3-9c28-803f-8008-eb1e18e29aaa`, `644554f3-9c28-803f-8008-eb222dead236`.

### TG-090 · Medium · Select и Combobox
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad03904399`.

### TG-091 · Medium · Select и Combobox
- Property: `paddingLeft`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1df97f573d`, `644554f3-9c28-803f-8008-eb1dfa009078`, `644554f3-9c28-803f-8008-eb1dfa78e3d2`, `644554f3-9c28-803f-8008-eb1dfaf53c76`, `644554f3-9c28-803f-8008-eb1e05136369`, `644554f3-9c28-803f-8008-eb1e18e29aaa`, `644554f3-9c28-803f-8008-eb222dead236`.

### TG-092 · Medium · Select и Combobox
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad03904399`.

### TG-093 · Medium · Select и Combobox
- Property: `paddingRight`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1df97f573d`, `644554f3-9c28-803f-8008-eb1dfa009078`, `644554f3-9c28-803f-8008-eb1dfa78e3d2`, `644554f3-9c28-803f-8008-eb1dfaf53c76`, `644554f3-9c28-803f-8008-eb1e05136369`, `644554f3-9c28-803f-8008-eb1e18e29aaa`, `644554f3-9c28-803f-8008-eb222dead236`.

### TG-094 · Medium · Select и Combobox
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad03904399`.

### TG-095 · Medium · Select и Combobox
- Property: `paddingTop`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1df97f573d`, `644554f3-9c28-803f-8008-eb1dfa009078`, `644554f3-9c28-803f-8008-eb1dfa78e3d2`, `644554f3-9c28-803f-8008-eb1dfaf53c76`, `644554f3-9c28-803f-8008-eb1e05136369`, `644554f3-9c28-803f-8008-eb1e18e29aaa`, `644554f3-9c28-803f-8008-eb222dead236`.

### TG-096 · Medium · Select и Combobox
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad03904399`.

### TG-097 · Medium · Select и Combobox
- Property: `rowGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1df97f573d`, `644554f3-9c28-803f-8008-eb1dfa009078`, `644554f3-9c28-803f-8008-eb1dfa78e3d2`, `644554f3-9c28-803f-8008-eb1dfaf53c76`, `644554f3-9c28-803f-8008-eb1e05136369`, `644554f3-9c28-803f-8008-eb1e18e29aaa`, `644554f3-9c28-803f-8008-eb222dead236`, `e24280e9-9035-8039-8008-eab093056e70`, `e24280e9-9035-8039-8008-eab11f9c5e24`, `e24280e9-9035-8039-8008-eab127d81560`, `e24280e9-9035-8039-8008-eab14e10edd9`, `e24280e9-9035-8039-8008-eab1f91664d5`, `e24280e9-9035-8039-8008-eab20196ac4b`, `e24280e9-9035-8039-8008-eab20cce4fe2`.

### TG-098 · Medium · Tabs и переключатели разделов
- Property: `columnGap`; current: `2`; unbound.
- Existing semantic candidate: `learn.tabs.control.gap`; **exact=true**, confidence **medium**.
- Issue/impact: Source Control 2px gap is approved geometry; bind its existing role without rounding. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb104ae7234f`, `e24280e9-9035-8039-8008-eaadc13ad6c1`, `e24280e9-9035-8039-8008-eaae04d43ac4`, `e24280e9-9035-8039-8008-eaae0d5fb1f2`, `e24280e9-9035-8039-8008-eaae127beefd`, `e24280e9-9035-8039-8008-eaae243408ee`, `e24280e9-9035-8039-8008-eab17d6e61a5`, `e24280e9-9035-8039-8008-eab25c6771c0`.

### TG-099 · Medium · Tabs и переключатели разделов
- Property: `columnGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1ebf5a2a58`.

### TG-100 · Medium · Tabs и переключатели разделов
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb0fc9ce187f`, `644554f3-9c28-803f-8008-eb0fca28f7b1`, `644554f3-9c28-803f-8008-eb0fca835dd2`, `644554f3-9c28-803f-8008-eb0fcae0eba9`, `644554f3-9c28-803f-8008-eb0fcb74e76e`, `644554f3-9c28-803f-8008-eb1df57cae18`.

### TG-101 · Medium · Tabs и переключатели разделов
- Property: `paddingLeft`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb0fc9ce187f`, `644554f3-9c28-803f-8008-eb0fca28f7b1`, `644554f3-9c28-803f-8008-eb0fca835dd2`, `644554f3-9c28-803f-8008-eb0fcae0eba9`, `644554f3-9c28-803f-8008-eb0fcb74e76e`, `644554f3-9c28-803f-8008-eb1df57cae18`.

### TG-102 · Medium · Tabs и переключатели разделов
- Property: `paddingRight`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb0fc9ce187f`, `644554f3-9c28-803f-8008-eb0fca28f7b1`, `644554f3-9c28-803f-8008-eb0fca835dd2`, `644554f3-9c28-803f-8008-eb0fcae0eba9`, `644554f3-9c28-803f-8008-eb0fcb74e76e`, `644554f3-9c28-803f-8008-eb1df57cae18`.

### TG-103 · Medium · Tabs и переключатели разделов
- Property: `paddingTop`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb0fc9ce187f`, `644554f3-9c28-803f-8008-eb0fca28f7b1`, `644554f3-9c28-803f-8008-eb0fca835dd2`, `644554f3-9c28-803f-8008-eb0fcae0eba9`, `644554f3-9c28-803f-8008-eb0fcb74e76e`, `644554f3-9c28-803f-8008-eb1df57cae18`.

### TG-104 · Medium · Tabs и переключатели разделов
- Property: `rowGap`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1df57cae18`.

### TG-105 · Medium · gallery-title
- Property: `fill`; current: `{"fillColor":"#000000","fillColorGradient":null,"fillColorRefFile":null,"fillColorRefId":null,"fillImage":null,"fillOpacity":1}`; unbound.
- Existing semantic candidate: `presentation.color.guide`; **exact=false**, confidence **medium**.
- Issue/impact: Gallery heading is raw black; presentation.color.guide is a role-appropriate candidate but NOT equal. Owner chooses intended presentation contrast; no automatic recolor. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1035812899`.

### TG-106 · Medium · gallery-title
- Property: `fontFamily`; current: `"Inter"`; unbound.
- Existing semantic candidate: `dsh.font.text.family`; **exact=true**, confidence **high**.
- Issue/impact: Use the existing code/UI preview family role; retain host font inheritance in implementation. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1035812899`.

### TG-107 · Medium · gallery-title
- Property: `fontSize`; current: `"14"`; unbound.
- Existing semantic candidate: `dsh.font.text.size`; **exact=true**, confidence **high**.
- Issue/impact: Exact existing UI/body-inline-code size role applies; bind without rounding source typography. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1035812899`.

### TG-108 · Medium · gallery-title
- Property: `fontWeight`; current: `"600"`; unbound.
- Existing semantic candidate: `dsh.font.weight.heading`; **exact=true**, confidence **high**.
- Issue/impact: Owner gallery/ownership heading has raw semibold although the heading-weight role exists. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1035812899`.

### TG-109 · Medium · Навигация курса, Tree и breadcrumbs
- Property: `columnGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb108e3edbd6`, `644554f3-9c28-803f-8008-eb14ccd4464e`, `644554f3-9c28-803f-8008-eb14cd93acd0`, `644554f3-9c28-803f-8008-eb14e084dd0c`, `644554f3-9c28-803f-8008-eb14e128128e`, `644554f3-9c28-803f-8008-eb191bafe77f`, `644554f3-9c28-803f-8008-eb191bb8f1dc`, `644554f3-9c28-803f-8008-eb193b46d26a`, `644554f3-9c28-803f-8008-eb1979e3b56c`, `644554f3-9c28-803f-8008-eb1e98af20de`, `644554f3-9c28-803f-8008-eb1ea37f15a0`, `644554f3-9c28-803f-8008-eb1ea39e3257`, `644554f3-9c28-803f-8008-eb1f0eef2638`, `644554f3-9c28-803f-8008-eb1f10526976`, `644554f3-9c28-803f-8008-eb1f11f80e83`, `644554f3-9c28-803f-8008-eb351aabf09b`, `644554f3-9c28-803f-8008-eb35265472ee`.

### TG-110 · Medium · Навигация курса, Tree и breadcrumbs
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14c0317474`, `644554f3-9c28-803f-8008-eb190c6efa0c`, `644554f3-9c28-803f-8008-eb193224c83e`, `644554f3-9c28-803f-8008-eb197824c97d`, `644554f3-9c28-803f-8008-eb1e7c0c6aef`, `644554f3-9c28-803f-8008-eb1e7ca906fe`, `644554f3-9c28-803f-8008-eb1e7dc85cd7`, `644554f3-9c28-803f-8008-eb1e88163b0e`, `644554f3-9c28-803f-8008-eb1e89170a82`, `644554f3-9c28-803f-8008-eb2b9424f977`, `e24280e9-9035-8039-8008-eaad0591e88d`.

### TG-111 · Medium · Навигация курса, Tree и breadcrumbs
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14c0317474`, `644554f3-9c28-803f-8008-eb190c6efa0c`, `644554f3-9c28-803f-8008-eb190e5b4d1c`, `644554f3-9c28-803f-8008-eb191b9c371d`, `644554f3-9c28-803f-8008-eb193224c83e`, `644554f3-9c28-803f-8008-eb197824c97d`, `644554f3-9c28-803f-8008-eb1e7c0c6aef`, `644554f3-9c28-803f-8008-eb1e7ca906fe`, `644554f3-9c28-803f-8008-eb1e7dc85cd7`, `644554f3-9c28-803f-8008-eb1e88163b0e`, `644554f3-9c28-803f-8008-eb1e89170a82`, `644554f3-9c28-803f-8008-eb2b9424f977`, `e24280e9-9035-8039-8008-eaad0591e88d`.

### TG-112 · Medium · Навигация курса, Tree и breadcrumbs
- Property: `paddingLeft`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb151332c099`, `644554f3-9c28-803f-8008-eb193c25959f`.

### TG-113 · Medium · Навигация курса, Tree и breadcrumbs
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14c0317474`, `644554f3-9c28-803f-8008-eb190c6efa0c`, `644554f3-9c28-803f-8008-eb193224c83e`, `644554f3-9c28-803f-8008-eb197824c97d`, `644554f3-9c28-803f-8008-eb1e7c0c6aef`, `644554f3-9c28-803f-8008-eb1e7ca906fe`, `644554f3-9c28-803f-8008-eb1e7dc85cd7`, `644554f3-9c28-803f-8008-eb1e88163b0e`, `644554f3-9c28-803f-8008-eb1e89170a82`, `644554f3-9c28-803f-8008-eb2b9424f977`, `e24280e9-9035-8039-8008-eaad0591e88d`.

### TG-114 · Medium · Навигация курса, Tree и breadcrumbs
- Property: `paddingRight`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb151332c099`, `644554f3-9c28-803f-8008-eb193c25959f`.

### TG-115 · Medium · Навигация курса, Tree и breadcrumbs
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14c0317474`, `644554f3-9c28-803f-8008-eb190c6efa0c`, `644554f3-9c28-803f-8008-eb193224c83e`, `644554f3-9c28-803f-8008-eb197824c97d`, `644554f3-9c28-803f-8008-eb1e7c0c6aef`, `644554f3-9c28-803f-8008-eb1e7ca906fe`, `644554f3-9c28-803f-8008-eb1e7dc85cd7`, `644554f3-9c28-803f-8008-eb1e88163b0e`, `644554f3-9c28-803f-8008-eb1e89170a82`, `644554f3-9c28-803f-8008-eb2b9424f977`, `e24280e9-9035-8039-8008-eaad0591e88d`.

### TG-116 · Medium · Навигация курса, Tree и breadcrumbs
- Property: `rowGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14c0317474`, `644554f3-9c28-803f-8008-eb190c6efa0c`, `644554f3-9c28-803f-8008-eb190e5b4d1c`, `644554f3-9c28-803f-8008-eb191b9c371d`, `644554f3-9c28-803f-8008-eb193224c83e`, `644554f3-9c28-803f-8008-eb1932e4db51`, `644554f3-9c28-803f-8008-eb197824c97d`, `644554f3-9c28-803f-8008-eb1e7c0c6aef`, `644554f3-9c28-803f-8008-eb1e7ca906fe`, `644554f3-9c28-803f-8008-eb1e7dc85cd7`, `644554f3-9c28-803f-8008-eb1e88163b0e`, `644554f3-9c28-803f-8008-eb1e89170a82`, `644554f3-9c28-803f-8008-eb1e98af20de`, `644554f3-9c28-803f-8008-eb2b9424f977`.

### TG-117 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `columnGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb156f3000d2`, `644554f3-9c28-803f-8008-eb1ea144280a`, `644554f3-9c28-803f-8008-eb1ea9270894`, `644554f3-9c28-803f-8008-eb1ea935ab31`, `644554f3-9c28-803f-8008-eb1ea93fcd76`, `644554f3-9c28-803f-8008-eb294a3edd23`, `644554f3-9c28-803f-8008-eb294ada6869`, `644554f3-9c28-803f-8008-eb294b74c1d4`, `644554f3-9c28-803f-8008-eb29fd251749`, `644554f3-9c28-803f-8008-eb2a0ea6b090`, `644554f3-9c28-803f-8008-eb30f7037fd7`, `644554f3-9c28-803f-8008-eb52dd6263ed`.

### TG-118 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingBottom`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10ceac08f0`, `644554f3-9c28-803f-8008-eb10f301a88a`, `644554f3-9c28-803f-8008-eb1126a64e93`, `644554f3-9c28-803f-8008-eb11321124d9`, `644554f3-9c28-803f-8008-eb113fc96b7c`, `644554f3-9c28-803f-8008-eb156f3000d2`, `644554f3-9c28-803f-8008-eb1570592bcf`, `644554f3-9c28-803f-8008-eb1579b47c2e`, `644554f3-9c28-803f-8008-eb157bd59c75`, `644554f3-9c28-803f-8008-eb158784ba0c`, `644554f3-9c28-803f-8008-eb1588429bdf`, `644554f3-9c28-803f-8008-eb1588fdf31d`, `644554f3-9c28-803f-8008-eb294a3edd23`, `644554f3-9c28-803f-8008-eb294ada6869`, `644554f3-9c28-803f-8008-eb294b74c1d4`, `644554f3-9c28-803f-8008-eb29fd251749`, `644554f3-9c28-803f-8008-eb2a50c767ca`, `644554f3-9c28-803f-8008-eb2a50db1598`, `644554f3-9c28-803f-8008-eb2a50eafd17`, `644554f3-9c28-803f-8008-eb2b4d4723ca`, `644554f3-9c28-803f-8008-eb2b58633aab`, `644554f3-9c28-803f-8008-eb2b6aa7bd5b`, `644554f3-9c28-803f-8008-eb2b98c55024`, `644554f3-9c28-803f-8008-eb30aec0372f`, `644554f3-9c28-803f-8008-eb50451b0413`, `644554f3-9c28-803f-8008-eb50452d8a7d`, `644554f3-9c28-803f-8008-eb504b33a07c`, `644554f3-9c28-803f-8008-eb504b3f1857`, `644554f3-9c28-803f-8008-eb504f8cb6e7`, `644554f3-9c28-803f-8008-eb5057e0c064`, `644554f3-9c28-803f-8008-eb505c05fdce`, `644554f3-9c28-803f-8008-eb52dd6263ed`.

### TG-119 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad061a8f29`.

### TG-120 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingBottom`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1973fc4fa8`, `644554f3-9c28-803f-8008-eb19967dac43`, `644554f3-9c28-803f-8008-eb1996853618`, `644554f3-9c28-803f-8008-eb19968aeea1`.

### TG-121 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingLeft`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10ceac08f0`, `644554f3-9c28-803f-8008-eb10f301a88a`, `644554f3-9c28-803f-8008-eb1126a64e93`, `644554f3-9c28-803f-8008-eb11321124d9`, `644554f3-9c28-803f-8008-eb113fc96b7c`, `644554f3-9c28-803f-8008-eb156f3000d2`, `644554f3-9c28-803f-8008-eb1570592bcf`, `644554f3-9c28-803f-8008-eb1579b47c2e`, `644554f3-9c28-803f-8008-eb157bd59c75`, `644554f3-9c28-803f-8008-eb158784ba0c`, `644554f3-9c28-803f-8008-eb1588429bdf`, `644554f3-9c28-803f-8008-eb1588fdf31d`, `644554f3-9c28-803f-8008-eb1592ad0fb7`, `644554f3-9c28-803f-8008-eb1593f32a4e`, `644554f3-9c28-803f-8008-eb1973fc4fa8`, `644554f3-9c28-803f-8008-eb19967dac43`, `644554f3-9c28-803f-8008-eb1996853618`, `644554f3-9c28-803f-8008-eb19968aeea1`, `644554f3-9c28-803f-8008-eb294a3edd23`, `644554f3-9c28-803f-8008-eb294ada6869`, `644554f3-9c28-803f-8008-eb294b74c1d4`, `644554f3-9c28-803f-8008-eb29fd251749`, `644554f3-9c28-803f-8008-eb2a50c767ca`, `644554f3-9c28-803f-8008-eb2a50db1598`, `644554f3-9c28-803f-8008-eb2a50eafd17`, `644554f3-9c28-803f-8008-eb2b4d4723ca`, `644554f3-9c28-803f-8008-eb2b58633aab`, `644554f3-9c28-803f-8008-eb2b6aa7bd5b`, `644554f3-9c28-803f-8008-eb2b98c55024`, `644554f3-9c28-803f-8008-eb30aec0372f`, `644554f3-9c28-803f-8008-eb50451b0413`, `644554f3-9c28-803f-8008-eb50452d8a7d`, `644554f3-9c28-803f-8008-eb504b33a07c`, `644554f3-9c28-803f-8008-eb504b3f1857`, `644554f3-9c28-803f-8008-eb504f8cb6e7`, `644554f3-9c28-803f-8008-eb5057e0c064`, `644554f3-9c28-803f-8008-eb505c05fdce`, `644554f3-9c28-803f-8008-eb52dd6263ed`.

### TG-122 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad061a8f29`.

### TG-123 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingRight`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10ceac08f0`, `644554f3-9c28-803f-8008-eb10f301a88a`, `644554f3-9c28-803f-8008-eb1126a64e93`, `644554f3-9c28-803f-8008-eb11321124d9`, `644554f3-9c28-803f-8008-eb113fc96b7c`, `644554f3-9c28-803f-8008-eb156f3000d2`, `644554f3-9c28-803f-8008-eb1570592bcf`, `644554f3-9c28-803f-8008-eb1579b47c2e`, `644554f3-9c28-803f-8008-eb157bd59c75`, `644554f3-9c28-803f-8008-eb158784ba0c`, `644554f3-9c28-803f-8008-eb1588429bdf`, `644554f3-9c28-803f-8008-eb1588fdf31d`, `644554f3-9c28-803f-8008-eb1592ad0fb7`, `644554f3-9c28-803f-8008-eb1593f32a4e`, `644554f3-9c28-803f-8008-eb1973fc4fa8`, `644554f3-9c28-803f-8008-eb19967dac43`, `644554f3-9c28-803f-8008-eb1996853618`, `644554f3-9c28-803f-8008-eb19968aeea1`, `644554f3-9c28-803f-8008-eb294a3edd23`, `644554f3-9c28-803f-8008-eb294ada6869`, `644554f3-9c28-803f-8008-eb294b74c1d4`, `644554f3-9c28-803f-8008-eb29fd251749`, `644554f3-9c28-803f-8008-eb2a50c767ca`, `644554f3-9c28-803f-8008-eb2a50db1598`, `644554f3-9c28-803f-8008-eb2a50eafd17`, `644554f3-9c28-803f-8008-eb2b4d4723ca`, `644554f3-9c28-803f-8008-eb2b58633aab`, `644554f3-9c28-803f-8008-eb2b6aa7bd5b`, `644554f3-9c28-803f-8008-eb2b98c55024`, `644554f3-9c28-803f-8008-eb30aec0372f`, `644554f3-9c28-803f-8008-eb50451b0413`, `644554f3-9c28-803f-8008-eb50452d8a7d`, `644554f3-9c28-803f-8008-eb504b33a07c`, `644554f3-9c28-803f-8008-eb504b3f1857`, `644554f3-9c28-803f-8008-eb504f8cb6e7`, `644554f3-9c28-803f-8008-eb5057e0c064`, `644554f3-9c28-803f-8008-eb505c05fdce`, `644554f3-9c28-803f-8008-eb52dd6263ed`.

### TG-124 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad061a8f29`.

### TG-125 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingTop`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10ceac08f0`, `644554f3-9c28-803f-8008-eb10f301a88a`, `644554f3-9c28-803f-8008-eb1126a64e93`, `644554f3-9c28-803f-8008-eb11321124d9`, `644554f3-9c28-803f-8008-eb113fc96b7c`, `644554f3-9c28-803f-8008-eb156f3000d2`, `644554f3-9c28-803f-8008-eb1570592bcf`, `644554f3-9c28-803f-8008-eb1579b47c2e`, `644554f3-9c28-803f-8008-eb157bd59c75`, `644554f3-9c28-803f-8008-eb158784ba0c`, `644554f3-9c28-803f-8008-eb1588429bdf`, `644554f3-9c28-803f-8008-eb1588fdf31d`, `644554f3-9c28-803f-8008-eb1592ad0fb7`, `644554f3-9c28-803f-8008-eb1593f32a4e`, `644554f3-9c28-803f-8008-eb294a3edd23`, `644554f3-9c28-803f-8008-eb294ada6869`, `644554f3-9c28-803f-8008-eb294b74c1d4`, `644554f3-9c28-803f-8008-eb29fd251749`, `644554f3-9c28-803f-8008-eb2a50c767ca`, `644554f3-9c28-803f-8008-eb2a50db1598`, `644554f3-9c28-803f-8008-eb2a50eafd17`, `644554f3-9c28-803f-8008-eb2b4d4723ca`, `644554f3-9c28-803f-8008-eb2b58633aab`, `644554f3-9c28-803f-8008-eb2b6aa7bd5b`, `644554f3-9c28-803f-8008-eb2b98c55024`, `644554f3-9c28-803f-8008-eb30aec0372f`, `644554f3-9c28-803f-8008-eb50451b0413`, `644554f3-9c28-803f-8008-eb50452d8a7d`, `644554f3-9c28-803f-8008-eb504b33a07c`, `644554f3-9c28-803f-8008-eb504b3f1857`, `644554f3-9c28-803f-8008-eb504f8cb6e7`, `644554f3-9c28-803f-8008-eb5057e0c064`, `644554f3-9c28-803f-8008-eb505c05fdce`, `644554f3-9c28-803f-8008-eb52dd6263ed`.

### TG-126 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad061a8f29`.

### TG-127 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingTop`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1973fc4fa8`, `644554f3-9c28-803f-8008-eb19967dac43`, `644554f3-9c28-803f-8008-eb1996853618`, `644554f3-9c28-803f-8008-eb19968aeea1`.

### TG-128 · Medium · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `rowGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10ceac08f0`, `644554f3-9c28-803f-8008-eb10f301a88a`, `644554f3-9c28-803f-8008-eb1126a64e93`, `644554f3-9c28-803f-8008-eb11321124d9`, `644554f3-9c28-803f-8008-eb113fc96b7c`, `644554f3-9c28-803f-8008-eb157bd59c75`, `644554f3-9c28-803f-8008-eb158784ba0c`, `644554f3-9c28-803f-8008-eb1588429bdf`, `644554f3-9c28-803f-8008-eb1588fdf31d`, `644554f3-9c28-803f-8008-eb1592ad0fb7`, `644554f3-9c28-803f-8008-eb1593f32a4e`, `644554f3-9c28-803f-8008-eb1973fc4fa8`, `644554f3-9c28-803f-8008-eb1996853618`, `644554f3-9c28-803f-8008-eb19968aeea1`, `644554f3-9c28-803f-8008-eb2a50eafd17`, `644554f3-9c28-803f-8008-eb2b6aa7bd5b`, `644554f3-9c28-803f-8008-eb2b98c55024`, `644554f3-9c28-803f-8008-eb30aec0372f`, `644554f3-9c28-803f-8008-eb503e751d7e`, `644554f3-9c28-803f-8008-eb5057e0c064`, `644554f3-9c28-803f-8008-eb505c05fdce`.

### TG-129 · Medium · Прогресс, баллы, попытки и feedback
- Property: `columnGap`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad05c12691`.

### TG-130 · Medium · Прогресс, баллы, попытки и feedback
- Property: `columnGap`; current: `4`; unbound.
- Existing semantic candidate: `learn.progress.pill.gap`; **exact=true**, confidence **medium**.
- Issue/impact: Pill internal 4px gap has an exact component role. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb2b5e504879`, `644554f3-9c28-803f-8008-eb2b5fbdc9e1`, `644554f3-9c28-803f-8008-eb2b6171ff8c`, `644554f3-9c28-803f-8008-eb2b62737dc5`, `644554f3-9c28-803f-8008-eb2b6fab6bcb`, `644554f3-9c28-803f-8008-eb2b70ffba17`, `644554f3-9c28-803f-8008-eb2b720d81bf`, `644554f3-9c28-803f-8008-eb2b73a67188`, `644554f3-9c28-803f-8008-eb2b9d127091`, `644554f3-9c28-803f-8008-eb2b9e48d85f`, `644554f3-9c28-803f-8008-eb2b9fe49850`, `644554f3-9c28-803f-8008-eb2ba0e99f6b`, `644554f3-9c28-803f-8008-eb3522ddb723`.

### TG-131 · Medium · Прогресс, баллы, попытки и feedback
- Property: `columnGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb2a366ac22e`.

### TG-132 · Medium · Прогресс, баллы, попытки и feedback
- Property: `fontFamily`; current: `"Inter"`; unbound.
- Existing semantic candidate: `dsh.font.text.family`; **exact=true**, confidence **high**.
- Issue/impact: Use the existing code/UI preview family role; retain host font inheritance in implementation. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb2b5e50487a`, `644554f3-9c28-803f-8008-eb2b5fbdc9e2`, `644554f3-9c28-803f-8008-eb2b6171ff8d`, `644554f3-9c28-803f-8008-eb2b62737dc6`, `644554f3-9c28-803f-8008-eb2b6fab6bcc`, `644554f3-9c28-803f-8008-eb2b70ffba18`, `644554f3-9c28-803f-8008-eb2b720d81c0`, `644554f3-9c28-803f-8008-eb2b73a67189`, `644554f3-9c28-803f-8008-eb2b9d127092`, `644554f3-9c28-803f-8008-eb2b9e48d860`, `644554f3-9c28-803f-8008-eb2b9fe49851`, `644554f3-9c28-803f-8008-eb2ba0e9c4cd`, `644554f3-9c28-803f-8008-eb3522ddb724`.

### TG-133 · Medium · Прогресс, баллы, попытки и feedback
- Property: `fontSize`; current: `"12"`; binding `dsh.raw.font.size.px12`.
- Existing semantic candidate: `learn.progress.pill.font.size`; **exact=true**, confidence **high**.
- Issue/impact: Pill labels bind a primitive although their exact component font-size role exists. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb2b5e50487a`, `644554f3-9c28-803f-8008-eb2b5fbdc9e2`, `644554f3-9c28-803f-8008-eb2b6171ff8d`, `644554f3-9c28-803f-8008-eb2b62737dc6`, `644554f3-9c28-803f-8008-eb2b6fab6bcc`, `644554f3-9c28-803f-8008-eb2b70ffba18`, `644554f3-9c28-803f-8008-eb2b720d81c0`, `644554f3-9c28-803f-8008-eb2b73a67189`, `644554f3-9c28-803f-8008-eb2b9d127092`, `644554f3-9c28-803f-8008-eb2b9e48d860`, `644554f3-9c28-803f-8008-eb2b9fe49851`, `644554f3-9c28-803f-8008-eb2ba0e9c4cd`, `644554f3-9c28-803f-8008-eb3522ddb724`.

### TG-134 · Medium · Прогресс, баллы, попытки и feedback
- Property: `fontWeight`; current: `"600"`; unbound.
- Existing semantic candidate: `dsh.font.weight.heading`; **exact=true**, confidence **high**.
- Issue/impact: Owner gallery/ownership heading has raw semibold although the heading-weight role exists. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10a98444db`.

### TG-135 · Medium · Прогресс, баллы, попытки и feedback
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10b4b36593`, `644554f3-9c28-803f-8008-eb10c5a81d5f`, `644554f3-9c28-803f-8008-eb10d7c99fea`, `644554f3-9c28-803f-8008-eb10efde170b`, `644554f3-9c28-803f-8008-eb110647f394`, `644554f3-9c28-803f-8008-eb1116374d61`, `644554f3-9c28-803f-8008-eb112a0a3127`, `644554f3-9c28-803f-8008-eb113be25736`, `644554f3-9c28-803f-8008-eb1168d48125`, `644554f3-9c28-803f-8008-eb117a975af8`, `644554f3-9c28-803f-8008-eb14c6859ac4`, `644554f3-9c28-803f-8008-eb14ceb0c10c`, `644554f3-9c28-803f-8008-eb14dabc65c2`, `644554f3-9c28-803f-8008-eb14ea6e794a`, `644554f3-9c28-803f-8008-eb14f8fe34ce`, `644554f3-9c28-803f-8008-eb1505afff91`, `644554f3-9c28-803f-8008-eb18d7ba1dad`, `644554f3-9c28-803f-8008-eb18e299e4cd`, `644554f3-9c28-803f-8008-eb18efc07b44`, `644554f3-9c28-803f-8008-eb230369d259`, `e24280e9-9035-8039-8008-eaaeb2da3ead`, `e24280e9-9035-8039-8008-eaaec397849b`, `e24280e9-9035-8039-8008-eaaee4f45e44`.

### TG-136 · Medium · Прогресс, баллы, попытки и feedback
- Property: `paddingLeft`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10b4b36593`, `644554f3-9c28-803f-8008-eb10c5a81d5f`, `644554f3-9c28-803f-8008-eb10d7c99fea`, `644554f3-9c28-803f-8008-eb10efde170b`, `644554f3-9c28-803f-8008-eb110647f394`, `644554f3-9c28-803f-8008-eb1116374d61`, `644554f3-9c28-803f-8008-eb112a0a3127`, `644554f3-9c28-803f-8008-eb113be25736`, `644554f3-9c28-803f-8008-eb1168d48125`, `644554f3-9c28-803f-8008-eb117a975af8`, `644554f3-9c28-803f-8008-eb14c6859ac4`, `644554f3-9c28-803f-8008-eb14ceb0c10c`, `644554f3-9c28-803f-8008-eb14dabc65c2`, `644554f3-9c28-803f-8008-eb14ea6e794a`, `644554f3-9c28-803f-8008-eb14f8fe34ce`, `644554f3-9c28-803f-8008-eb1505afff91`, `644554f3-9c28-803f-8008-eb18d7ba1dad`, `644554f3-9c28-803f-8008-eb18e299e4cd`, `644554f3-9c28-803f-8008-eb18efc07b44`, `644554f3-9c28-803f-8008-eb230369d259`, `644554f3-9c28-803f-8008-eb290a803675`, `e24280e9-9035-8039-8008-eaaeb2da3ead`, `e24280e9-9035-8039-8008-eaaec397849b`, `e24280e9-9035-8039-8008-eaaee4f45e44`.

### TG-137 · Medium · Прогресс, баллы, попытки и feedback
- Property: `paddingRight`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10b4b36593`, `644554f3-9c28-803f-8008-eb10c5a81d5f`, `644554f3-9c28-803f-8008-eb10d7c99fea`, `644554f3-9c28-803f-8008-eb10efde170b`, `644554f3-9c28-803f-8008-eb110647f394`, `644554f3-9c28-803f-8008-eb1116374d61`, `644554f3-9c28-803f-8008-eb112a0a3127`, `644554f3-9c28-803f-8008-eb113be25736`, `644554f3-9c28-803f-8008-eb1168d48125`, `644554f3-9c28-803f-8008-eb117a975af8`, `644554f3-9c28-803f-8008-eb14c6859ac4`, `644554f3-9c28-803f-8008-eb14ceb0c10c`, `644554f3-9c28-803f-8008-eb14dabc65c2`, `644554f3-9c28-803f-8008-eb14ea6e794a`, `644554f3-9c28-803f-8008-eb14f8fe34ce`, `644554f3-9c28-803f-8008-eb1505afff91`, `644554f3-9c28-803f-8008-eb18d7ba1dad`, `644554f3-9c28-803f-8008-eb18e299e4cd`, `644554f3-9c28-803f-8008-eb18efc07b44`, `644554f3-9c28-803f-8008-eb230369d259`, `644554f3-9c28-803f-8008-eb290a803675`, `e24280e9-9035-8039-8008-eaaeb2da3ead`, `e24280e9-9035-8039-8008-eaaec397849b`, `e24280e9-9035-8039-8008-eaaee4f45e44`.

### TG-138 · Medium · Прогресс, баллы, попытки и feedback
- Property: `paddingTop`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10b4b36593`, `644554f3-9c28-803f-8008-eb10c5a81d5f`, `644554f3-9c28-803f-8008-eb10d7c99fea`, `644554f3-9c28-803f-8008-eb10efde170b`, `644554f3-9c28-803f-8008-eb110647f394`, `644554f3-9c28-803f-8008-eb1116374d61`, `644554f3-9c28-803f-8008-eb112a0a3127`, `644554f3-9c28-803f-8008-eb113be25736`, `644554f3-9c28-803f-8008-eb1168d48125`, `644554f3-9c28-803f-8008-eb117a975af8`, `644554f3-9c28-803f-8008-eb14c6859ac4`, `644554f3-9c28-803f-8008-eb14ceb0c10c`, `644554f3-9c28-803f-8008-eb14dabc65c2`, `644554f3-9c28-803f-8008-eb14ea6e794a`, `644554f3-9c28-803f-8008-eb14f8fe34ce`, `644554f3-9c28-803f-8008-eb1505afff91`, `644554f3-9c28-803f-8008-eb18d7ba1dad`, `644554f3-9c28-803f-8008-eb18e299e4cd`, `644554f3-9c28-803f-8008-eb18efc07b44`, `644554f3-9c28-803f-8008-eb230369d259`, `e24280e9-9035-8039-8008-eaaeb2da3ead`, `e24280e9-9035-8039-8008-eaaec397849b`, `e24280e9-9035-8039-8008-eaaee4f45e44`.

### TG-139 · Medium · Прогресс, баллы, попытки и feedback
- Property: `rowGap`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad05c12691`.

### TG-140 · Medium · Прогресс, баллы, попытки и feedback
- Property: `rowGap`; current: `4`; unbound.
- Existing semantic candidate: `learn.progress.pill.gap`; **exact=true**, confidence **medium**.
- Issue/impact: Pill internal 4px gap has an exact component role. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb2b5e504879`, `644554f3-9c28-803f-8008-eb2b5fbdc9e1`, `644554f3-9c28-803f-8008-eb2b6171ff8c`, `644554f3-9c28-803f-8008-eb2b62737dc5`, `644554f3-9c28-803f-8008-eb2b6fab6bcb`, `644554f3-9c28-803f-8008-eb2b70ffba17`, `644554f3-9c28-803f-8008-eb2b720d81bf`, `644554f3-9c28-803f-8008-eb2b73a67188`, `644554f3-9c28-803f-8008-eb2b9d127091`, `644554f3-9c28-803f-8008-eb2b9e48d85f`, `644554f3-9c28-803f-8008-eb2b9fe49850`, `644554f3-9c28-803f-8008-eb2ba0e99f6b`, `644554f3-9c28-803f-8008-eb3522ddb723`.

### TG-141 · Medium · Прогресс, баллы, попытки и feedback
- Property: `rowGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb230369d259`.

### TG-142 · Medium · Текст и Markdown урока
- Property: `borderRadiusBottomLeft`; current: `4`; unbound.
- Existing semantic candidate: `dsh.radius.xs`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22796d87e6`.

### TG-143 · Medium · Текст и Markdown урока
- Property: `borderRadiusBottomRight`; current: `4`; unbound.
- Existing semantic candidate: `dsh.radius.xs`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22796d87e6`.

### TG-144 · Medium · Текст и Markdown урока
- Property: `borderRadiusTopLeft`; current: `4`; unbound.
- Existing semantic candidate: `dsh.radius.xs`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22796d87e6`.

### TG-145 · Medium · Текст и Markdown урока
- Property: `borderRadiusTopRight`; current: `4`; unbound.
- Existing semantic candidate: `dsh.radius.xs`; **exact=true**, confidence **high**.
- Issue/impact: Existing general radius scale matches the source corner exactly; source geometry is preserved. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22796d87e6`.

### TG-146 · Medium · Текст и Markdown урока
- Property: `fontFamily`; current: `"JetBrains Mono"`; unbound.
- Existing semantic candidate: `dsh.font.code.family`; **exact=true**, confidence **high**.
- Issue/impact: Use the existing code/UI preview family role; retain host font inheritance in implementation. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22fa5a9310`.

### TG-147 · Medium · Текст и Markdown урока
- Property: `fontSize`; current: `"12.25"`; unbound.
- Existing semantic candidate: `learn.code-block.inline.body.font.size`; **exact=true**, confidence **high**.
- Issue/impact: Exact existing UI/body-inline-code size role applies; bind without rounding source typography. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22fa5a9310`.

### TG-148 · Medium · Текст и Markdown урока
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad045a527f`.

### TG-149 · Medium · Текст и Markdown урока
- Property: `paddingBottom`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de65c0c3d`, `644554f3-9c28-803f-8008-eb2229cec66c`, `644554f3-9c28-803f-8008-eb22383f86c1`, `644554f3-9c28-803f-8008-eb22440b9f96`, `644554f3-9c28-803f-8008-eb2252cbbcf2`, `644554f3-9c28-803f-8008-eb22792c9bef`, `644554f3-9c28-803f-8008-eb229b45c027`, `644554f3-9c28-803f-8008-eb23078b40f4`, `644554f3-9c28-803f-8008-eb2307cde002`.

### TG-150 · Medium · Текст и Markdown урока
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad045a527f`.

### TG-151 · Medium · Текст и Markdown урока
- Property: `paddingLeft`; current: `5`; unbound.
- Existing semantic candidate: `learn.code-block.inline.padding`; **exact=true**, confidence **medium**.
- Issue/impact: Body inline-code chip matches its existing source 5px inset role; do not round. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22796d87e6`.

### TG-152 · Medium · Текст и Markdown урока
- Property: `paddingLeft`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de65c0c3d`, `644554f3-9c28-803f-8008-eb2229cec66c`, `644554f3-9c28-803f-8008-eb22383f86c1`, `644554f3-9c28-803f-8008-eb22440b9f96`, `644554f3-9c28-803f-8008-eb2252cbbcf2`, `644554f3-9c28-803f-8008-eb22792c9bef`, `644554f3-9c28-803f-8008-eb229b45c027`, `644554f3-9c28-803f-8008-eb23078b40f4`, `644554f3-9c28-803f-8008-eb2307cde002`.

### TG-153 · Medium · Текст и Markdown урока
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad045a527f`.

### TG-154 · Medium · Текст и Markdown урока
- Property: `paddingRight`; current: `5`; unbound.
- Existing semantic candidate: `learn.code-block.inline.padding`; **exact=true**, confidence **medium**.
- Issue/impact: Body inline-code chip matches its existing source 5px inset role; do not round. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb22796d87e6`.

### TG-155 · Medium · Текст и Markdown урока
- Property: `paddingRight`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de65c0c3d`, `644554f3-9c28-803f-8008-eb2229cec66c`, `644554f3-9c28-803f-8008-eb22383f86c1`, `644554f3-9c28-803f-8008-eb22440b9f96`, `644554f3-9c28-803f-8008-eb2252cbbcf2`, `644554f3-9c28-803f-8008-eb22792c9bef`, `644554f3-9c28-803f-8008-eb229b45c027`, `644554f3-9c28-803f-8008-eb23078b40f4`, `644554f3-9c28-803f-8008-eb2307cde002`.

### TG-156 · Medium · Текст и Markdown урока
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad045a527f`.

### TG-157 · Medium · Текст и Markdown урока
- Property: `paddingTop`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de65c0c3d`, `644554f3-9c28-803f-8008-eb2229cec66c`, `644554f3-9c28-803f-8008-eb22383f86c1`, `644554f3-9c28-803f-8008-eb22440b9f96`, `644554f3-9c28-803f-8008-eb2252cbbcf2`, `644554f3-9c28-803f-8008-eb22792c9bef`, `644554f3-9c28-803f-8008-eb229b45c027`, `644554f3-9c28-803f-8008-eb23078b40f4`, `644554f3-9c28-803f-8008-eb2307cde002`.

### TG-158 · Medium · Формулы и медиа урока
- Property: `columnGap`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1db6c7eeba`.

### TG-159 · Medium · Формулы и медиа урока
- Property: `columnGap`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Media owner layout uses the raw 8px scale instead of the existing compact layout role. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eab084e41338`, `e24280e9-9035-8039-8008-eab184b2965c`.

### TG-160 · Medium · Формулы и медиа урока
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc2a54b7f`, `644554f3-9c28-803f-8008-eb1dd71352d6`, `644554f3-9c28-803f-8008-eb1dfbfd471e`.

### TG-161 · Medium · Формулы и медиа урока
- Property: `paddingBottom`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dd7459ada`.

### TG-162 · Medium · Формулы и медиа урока
- Property: `paddingBottom`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Media owner layout uses the raw 8px scale instead of the existing compact layout role. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14d84702c7`, `644554f3-9c28-803f-8008-eb14d94509c2`, `644554f3-9c28-803f-8008-eb14e5d2b099`, `644554f3-9c28-803f-8008-eb14e71bec57`, `644554f3-9c28-803f-8008-eb14f288d2e3`, `644554f3-9c28-803f-8008-eb14f37c7902`, `644554f3-9c28-803f-8008-eb150008b9ad`, `644554f3-9c28-803f-8008-eb15014c1b39`, `644554f3-9c28-803f-8008-eb150daec9c7`, `644554f3-9c28-803f-8008-eb150f2c1ea8`, `644554f3-9c28-803f-8008-eb15169542c9`, `644554f3-9c28-803f-8008-eb15178dc0c9`, `644554f3-9c28-803f-8008-eb151fffb304`, `644554f3-9c28-803f-8008-eb1520ea9be3`, `644554f3-9c28-803f-8008-eb152e543a6e`, `644554f3-9c28-803f-8008-eb15592188b0`, `644554f3-9c28-803f-8008-eb155dfe13c8`, `644554f3-9c28-803f-8008-eb1563df40f3`, `644554f3-9c28-803f-8008-eb1568ac5114`, `644554f3-9c28-803f-8008-eb156d177826`, `644554f3-9c28-803f-8008-eb15742d69a2`, `644554f3-9c28-803f-8008-eb157d591939`, `644554f3-9c28-803f-8008-eb158496dcdf`, `644554f3-9c28-803f-8008-eb158b0e70d2`, `644554f3-9c28-803f-8008-eb1590338311`, `644554f3-9c28-803f-8008-eb1595ae0650`, `644554f3-9c28-803f-8008-eb159a6954ae`, `644554f3-9c28-803f-8008-eb1911afb63e`.

### TG-163 · Medium · Формулы и медиа урока
- Property: `paddingLeft`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc2a54b7f`, `644554f3-9c28-803f-8008-eb1dd71352d6`, `644554f3-9c28-803f-8008-eb1dfbfd471e`.

### TG-164 · Medium · Формулы и медиа урока
- Property: `paddingLeft`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dd7459ada`.

### TG-165 · Medium · Формулы и медиа урока
- Property: `paddingLeft`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Media owner layout uses the raw 8px scale instead of the existing compact layout role. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14d84702c7`, `644554f3-9c28-803f-8008-eb14d94509c2`, `644554f3-9c28-803f-8008-eb14e5d2b099`, `644554f3-9c28-803f-8008-eb14e71bec57`, `644554f3-9c28-803f-8008-eb14f288d2e3`, `644554f3-9c28-803f-8008-eb14f37c7902`, `644554f3-9c28-803f-8008-eb150008b9ad`, `644554f3-9c28-803f-8008-eb15014c1b39`, `644554f3-9c28-803f-8008-eb150daec9c7`, `644554f3-9c28-803f-8008-eb150f2c1ea8`, `644554f3-9c28-803f-8008-eb15169542c9`, `644554f3-9c28-803f-8008-eb15178dc0c9`, `644554f3-9c28-803f-8008-eb151fffb304`, `644554f3-9c28-803f-8008-eb1520ea9be3`, `644554f3-9c28-803f-8008-eb152e543a6e`, `644554f3-9c28-803f-8008-eb15592188b0`, `644554f3-9c28-803f-8008-eb155dfe13c8`, `644554f3-9c28-803f-8008-eb1563df40f3`, `644554f3-9c28-803f-8008-eb1568ac5114`, `644554f3-9c28-803f-8008-eb156d177826`, `644554f3-9c28-803f-8008-eb15742d69a2`, `644554f3-9c28-803f-8008-eb157d591939`, `644554f3-9c28-803f-8008-eb158496dcdf`, `644554f3-9c28-803f-8008-eb158b0e70d2`, `644554f3-9c28-803f-8008-eb1590338311`, `644554f3-9c28-803f-8008-eb1595ae0650`, `644554f3-9c28-803f-8008-eb159a6954ae`, `644554f3-9c28-803f-8008-eb1911afb63e`.

### TG-166 · Medium · Формулы и медиа урока
- Property: `paddingRight`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc2a54b7f`, `644554f3-9c28-803f-8008-eb1dd71352d6`, `644554f3-9c28-803f-8008-eb1dfbfd471e`.

### TG-167 · Medium · Формулы и медиа урока
- Property: `paddingRight`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dd7459ada`.

### TG-168 · Medium · Формулы и медиа урока
- Property: `paddingRight`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Media owner layout uses the raw 8px scale instead of the existing compact layout role. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14d84702c7`, `644554f3-9c28-803f-8008-eb14d94509c2`, `644554f3-9c28-803f-8008-eb14e5d2b099`, `644554f3-9c28-803f-8008-eb14e71bec57`, `644554f3-9c28-803f-8008-eb14f288d2e3`, `644554f3-9c28-803f-8008-eb14f37c7902`, `644554f3-9c28-803f-8008-eb150008b9ad`, `644554f3-9c28-803f-8008-eb15014c1b39`, `644554f3-9c28-803f-8008-eb150daec9c7`, `644554f3-9c28-803f-8008-eb150f2c1ea8`, `644554f3-9c28-803f-8008-eb15169542c9`, `644554f3-9c28-803f-8008-eb15178dc0c9`, `644554f3-9c28-803f-8008-eb151fffb304`, `644554f3-9c28-803f-8008-eb1520ea9be3`, `644554f3-9c28-803f-8008-eb152e543a6e`, `644554f3-9c28-803f-8008-eb15592188b0`, `644554f3-9c28-803f-8008-eb155dfe13c8`, `644554f3-9c28-803f-8008-eb1563df40f3`, `644554f3-9c28-803f-8008-eb1568ac5114`, `644554f3-9c28-803f-8008-eb156d177826`, `644554f3-9c28-803f-8008-eb15742d69a2`, `644554f3-9c28-803f-8008-eb157d591939`, `644554f3-9c28-803f-8008-eb158496dcdf`, `644554f3-9c28-803f-8008-eb158b0e70d2`, `644554f3-9c28-803f-8008-eb1590338311`, `644554f3-9c28-803f-8008-eb1595ae0650`, `644554f3-9c28-803f-8008-eb159a6954ae`, `644554f3-9c28-803f-8008-eb1911afb63e`.

### TG-169 · Medium · Формулы и медиа урока
- Property: `paddingTop`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc2a54b7f`, `644554f3-9c28-803f-8008-eb1dd71352d6`, `644554f3-9c28-803f-8008-eb1dfbfd471e`.

### TG-170 · Medium · Формулы и медиа урока
- Property: `paddingTop`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dd7459ada`.

### TG-171 · Medium · Формулы и медиа урока
- Property: `paddingTop`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Media owner layout uses the raw 8px scale instead of the existing compact layout role. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14d84702c7`, `644554f3-9c28-803f-8008-eb14d94509c2`, `644554f3-9c28-803f-8008-eb14e5d2b099`, `644554f3-9c28-803f-8008-eb14e71bec57`, `644554f3-9c28-803f-8008-eb14f288d2e3`, `644554f3-9c28-803f-8008-eb14f37c7902`, `644554f3-9c28-803f-8008-eb150008b9ad`, `644554f3-9c28-803f-8008-eb15014c1b39`, `644554f3-9c28-803f-8008-eb150daec9c7`, `644554f3-9c28-803f-8008-eb150f2c1ea8`, `644554f3-9c28-803f-8008-eb15169542c9`, `644554f3-9c28-803f-8008-eb15178dc0c9`, `644554f3-9c28-803f-8008-eb151fffb304`, `644554f3-9c28-803f-8008-eb1520ea9be3`, `644554f3-9c28-803f-8008-eb152e543a6e`, `644554f3-9c28-803f-8008-eb15592188b0`, `644554f3-9c28-803f-8008-eb155dfe13c8`, `644554f3-9c28-803f-8008-eb1563df40f3`, `644554f3-9c28-803f-8008-eb1568ac5114`, `644554f3-9c28-803f-8008-eb156d177826`, `644554f3-9c28-803f-8008-eb15742d69a2`, `644554f3-9c28-803f-8008-eb157d591939`, `644554f3-9c28-803f-8008-eb158496dcdf`, `644554f3-9c28-803f-8008-eb158b0e70d2`, `644554f3-9c28-803f-8008-eb1590338311`, `644554f3-9c28-803f-8008-eb1595ae0650`, `644554f3-9c28-803f-8008-eb159a6954ae`, `644554f3-9c28-803f-8008-eb1911afb63e`.

### TG-172 · Medium · Формулы и медиа урока
- Property: `rowGap`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Media owner layout uses the raw 8px scale instead of the existing compact layout role. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb14d84702c7`, `644554f3-9c28-803f-8008-eb14d94509c2`, `644554f3-9c28-803f-8008-eb14e5d2b099`, `644554f3-9c28-803f-8008-eb14e71bec57`, `644554f3-9c28-803f-8008-eb14f288d2e3`, `644554f3-9c28-803f-8008-eb14f37c7902`, `644554f3-9c28-803f-8008-eb150008b9ad`, `644554f3-9c28-803f-8008-eb15014c1b39`, `644554f3-9c28-803f-8008-eb150daec9c7`, `644554f3-9c28-803f-8008-eb150f2c1ea8`, `644554f3-9c28-803f-8008-eb15169542c9`, `644554f3-9c28-803f-8008-eb15178dc0c9`, `644554f3-9c28-803f-8008-eb151fffb304`, `644554f3-9c28-803f-8008-eb1520ea9be3`, `644554f3-9c28-803f-8008-eb152e543a6e`, `644554f3-9c28-803f-8008-eb15592188b0`, `644554f3-9c28-803f-8008-eb155dfe13c8`, `644554f3-9c28-803f-8008-eb1563df40f3`, `644554f3-9c28-803f-8008-eb1568ac5114`, `644554f3-9c28-803f-8008-eb156d177826`, `644554f3-9c28-803f-8008-eb15742d69a2`, `644554f3-9c28-803f-8008-eb157d591939`, `644554f3-9c28-803f-8008-eb158496dcdf`, `644554f3-9c28-803f-8008-eb158b0e70d2`, `644554f3-9c28-803f-8008-eb1590338311`, `644554f3-9c28-803f-8008-eb1595ae0650`, `644554f3-9c28-803f-8008-eb159a6954ae`, `644554f3-9c28-803f-8008-eb1911afb63e`, `644554f3-9c28-803f-8008-eb1dc2dc2410`, `e24280e9-9035-8039-8008-eab027f2b029`, `e24280e9-9035-8039-8008-eab08472ee67`, `e24280e9-9035-8039-8008-eab0fc522a5e`, `e24280e9-9035-8039-8008-eab124580247`, `e24280e9-9035-8039-8008-eab124b0d6d0`, `e24280e9-9035-8039-8008-eab13c840fac`, `e24280e9-9035-8039-8008-eab13d29b736`.

### TG-173 · Medium · Формулы и медиа урока
- Property: `rowGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc2a54b7f`, `644554f3-9c28-803f-8008-eb1dd71352d6`, `644554f3-9c28-803f-8008-eb1dd7459ada`, `644554f3-9c28-803f-8008-eb1dfbfd471e`.

### TG-174 · Medium · Формы базовых практик
- Property: `columnGap`; current: `16`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.panel`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1e9eebcf40`, `644554f3-9c28-803f-8008-eb1e9f20408f`, `644554f3-9c28-803f-8008-eb295175ea44`.

### TG-175 · Medium · Формы базовых практик
- Property: `columnGap`; current: `8`; binding `dsh.raw.spacing.px8`.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Learn sort-item related controls use an 8px primitive rather than a semantic layout role. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb11025ac0f2`, `644554f3-9c28-803f-8008-eb1103538b70`, `644554f3-9c28-803f-8008-eb1103d4111c`.

### TG-176 · Medium · Формы базовых практик
- Property: `columnGap`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb1ebe47ee8a`.

### TG-177 · Medium · Формы базовых практик
- Property: `fill`; current: `{"fillColor":"#0f1115","fillColorGradient":null,"fillColorRefFile":null,"fillColorRefId":null,"fillImage":null,"fillOpacity":1}`; unbound.
- Existing semantic candidate: `dsh.color.text.primary`; **exact=true**, confidence **high**.
- Issue/impact: Actual saved input/textarea value is primary text (including two stale placeholder layer names with filled content). Bind without changing paint. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb2cec80989c`.

### TG-178 · Medium · Формы базовых практик
- Property: `fontWeight`; current: `"600"`; unbound.
- Existing semantic candidate: `dsh.font.weight.heading`; **exact=true**, confidence **high**.
- Issue/impact: Owner gallery/ownership heading has raw semibold although the heading-weight role exists. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10b1a39d3f`.

### TG-179 · Medium · Формы базовых практик
- Property: `paddingBottom`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10c871c7c3`, `644554f3-9c28-803f-8008-eb10f5f4083e`, `644554f3-9c28-803f-8008-eb10f7246fff`, `644554f3-9c28-803f-8008-eb1121d9d464`, `644554f3-9c28-803f-8008-eb11239cf792`, `644554f3-9c28-803f-8008-eb114f353efa`, `644554f3-9c28-803f-8008-eb1150dbd734`, `644554f3-9c28-803f-8008-eb11725129bb`, `644554f3-9c28-803f-8008-eb117379c14c`, `644554f3-9c28-803f-8008-eb117c2a3d61`, `644554f3-9c28-803f-8008-eb117dfa3d05`, `644554f3-9c28-803f-8008-eb1938ec6418`, `644554f3-9c28-803f-8008-eb1f3943901c`, `644554f3-9c28-803f-8008-eb1f5028837e`, `644554f3-9c28-803f-8008-eb2cd51539e1`, `644554f3-9c28-803f-8008-eb2cf788ac20`.

### TG-180 · Medium · Формы базовых практик
- Property: `paddingBottom`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad05edfe7d`.

### TG-181 · Medium · Формы базовых практик
- Property: `paddingLeft`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10c871c7c3`, `644554f3-9c28-803f-8008-eb10f5f4083e`, `644554f3-9c28-803f-8008-eb10f7246fff`, `644554f3-9c28-803f-8008-eb1121d9d464`, `644554f3-9c28-803f-8008-eb11239cf792`, `644554f3-9c28-803f-8008-eb114f353efa`, `644554f3-9c28-803f-8008-eb1150dbd734`, `644554f3-9c28-803f-8008-eb11725129bb`, `644554f3-9c28-803f-8008-eb117379c14c`, `644554f3-9c28-803f-8008-eb117c2a3d61`, `644554f3-9c28-803f-8008-eb117dfa3d05`, `644554f3-9c28-803f-8008-eb1938ec6418`, `644554f3-9c28-803f-8008-eb2cd51539e1`, `644554f3-9c28-803f-8008-eb2cf788ac20`.

### TG-182 · Medium · Формы базовых практик
- Property: `paddingLeft`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad05edfe7d`.

### TG-183 · Medium · Формы базовых практик
- Property: `paddingLeft`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb11025ac0f2`, `644554f3-9c28-803f-8008-eb1103538b70`, `644554f3-9c28-803f-8008-eb1103d4111c`.

### TG-184 · Medium · Формы базовых практик
- Property: `paddingRight`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10c871c7c3`, `644554f3-9c28-803f-8008-eb10f5f4083e`, `644554f3-9c28-803f-8008-eb10f7246fff`, `644554f3-9c28-803f-8008-eb1121d9d464`, `644554f3-9c28-803f-8008-eb11239cf792`, `644554f3-9c28-803f-8008-eb114f353efa`, `644554f3-9c28-803f-8008-eb1150dbd734`, `644554f3-9c28-803f-8008-eb11725129bb`, `644554f3-9c28-803f-8008-eb117379c14c`, `644554f3-9c28-803f-8008-eb117c2a3d61`, `644554f3-9c28-803f-8008-eb117dfa3d05`, `644554f3-9c28-803f-8008-eb1938ec6418`, `644554f3-9c28-803f-8008-eb2cd51539e1`, `644554f3-9c28-803f-8008-eb2cf788ac20`.

### TG-185 · Medium · Формы базовых практик
- Property: `paddingRight`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad05edfe7d`.

### TG-186 · Medium · Формы базовых практик
- Property: `paddingRight`; current: `8`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.compact`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb11025ac0f2`, `644554f3-9c28-803f-8008-eb1103538b70`, `644554f3-9c28-803f-8008-eb1103d4111c`.

### TG-187 · Medium · Формы базовых практик
- Property: `paddingTop`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10c871c7c3`, `644554f3-9c28-803f-8008-eb10f5f4083e`, `644554f3-9c28-803f-8008-eb10f7246fff`, `644554f3-9c28-803f-8008-eb1121d9d464`, `644554f3-9c28-803f-8008-eb11239cf792`, `644554f3-9c28-803f-8008-eb114f353efa`, `644554f3-9c28-803f-8008-eb1150dbd734`, `644554f3-9c28-803f-8008-eb11725129bb`, `644554f3-9c28-803f-8008-eb117379c14c`, `644554f3-9c28-803f-8008-eb117c2a3d61`, `644554f3-9c28-803f-8008-eb117dfa3d05`, `644554f3-9c28-803f-8008-eb1938ec6418`, `644554f3-9c28-803f-8008-eb1f3943901c`, `644554f3-9c28-803f-8008-eb1f5028837e`, `644554f3-9c28-803f-8008-eb2cd51539e1`, `644554f3-9c28-803f-8008-eb2cf788ac20`.

### TG-188 · Medium · Формы базовых практик
- Property: `paddingTop`; current: `24`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.section`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `e24280e9-9035-8039-8008-eaad05edfe7d`.

### TG-189 · Medium · Формы базовых практик
- Property: `rowGap`; current: `12`; unbound.
- Existing semantic candidate: `dsh.layout.spacing.related`; **exact=true**, confidence **medium**.
- Issue/impact: Owner/gallery layout gap or inset has an exact general layout-role candidate; bind at the owning composition, not inside shared SDK assets. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner confirms the role, then performs a separately authorized binding-only change; preserve exact geometry/paint and verify readback.
- Shape IDs: `644554f3-9c28-803f-8008-eb10c871c7c3`, `644554f3-9c28-803f-8008-eb10f5f4083e`, `644554f3-9c28-803f-8008-eb10f7246fff`, `644554f3-9c28-803f-8008-eb1121d9d464`, `644554f3-9c28-803f-8008-eb11239cf792`, `644554f3-9c28-803f-8008-eb114f353efa`, `644554f3-9c28-803f-8008-eb1150dbd734`, `644554f3-9c28-803f-8008-eb11725129bb`, `644554f3-9c28-803f-8008-eb117379c14c`, `644554f3-9c28-803f-8008-eb117c2a3d61`, `644554f3-9c28-803f-8008-eb117dfa3d05`, `644554f3-9c28-803f-8008-eb1938ec6418`, `644554f3-9c28-803f-8008-eb1f3943901c`, `644554f3-9c28-803f-8008-eb1f5028837e`, `644554f3-9c28-803f-8008-eb2b2d41ff66`, `644554f3-9c28-803f-8008-eb2b85c8be21`, `644554f3-9c28-803f-8008-eb2cd51539e1`, `644554f3-9c28-803f-8008-eb2cf788ac20`.

### TG-190 · Low · CodeBlock и inline code
- Property: `columnGap`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1e2157fc6f`, `644554f3-9c28-803f-8008-eb1e21a63162`.

### TG-191 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `fill`; current: `{"fillColor":"#2c2c2e","fillColorGradient":null,"fillColorRefFile":null,"fillColorRefId":null,"fillImage":null,"fillOpacity":1}`; binding `dsh.raw.color.c2c2c2e`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **high**.
- Issue/impact: Primitive color bypasses semantic ownership. No role-correct existing Tooltip/HoverCard foreground/background candidate is established; equal white/gray roles from other components are not substitutes. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb52c419fa51`, `e24280e9-9035-8039-8008-eab196b7b21a`.

### TG-192 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `fill`; current: `{"fillColor":"#ffffff","fillColorGradient":null,"fillColorRefFile":null,"fillColorRefId":null,"fillImage":null,"fillOpacity":1}`; binding `dsh.raw.color.cffffff`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **high**.
- Issue/impact: Primitive color bypasses semantic ownership. No role-correct existing Tooltip/HoverCard foreground/background candidate is established; equal white/gray roles from other components are not substitutes. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb22420e06a9`, `644554f3-9c28-803f-8008-eb224acf52ee`, `644554f3-9c28-803f-8008-eb2268f1eae3`, `644554f3-9c28-803f-8008-eb566e4732a4`, `e24280e9-9035-8039-8008-eab197b00af1`.

### TG-193 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `fill`; current: `{"fillColor":"#ffffff","fillColorGradient":null,"fillColorRefFile":null,"fillColorRefId":null,"fillImage":null,"fillOpacity":1}`; binding `learn.overlays.toast.label`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: HoverCard borrows a Toast-specific role. Source values may coincide; ownership is not established. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb52c577b4bd`.

### TG-194 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `fill`; current: `{"fillColor":"#ffffff","fillColorGradient":null,"fillColorRefFile":null,"fillColorRefId":null,"fillImage":null,"fillOpacity":1}`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **high**.
- Issue/impact: Tooltip/key label is white but no Tooltip foreground semantic role exists. Do not use Toast or Button text merely because its HEX is white. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de11ab6ce`, `644554f3-9c28-803f-8008-eb22692d4c91`, `644554f3-9c28-803f-8008-eb5658736a81`.

### TG-195 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `fontSize`; current: `"11"`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Source/caption font size is unbound; equal Menu/Button/Tooltip size tokens do not establish this role. Preserve the value and propose a caption/table/key/heading role as appropriate. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb22692d4c91`, `644554f3-9c28-803f-8008-eb5658736a81`.

### TG-196 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `fontSize`; current: `"12"`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Source/caption font size is unbound; equal Menu/Button/Tooltip size tokens do not establish this role. Preserve the value and propose a caption/table/key/heading role as appropriate. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2236dcae19`, `644554f3-9c28-803f-8008-eb22379df811`, `644554f3-9c28-803f-8008-eb22a365150d`, `644554f3-9c28-803f-8008-eb22a431849a`, `644554f3-9c28-803f-8008-eb22a515a05a`, `644554f3-9c28-803f-8008-eb22c0578b16`, `644554f3-9c28-803f-8008-eb22ecc4b238`, `644554f3-9c28-803f-8008-eb22edbb390a`, `644554f3-9c28-803f-8008-eb22ee6cd65f`, `644554f3-9c28-803f-8008-eb2c6aec9bd4`, `644554f3-9c28-803f-8008-eb2c6c1b13a8`, `644554f3-9c28-803f-8008-eb2c6ccd1c99`, `644554f3-9c28-803f-8008-eb2c7853ab52`, `644554f3-9c28-803f-8008-eb2c7942cefe`.

### TG-197 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `fontSize`; current: `"16"`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Source/caption font size is unbound; equal Menu/Button/Tooltip size tokens do not establish this role. Preserve the value and propose a caption/table/key/heading role as appropriate. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb0fe440e395`.

### TG-198 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingBottom`; current: `12`; binding `learn.overlays.toast.padding.block`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: HoverCard borrows a Toast-specific role. Source values may coincide; ownership is not established. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb52c419fa51`, `e24280e9-9035-8039-8008-eab196b7b21a`.

### TG-199 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingLeft`; current: `16`; binding `learn.overlays.toast.padding.inline`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: HoverCard borrows a Toast-specific role. Source values may coincide; ownership is not established. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb52c419fa51`, `e24280e9-9035-8039-8008-eab196b7b21a`.

### TG-200 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingRight`; current: `16`; binding `learn.overlays.toast.padding.inline`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: HoverCard borrows a Toast-specific role. Source values may coincide; ownership is not established. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb52c419fa51`, `e24280e9-9035-8039-8008-eab196b7b21a`.

### TG-201 · Low · Dialog, Tooltip, Popover и общие состояния
- Property: `paddingTop`; current: `12`; binding `learn.overlays.toast.padding.block`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: HoverCard borrows a Toast-specific role. Source values may coincide; ownership is not established. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb52c419fa51`, `e24280e9-9035-8039-8008-eab196b7b21a`.

### TG-202 · Low · Input, Textarea, поиск, числовой ввод
- Property: `rowGap`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb0fc461b43d`, `644554f3-9c28-803f-8008-eb0fc48cb9b5`, `644554f3-9c28-803f-8008-eb0fc495442c`, `644554f3-9c28-803f-8008-eb1ddd76dc14`, `644554f3-9c28-803f-8008-eb1de4bcf37f`, `644554f3-9c28-803f-8008-eb1dec23b61d`, `644554f3-9c28-803f-8008-eb1df2af40df`, `e24280e9-9035-8039-8008-eaade802da97`, `e24280e9-9035-8039-8008-eaae02b015a3`, `e24280e9-9035-8039-8008-eab0112c2c56`, `e24280e9-9035-8039-8008-eab01789deec`, `e24280e9-9035-8039-8008-eab01ca96d41`, `e24280e9-9035-8039-8008-eab023233ae6`, `e24280e9-9035-8039-8008-eab028db42c1`, `e24280e9-9035-8039-8008-eab095d3a735`, `e24280e9-9035-8039-8008-eab0a262a718`, `e24280e9-9035-8039-8008-eab0a7a41df5`, `e24280e9-9035-8039-8008-eab0aee8779e`, `e24280e9-9035-8039-8008-eab0b939a691`.

### TG-203 · Low · ReferenceChip, вложения и источники
- Property: `marginTop`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1581a7eaa3`, `644554f3-9c28-803f-8008-eb159441b985`, `644554f3-9c28-803f-8008-eb15a0d4e436`.

### TG-204 · Low · ReferenceChip, вложения и источники
- Property: `paddingLeft`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb156a4050cd`, `644554f3-9c28-803f-8008-eb15713a0eef`, `644554f3-9c28-803f-8008-eb1581a7eaa1`, `644554f3-9c28-803f-8008-eb159441b983`, `644554f3-9c28-803f-8008-eb15a0d49ad9`.

### TG-205 · Low · ReferenceChip, вложения и источники
- Property: `paddingRight`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb156a4050cd`, `644554f3-9c28-803f-8008-eb15713a0eef`, `644554f3-9c28-803f-8008-eb1581a7eaa1`, `644554f3-9c28-803f-8008-eb159441b983`, `644554f3-9c28-803f-8008-eb15a0d49ad9`.

### TG-206 · Low · ReferenceChip, вложения и источники
- Property: `paddingTop`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb156a4050cd`, `644554f3-9c28-803f-8008-eb15713a0eef`, `644554f3-9c28-803f-8008-eb1581a7eaa1`, `644554f3-9c28-803f-8008-eb159441b983`, `644554f3-9c28-803f-8008-eb15a0d49ad9`.

### TG-207 · Low · ReferenceChip, вложения и источники
- Property: `rowGap`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb104cf9efa7`, `644554f3-9c28-803f-8008-eb104d92e687`, `644554f3-9c28-803f-8008-eb104e8a362e`, `644554f3-9c28-803f-8008-eb104f57bd16`, `644554f3-9c28-803f-8008-eb104feb9b20`.

### TG-208 · Low · Select и Combobox
- Property: `fontSize`; current: `"13"`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Source/caption font size is unbound; equal Menu/Button/Tooltip size tokens do not establish this role. Preserve the value and propose a caption/table/key/heading role as appropriate. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1df9b10d61`, `644554f3-9c28-803f-8008-eb1dfa30750e`, `644554f3-9c28-803f-8008-eb1dfaa7bbe5`, `644554f3-9c28-803f-8008-eb1dfb1f86e7`, `644554f3-9c28-803f-8008-eb1e0545e5a4`, `644554f3-9c28-803f-8008-eb1e0db7c0d6`, `644554f3-9c28-803f-8008-eb1e0e0c53ad`, `644554f3-9c28-803f-8008-eb1e0e5d67c3`, `644554f3-9c28-803f-8008-eb1e0ef37383`, `644554f3-9c28-803f-8008-eb1e0f7cc08b`, `644554f3-9c28-803f-8008-eb1e0fcbfd10`, `644554f3-9c28-803f-8008-eb1e101af5e7`, `644554f3-9c28-803f-8008-eb1e19185058`, `644554f3-9c28-803f-8008-eb222e00cf4d`, `644554f3-9c28-803f-8008-eb4fe633fff9`.

### TG-209 · Low · Select и Combobox
- Property: `paddingBottom`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc0284d3b`, `644554f3-9c28-803f-8008-eb1e19719347`.

### TG-210 · Low · Select и Combobox
- Property: `paddingLeft`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc0284d3b`, `644554f3-9c28-803f-8008-eb1e19719347`.

### TG-211 · Low · Select и Combobox
- Property: `paddingRight`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc0284d3b`, `644554f3-9c28-803f-8008-eb1e19719347`.

### TG-212 · Low · Select и Combobox
- Property: `paddingTop`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1dc0284d3b`, `644554f3-9c28-803f-8008-eb1e19719347`.

### TG-213 · Low · Select и Combobox
- Property: `rowGap`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb222e0e5424`.

### TG-214 · Low · Tabs и переключатели разделов
- Property: `paddingBottom`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eab068f4b15d`, `e24280e9-9035-8039-8008-eab0e1bbbc1c`, `e24280e9-9035-8039-8008-eab16f2ed9c6`, `e24280e9-9035-8039-8008-eab177f2f314`, `e24280e9-9035-8039-8008-eab23c978fb9`, `e24280e9-9035-8039-8008-eab24da01653`, `e24280e9-9035-8039-8008-eab255c57fbc`, `e24280e9-9035-8039-8008-eab29fe8ce9c`.

### TG-215 · Low · Tabs и переключатели разделов
- Property: `paddingBottom`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb104ae7234f`, `e24280e9-9035-8039-8008-eaadc13ad6c1`, `e24280e9-9035-8039-8008-eaae04d43ac4`, `e24280e9-9035-8039-8008-eaae0d5fb1f2`, `e24280e9-9035-8039-8008-eaae127beefd`, `e24280e9-9035-8039-8008-eaae243408ee`, `e24280e9-9035-8039-8008-eab17d6e61a5`, `e24280e9-9035-8039-8008-eab25c6771c0`.

### TG-216 · Low · Tabs и переключатели разделов
- Property: `paddingLeft`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eab068f4b15d`, `e24280e9-9035-8039-8008-eab0e1bbbc1c`, `e24280e9-9035-8039-8008-eab16f2ed9c6`, `e24280e9-9035-8039-8008-eab177f2f314`, `e24280e9-9035-8039-8008-eab23c978fb9`, `e24280e9-9035-8039-8008-eab24da01653`, `e24280e9-9035-8039-8008-eab255c57fbc`, `e24280e9-9035-8039-8008-eab29fe8ce9c`.

### TG-217 · Low · Tabs и переключатели разделов
- Property: `paddingLeft`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb104ae7234f`, `e24280e9-9035-8039-8008-eaadc13ad6c1`, `e24280e9-9035-8039-8008-eaae04d43ac4`, `e24280e9-9035-8039-8008-eaae0d5fb1f2`, `e24280e9-9035-8039-8008-eaae127beefd`, `e24280e9-9035-8039-8008-eaae243408ee`, `e24280e9-9035-8039-8008-eab17d6e61a5`, `e24280e9-9035-8039-8008-eab25c6771c0`.

### TG-218 · Low · Tabs и переключатели разделов
- Property: `paddingRight`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eab068f4b15d`, `e24280e9-9035-8039-8008-eab0e1bbbc1c`, `e24280e9-9035-8039-8008-eab16f2ed9c6`, `e24280e9-9035-8039-8008-eab177f2f314`, `e24280e9-9035-8039-8008-eab23c978fb9`, `e24280e9-9035-8039-8008-eab24da01653`, `e24280e9-9035-8039-8008-eab255c57fbc`, `e24280e9-9035-8039-8008-eab29fe8ce9c`.

### TG-219 · Low · Tabs и переключатели разделов
- Property: `paddingRight`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb104ae7234f`, `e24280e9-9035-8039-8008-eaadc13ad6c1`, `e24280e9-9035-8039-8008-eaae04d43ac4`, `e24280e9-9035-8039-8008-eaae0d5fb1f2`, `e24280e9-9035-8039-8008-eaae127beefd`, `e24280e9-9035-8039-8008-eaae243408ee`, `e24280e9-9035-8039-8008-eab17d6e61a5`, `e24280e9-9035-8039-8008-eab25c6771c0`.

### TG-220 · Low · Tabs и переключатели разделов
- Property: `paddingTop`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eab068f4b15d`, `e24280e9-9035-8039-8008-eab0e1bbbc1c`, `e24280e9-9035-8039-8008-eab16f2ed9c6`, `e24280e9-9035-8039-8008-eab177f2f314`, `e24280e9-9035-8039-8008-eab23c978fb9`, `e24280e9-9035-8039-8008-eab24da01653`, `e24280e9-9035-8039-8008-eab255c57fbc`, `e24280e9-9035-8039-8008-eab29fe8ce9c`.

### TG-221 · Low · Tabs и переключатели разделов
- Property: `paddingTop`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb104ae7234f`, `e24280e9-9035-8039-8008-eaadc13ad6c1`, `e24280e9-9035-8039-8008-eaae04d43ac4`, `e24280e9-9035-8039-8008-eaae0d5fb1f2`, `e24280e9-9035-8039-8008-eaae127beefd`, `e24280e9-9035-8039-8008-eaae243408ee`, `e24280e9-9035-8039-8008-eab17d6e61a5`, `e24280e9-9035-8039-8008-eab25c6771c0`.

### TG-222 · Low · Tabs и переключатели разделов
- Property: `rowGap`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eaad03e5b2df`.

### TG-223 · Low · Tabs и переключатели разделов
- Property: `rowGap`; current: `6`; binding `dsh.raw.spacing.px6`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb297c14e79f`.

### TG-224 · Low · Навигация курса, Tree и breadcrumbs
- Property: `paddingBottom`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2cc8456538`, `644554f3-9c28-803f-8008-eb2ce85b298e`.

### TG-225 · Low · Навигация курса, Tree и breadcrumbs
- Property: `paddingLeft`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2cc8456538`, `644554f3-9c28-803f-8008-eb2ce85b298e`.

### TG-226 · Low · Навигация курса, Tree и breadcrumbs
- Property: `paddingRight`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2cc8456538`, `644554f3-9c28-803f-8008-eb2ce85b298e`.

### TG-227 · Low · Навигация курса, Tree и breadcrumbs
- Property: `paddingTop`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2cc8456538`, `644554f3-9c28-803f-8008-eb2ce85b298e`.

### TG-228 · Low · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingBottom`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2a0ec774ea`, `644554f3-9c28-803f-8008-eb2a431ac559`, `644554f3-9c28-803f-8008-eb2a43439997`, `644554f3-9c28-803f-8008-eb2fdf0fd1a9`.

### TG-229 · Low · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingBottom`; current: `64`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1592ad0fb7`, `644554f3-9c28-803f-8008-eb1593f32a4e`.

### TG-230 · Low · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingLeft`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2fdf0fd1a9`.

### TG-231 · Low · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingRight`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2fdf0fd1a9`.

### TG-232 · Low · Программирование, SQL, данные, HTML / CSS, Парсонс
- Property: `paddingTop`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2a0ec774ea`, `644554f3-9c28-803f-8008-eb2a431ac559`, `644554f3-9c28-803f-8008-eb2a43439997`, `644554f3-9c28-803f-8008-eb2fdf0fd1a9`, `e24280e9-9035-8039-8008-eaaea4f32661`, `e24280e9-9035-8039-8008-eaaedc38b0b9`.

### TG-233 · Low · Текст и Markdown урока
- Property: `fontSize`; current: `"13"`; binding `dsh.raw.font.size.px13`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb22bc4d1552`, `644554f3-9c28-803f-8008-eb2bd22e26c8`, `644554f3-9c28-803f-8008-eb2bd2ac0070`, `e24280e9-9035-8039-8008-eaad84d4c491`, `e24280e9-9035-8039-8008-eaad85259579`, `e24280e9-9035-8039-8008-eaad85795381`.

### TG-234 · Low · Текст и Markdown урока
- Property: `fontSize`; current: `"13"`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Source/caption font size is unbound; equal Menu/Button/Tooltip size tokens do not establish this role. Preserve the value and propose a caption/table/key/heading role as appropriate. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2253371562`, `644554f3-9c28-803f-8008-eb2253c21c62`, `644554f3-9c28-803f-8008-eb22544fb4cb`, `644554f3-9c28-803f-8008-eb2254676440`, `644554f3-9c28-803f-8008-eb2abd12eee4`, `644554f3-9c28-803f-8008-eb2abd94abec`, `644554f3-9c28-803f-8008-eb2ac82c39c0`, `644554f3-9c28-803f-8008-eb2ac82c39c1`, `644554f3-9c28-803f-8008-eb2ac82c39c2`, `644554f3-9c28-803f-8008-eb2ad7c31290`, `644554f3-9c28-803f-8008-eb2ad7c31291`, `644554f3-9c28-803f-8008-eb2ad7c31292`.

### TG-235 · Low · Текст и Markdown урока
- Property: `marginBottom`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb28dae540a3`.

### TG-236 · Low · Текст и Markdown урока
- Property: `marginLeft`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb28dae540a3`.

### TG-237 · Low · Текст и Markdown урока
- Property: `rowGap`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eaad84c1e718`.

### TG-238 · Low · Текст и Markdown урока
- Property: `rowGap`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1de65c0c3d`, `644554f3-9c28-803f-8008-eb2214fae86e`, `644554f3-9c28-803f-8008-eb2238a59db0`, `644554f3-9c28-803f-8008-eb22443fdbcc`, `644554f3-9c28-803f-8008-eb227958a46f`, `644554f3-9c28-803f-8008-eb229b82688b`, `644554f3-9c28-803f-8008-eb23078b40f4`, `644554f3-9c28-803f-8008-eb2307cde002`.

### TG-239 · Low · Текст и Markdown урока
- Property: `rowGap`; current: `6`; binding `dsh.raw.spacing.px6`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1008b59071`, `e24280e9-9035-8039-8008-eab16a0ac85c`.

### TG-240 · Low · Формулы и медиа урока
- Property: `paddingBottom`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eab184b2965c`.

### TG-241 · Low · Формулы и медиа урока
- Property: `paddingLeft`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eab184b2965c`.

### TG-242 · Low · Формулы и медиа урока
- Property: `paddingRight`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eab184b2965c`.

### TG-243 · Low · Формулы и медиа урока
- Property: `paddingTop`; current: `4`; binding `dsh.raw.spacing.px4`.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Primitive binding is real; no role-correct existing semantic alias is established. Preserve the source value and propose an owner-specific alias, not an equal-value cross-component token. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `e24280e9-9035-8039-8008-eab184b2965c`.

### TG-244 · Low · Формы базовых практик
- Property: `paddingBottom`; current: `20`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2b2d41ff66`, `644554f3-9c28-803f-8008-eb2b85c8be21`.

### TG-245 · Low · Формы базовых практик
- Property: `paddingLeft`; current: `20`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1f3943901c`, `644554f3-9c28-803f-8008-eb1f5028837e`, `644554f3-9c28-803f-8008-eb2b2d41ff66`, `644554f3-9c28-803f-8008-eb2b85c8be21`.

### TG-246 · Low · Формы базовых практик
- Property: `paddingRight`; current: `20`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb1f3943901c`, `644554f3-9c28-803f-8008-eb1f5028837e`, `644554f3-9c28-803f-8008-eb2b2d41ff66`, `644554f3-9c28-803f-8008-eb2b85c8be21`.

### TG-247 · Low · Формы базовых практик
- Property: `paddingTop`; current: `20`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb2b2d41ff66`, `644554f3-9c28-803f-8008-eb2b85c8be21`.

### TG-248 · Low · Формы базовых практик
- Property: `rowGap`; current: `4`; unbound.
- Existing semantic candidate: `none established`; **exact=false**, confidence **medium**.
- Issue/impact: Owner layout value lacks a confirmed general semantic role. Equal Button gap/Modal gap/chat spacing is not a substitute; propose an owner-specific alias without changing geometry. Raw/primitive/proxy ownership can drift from semantic updates; no runtime defect is inferred.
- Action: Owner reviews the non-exact candidate or proposes a narrow role for approval; no equal-value borrowing, recolor, new token or rounding in this audit.
- Shape IDs: `644554f3-9c28-803f-8008-eb52ad84bb10`.

## Approved/source/default exceptions — NOT arbitrary fixes

- Preserve source 0.5/1/2/3/6/14/999 values, imported/scaled SVG geometry (including 0.875/1.125/1.167 and copy radii 1.75), source CodeCard 10/18/8/22 and 6/22/20 insets, Markdown/Tooltip/Control geometry, default zeros, intrinsic text metrics and fixed specimen coordinates. Only an explicitly role-correct binding proposal is actionable; geometry is not rounded.
- Outline Button child margins bound to `dsh.button.outline.width` at 0.5 are approved CSS border-box mirrors, not off-grid layout debt. [Acceptance contract](<../../../docs/design/penpot/component-library-acceptance.md#L30>) and [source plan](<../../../docs/design/penpot/component-plan.md#L31-L48>).
- Raw weight 400 can be inherited preview regular weight; it is inventoried but not a missing-token violation. Source Control weight 500 is not a license to use Reference/Tag/link/title weights. Inter/JetBrains Mono remain previews, not runtime font contracts.
- Line-height ratios and unused line-height roles are documented metadata mirrors, not fabricated native bindings. Per-run plugin metadata is not in the snapshot, so this audit does not claim it was individually reread.
- Empty `shadow[]`, default opacity=1, StateDot SVG track alpha, source underlines and documented shadow-to-stroke focus projections remain valid. Native-checkbox preview presentation borders are not mislabeled as an unresolved Radio defect.
- HoverCard/Tooltip/Toast roles are separate even when white/dark paint or inset numbers coincide. Unknown existing semantic roles are explicitly null rather than an invented swap.

### Exception/classification coverage

| Classification | Assessment subgroups | Property occurrences |
|---|---:|---:|
| approved-default-opacity | 17 | 2391 |
| approved-fixed-or-intrinsic-geometry | 1053 | 4681 |
| approved-image-paint | 1 | 3 |
| approved-inherited-preview-default | 16 | 1073 |
| approved-lineheight-mirror | 73 | 1210 |
| approved-native-preview-proxy | 3 | 12 |
| approved-shadow-none | 17 | 2560 |
| approved-source-border-or-svg | 11 | 65 |
| approved-source-geometry | 37 | 75 |
| approved-source-weight-role-gap | 1 | 16 |
| approved-svg-opacity | 2 | 3 |
| approved-zero-default | 209 | 14724 |
| bound-value-consistent | 910 | 10066 |
| owner-fix-existing-token | 187 | 1172 |
| owner-fix-nonexact-token | 2 | 16 |
| semantic-owner-review | 5 | 9 |
| semantic-role-gap | 54 | 231 |

## Unused roles and duplicates — complete retention inventory

All records and value-equality groups are enumerated in the [JSON inventory](<full-library-token-inventory.json>); duplicate observations are not automatic violations. Unused records:

- `primitives::dsh.raw.line.height.px22` — approved-lineheight-metadata-mirror.
- `primitives::dsh.raw.line.height.px18` — approved-lineheight-metadata-mirror.
- `primitives::dsh.raw.line.height.px24` — approved-lineheight-metadata-mirror.
- `primitives::dsh.raw.line.height.px20` — approved-lineheight-metadata-mirror.
- `primitives::dsh.raw.dimension.px40` — source-planned-or-unbound-owner-role-retain-review.
- `semantic::dsh.button.md.line.height` — approved-lineheight-metadata-mirror.
- `semantic::dsh.button.sm.line.height` — approved-lineheight-metadata-mirror.
- `semantic::presentation.guide.offset` — source-planned-or-unbound-owner-role-retain-review.
- `semantic::disclosure.line.height` — approved-lineheight-metadata-mirror.
- `semantic::menu.item.line.height` — approved-lineheight-metadata-mirror.
- `semantic::menu.surface.backdrop.blur` — source-preview-mirror-or-native-renderer-limit.
- `semantic::dsh.layout.spacing.chat` — source-planned-or-unbound-owner-role-retain-review.
- `modes/light::menu.surface.border.l1` — source-preview-mirror-or-native-renderer-limit.
- `modes/light::learn.code-block.syntax.function` — planned-source-palette-role-low-debt-do-not-remove.
- `modes/light::learn.tabs.control.elevation.stroke` — source-preview-mirror-or-native-renderer-limit.
- `modes/light::learn.progress.tag.quiet.fg` — planned-source-palette-role-low-debt-do-not-remove.
- `modes/dark::menu.surface.border.l1` — source-preview-mirror-or-native-renderer-limit.
- `modes/dark::learn.code-block.syntax.function` — planned-source-palette-role-low-debt-do-not-remove.
- `modes/dark::learn.tabs.control.elevation.stroke` — source-preview-mirror-or-native-renderer-limit.
- `modes/dark::learn.progress.tag.quiet.fg` — planned-source-palette-role-low-debt-do-not-remove.
- `blocks/choice::learn.choice.inset.track` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/code-block::learn.code-block.banner.gap` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/tabs::learn.tabs.control.elevation.soft` — source-preview-mirror-or-native-renderer-limit.
- `blocks/overlays::learn.overlays.modal.inset` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/overlays::learn.overlays.modal.header.top` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/overlays::learn.overlays.modal.header.end` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/overlays::learn.overlays.modal.header.bottom` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/overlays::learn.overlays.modal.width` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/overlays::learn.overlays.tooltip.padding.block` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/overlays::learn.overlays.tooltip.padding.inline` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/overlays::learn.overlays.risk.gap` — source-planned-or-unbound-owner-role-retain-review.
- `blocks/overlays::learn.overlays.risk.ack.top` — source-planned-or-unbound-owner-role-retain-review.

## Component reuse census

All boards: 1145; visible boards: 1113. All flags: `{"copy":495,"head":627,"instance":879,"main":384,"root":343}`; visible flags: `{"copy":465,"head":602,"instance":847,"main":382,"root":342}`.
266 visible boards have no instance flag; complete IDs are retained as gallery/structural/provenance candidates, not asserted detached components. Assets with visible copies: 60/240; absence of a copy is not an unused asset because mains are the library itself.
Every asset records all captured main/copy shape IDs, including hidden nodes. No main/copy count is equated to asset count.

## Constraints, unknowns and retained gates

- Assessment is complete for every captured visible property and every captured binding/reference, not a new live-Penpot or source-code fidelity certification.
- The snapshot exposes one fill/stroke maximum per visible shape and scalar text typography; rich-text run attributes/font variants/decoration/letter-spacing were not captured. Their absence is unknown outside this finite dataset, not an asserted pass.
- Inactive Dark token definitions and aliases were analyzed offline in a substituted definition context. API resolved values may reflect active Light; no Dark or Claude paint, theme switching or runtime verification was performed.
- All 13 static component matrices remain accepted as supplied. Historical partial build reports supply source constraints only; this audit does not reopen completed static visual work.
- Screen construction remains paused for audit/theme gates. A complete assessment is not a passing governance verdict or permission to resume screens.
- No canvas/token/mode/profile/server/application/ledger mutation, auto-fix, export or transfer was performed. Local reports substitute for the prohibited in-file ledger write.
- The report uses actual Penpot snapshot token types, including sizing; the kit token-type taxonomy omits sizing. Existing source tokens are not renamed or rejected to satisfy that stale taxonomy.
- Semantic recommendations are owner-review proposals. ExactMatch certifies value equality only, including full color alpha; it is not semantic approval or an automatic-change authorization.

## Reproduction and validation

Run `python3 .scratch/dsh-learn/reviews/build_full_library_token_audit.py`. The [narrow helper](<build_full_library_token_audit.py>) uses only Python standard library, reads the whole snapshot and writes exactly the three assigned reports. Python launcher `python` was unavailable; `python3` succeeded.
Checks: all JSON parsed; report validated against every keyword of the supplied [severity schema](</home/dmitry-vasiliev/.penpot-ai-kit/shared/report-schemas/token-governance-report.schema.json>); visible occurrence sums, group partition, all binding/reference counts and candidate exactness asserted. No application build, browser, export or runtime test is claimed or required for this offline report-only change.

**Next action / owner:** existing component owners review the enumerated groups; the review lead authorizes any narrow binding/semantic-role changes, reruns the offline inventory after changes, and retains the separate Dark/Claude rendering gate before screens resume. This audit itself performs no fixes.
