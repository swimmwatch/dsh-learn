---
version: alpha
name: DSH-Learn-design-analysis
description: "Светлая учебная панель с белыми canvas и поверхностями {colors.canvas}, тёмным текстом {colors.ink} и нейтральными действиями {colors.action-neutral}; синий {colors.accent} выделяет согласованные продуктовые переходы, а {colors.sdk-link} остаётся отдельной ролью SDK. Продукт использует Roboto, общие SDK-образцы — Inter, код — JetBrains Mono; эти контексты не унифицированы. В просмотренной исторической визуальной базе код, ввод и результат разделены тонкими границами и вертикальными интервалами, кнопка действия остаётся тёмной. Прямоугольные области {rounded.none}, поля {rounded.md}, панели {rounded.panel} и отдельные pill controls {rounded.pill} сохраняют разные контексты; текущий scoped visual PASS подтверждает только 59 согласованных целей, не всю библиотеку и не AA certification."
colors:
  canvas: "#FFFFFF"
  surface-1: "#FFFFFF"
  surface-2: "#FFFFFF"
  ink: "#0F1115"
  ink-muted: "#61666B"
  ink-subtle: "#81858C"
  action-neutral: "#0F1115"
  on-action: "#FFFFFF"
  accent: "#295CC8"
  sdk-link: "#4176E6"
  hairline: "#0000001A"
  outline-border: "#0000001F"
  input-border: "#00000029"
  placeholder: "#E1E5EE"
  interaction-hover: "#2631480F"
  code-surface: "#F9FAFB"
  semantic-success: "#22C55E"
  semantic-warning: "#F59E0B"
  semantic-error: "#EC1313"
  featured: "#EEF2FF"
  error-frame: "#FFF1EE"
  error-banner: "#FDF0ED"
  error-icon: "#B53227"
typography:
  product-title: {fontFamily: Roboto, fontSize: 24px, fontWeight: 700, lineHeight: 1.3, letterSpacing: 0px}
  sdk-heading: {fontFamily: Inter, fontSize: 21px, fontWeight: 700, lineHeight: 1.4285714285714286, letterSpacing: 0px}
  product-navigation: {fontFamily: Roboto, fontSize: 16px, fontWeight: 400, lineHeight: 1.4, letterSpacing: 0px}
  sdk-dialog-title: {fontFamily: Inter, fontSize: 16px, fontWeight: 500, lineHeight: 1.5, letterSpacing: 0px}
  product-code: {fontFamily: JetBrains Mono, fontSize: 14.4px, fontWeight: 400, lineHeight: 1.3, letterSpacing: 0px}
  sdk-body: {fontFamily: Inter, fontSize: 14px, fontWeight: 400, lineHeight: 1.7142857142857142, letterSpacing: 0px}
  sdk-label: {fontFamily: Inter, fontSize: 14px, fontWeight: 400, lineHeight: 1.5714285714285714, letterSpacing: 0px}
  sdk-placeholder: {fontFamily: Inter, fontSize: 14px, fontWeight: 400, lineHeight: 1.5714285714, letterSpacing: 0px}
  sdk-caption: {fontFamily: Inter, fontSize: 14px, fontWeight: 400, lineHeight: 1.2, letterSpacing: 0px}
  sdk-reference: {fontFamily: Inter, fontSize: 14px, fontWeight: 500, lineHeight: 1.5714285714285714, letterSpacing: 0px}
  sdk-editor: {fontFamily: JetBrains Mono, fontSize: 14px, fontWeight: 400, lineHeight: 1.2, letterSpacing: 0px}
  sdk-tabs: {fontFamily: Inter, fontSize: 13px, fontWeight: 500, lineHeight: 1.5384615, letterSpacing: 0px}
  sdk-navigation: {fontFamily: Inter, fontSize: 13px, fontWeight: 400, lineHeight: 1.8461538461538463, letterSpacing: 0px}
  sdk-code: {fontFamily: JetBrains Mono, fontSize: 11px, fontWeight: 400, lineHeight: 1.7273, letterSpacing: 0px}
rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  panel: 28px
  pill: 999px
spacing:
  none: 0px
  inset: 2px
  tooltip-block: 3px
  xxs: 4px
  icon-gap: 6px
  tooltip-inline: 7px
  compact: 8px
  sm: 10px
  related: 12px
  button-inline: 14px
  panel: 16px
  dialog-gap: 20px
  section: 24px
  chat: 32px
components:
  button-primary-md-default:
    backgroundColor: "{colors.action-neutral}"
    textColor: "{colors.on-action}"
    typography: "{typography.sdk-label}"
    rounded: "{rounded.md}"
    height: 36px
    padding: "{spacing.none} {spacing.button-inline} {spacing.none} {spacing.button-inline}"
    gap: "{spacing.xxs}"
  input-default:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.placeholder}"
    typography: "{typography.sdk-placeholder}"
    rounded: "{rounded.md}"
    sampleWidth: 320px
    height: 32px
    padding: "{spacing.none} {spacing.compact} {spacing.none} {spacing.compact}"
    gap: "{spacing.none}"
    borderColor: "{colors.input-border}"
    borderWidth: 0.5px
    borderAlignment: inner
  textarea-empty:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.placeholder}"
    typography: "{typography.sdk-placeholder}"
    rounded: "{rounded.md}"
    sampleWidth: 320px
    sampleHeight: 96px
    padding: "{spacing.compact}"
    gap: "{spacing.none}"
    borderColor: "{colors.input-border}"
    borderWidth: 0.5px
    borderAlignment: inner
  select-closed-unselected:
    fills: []
    rounded: "{rounded.none}"
    trigger: {fills: [], textColor: "{colors.ink}", typography: "{typography.sdk-label}", rounded: "{rounded.md}", padding: "{spacing.none} {spacing.button-inline}", gap: "{spacing.xxs}", borderColor: "{colors.outline-border}", borderWidth: 0.5px}
  tabs-theory:
    backgroundColor: "{colors.interaction-hover}"
    textColor: "{colors.ink}"
    typography: "{typography.sdk-tabs}"
    rounded: "{rounded.md}"
    padding: "{spacing.xxs}"
    gap: "{spacing.inset}"
  switch-unchecked-default:
    backgroundColor: "{colors.outline-border}"
    rounded: "{rounded.pill}"
    padding: "{spacing.inset}"
    gap: "{spacing.none}"
  lesson-text-body:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.sdk-body}"
    rounded: "{rounded.none}"
    padding: "{spacing.none}"
  code-block-header-visible-plain:
    backgroundColor: "{colors.code-surface}"
    textColor: "{colors.ink}"
    typography: "{typography.sdk-code}"
    rounded: "{rounded.lg}"
    contentPadding: "{spacing.panel}"
  media-default:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.sdk-caption}"
    rounded: "{rounded.sm}"
    padding: "{spacing.panel}"
    gap: "{spacing.related}"
  dialog-cancel-confirm:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    typography: "{typography.sdk-dialog-title}"
    rounded: "{rounded.panel}"
    padding: "{spacing.none} {spacing.none} {spacing.section} {spacing.none}"
    gap: "{spacing.dialog-gap}"
  reference-file-display:
    fills: []
    textColor: "{colors.sdk-link}"
    typography: "{typography.sdk-reference}"
    rounded: "{rounded.none}"
    padding: "{spacing.none}"
    gap: "{spacing.xxs}"
  navigation-expanded:
    fills: []
    textColor: "{colors.ink}"
    typography: "{typography.sdk-navigation}"
    rounded: "{rounded.none}"
    padding: "{spacing.none}"
    disclosureGap: "{spacing.icon-gap}"
  progress-in-progress:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.ink}"
    typography: "{typography.sdk-caption}"
    rounded: "{rounded.md}"
    padding: "{spacing.related}"
    gap: "{spacing.compact}"
  practice-number-draft:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.sdk-caption}"
    rounded: "{rounded.none}"
    padding: "{spacing.related}"
    gap: "{spacing.related}"
  practice-programming-editor:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.sdk-caption}"
    editorTypography: "{typography.sdk-editor}"
    rounded: "{rounded.none}"
    padding: "{spacing.panel}"
    gap: "{spacing.compact}"
---

## Overview

DSH Learn — учебная панель с курсами, материалами, практикой, проверкой и историей попыток. Документ предназначен кодинг-агенту: он фиксирует реальный дизайн, но не разрешает реализацию и не устанавливает ещё отсутствующий runtime-контракт.

Канонический режим — Light. Основа коллекции: [каталог2066](<.scratch/design-preparation-2026-11-17/catalog-2066.json>) и [полные снимки с квитанцией](<.scratch/design-preparation-2026-11-17/snapshot-receipt-2066.json>), 17 chunks / 137401 nodes. [After2074](<.scratch/design-preparation-2026-11-17/fix-after-2066.json>) и [manual receipt2076](<.scratch/design-preparation-2026-11-17/fix-final-receipt.json>) остаются историческими proofs, не снимками2084.

Текущее native состояние — [receipt2084](<.scratch/design-preparation-2026-11-17/effective-paint-final-receipt.json>), shape data revision2083; [узкая проекция](<.scratch/design-preparation-2026-11-17/effective-paint-evidence-2083.json>) покрывает 10 roots / 2718 nodes, не весь source graph. [Независимая Python-сверка](<.scratch/design-preparation-2026-11-17/effective-paint-reconciliation.json>) подтверждает прежние 59 targets, неизменные 382 definitions / 270 masters / 355 Control root IDs. 2084 — file revision, не public version ID; active page `01 Foundations`, selection0, пять посещённых viewports восстановлены.

Эстетическая проза опирается на реально просмотренный [исторический принятый снимок640](<.scratch/design-workflow-2026-11-12/geometry-code-640.png>), атрибутированный в [final review](<.scratch/design-workflow-2026-11-12/design-final-review-2026-11-16.md#L66-L77>). Видны белая область урока, отдельный кодовый viewport, информационный блок, поле тестового ввода и тёмное действие. Этот снимок не доказывает новые цвета; текущие 59 целей подтверждены семью actual PNG, реально просмотренными lead и [независимым reviewer](<.scratch/design-preparation-2026-11-17/visual-review-independent.md>).

**Key Characteristics:**
- Три самостоятельные роли {colors.canvas}, {colors.surface-1}, {colors.surface-2} совпадают только значением Light.
- Нейтральные действия {colors.action-neutral} отделены от {colors.accent} и {colors.sdk-link}.
- Roboto продукта, Inter SDK и JetBrains Mono кода на досках различают контексты. Семейства досок — образец: в плагине семейство берётся у DSH (решение владельца от 24.12.2026).
- 13 функциональных семейств представлены 14 curated entries; ещё один entry — общий Button baseline.
- 270 assets — ordinary components; названия `Property=Value` описывают образцы, не native variants.
- 382 определения в 15 sets не превращены в 382 правила реализации; полный каталог остаётся первичным.

## Colors

> Source: [каталог](<.scratch/design-preparation-2026-11-17/catalog-2066.json>), sets `modes/light`, `primitives`, `reference/stepik-exact`; [source manifest](<.scratch/design-preparation-2026-11-17/design-md-source-manifest.json>) сохраняет source values, IDs и hashes. Ниже 23 curated aliases документа, не новые Penpot tokens. Library colors: 0.

| Document alias | Реальное определение Light / происхождение |
| --- | --- |
| `canvas` / `surface-1` / `surface-2` | `dsh.color.bg.base` / `dsh.color.bg.layer.1` / `dsh.color.bg.layer.2` |
| `ink` / `ink-muted` / `ink-subtle` | `dsh.color.text.primary` / `secondary` / `tertiary` |
| `action-neutral` / `on-action` | `dsh.color.button.primary.fill` / `dsh.color.button.primary.text` |
| `accent` | `reference.stepik.color.accent`, set `reference/stepik-exact` |
| `sdk-link` | `dsh.color.action.primary` |
| `hairline` / `outline-border` | `dsh.color.border.layer.2` / `layer.3` → source primitive с alpha |
| `input-border` / `placeholder` | `learn.input.border` / `learn.input.placeholder` |
| `interaction-hover` | `dsh.color.interaction.hover` → `dsh.raw.color.c2631480f` |
| `code-surface` | `learn.code-block.surface` |
| `semantic-success` / `semantic-warning` / `semantic-error` | `stateDot.color.success` / `warning` / `error` |
| `featured` | `reference.stepik.color.featured`, set `reference/stepik-exact` |
| `error-frame` / `error-banner` / `error-icon` | `reference.stepik.task.error.frame` / `banner` / `icon`, тот же set |

### Brand & Accent

В согласованной дельте {colors.accent} применён к 40 link labels и 16 action heads; это объём новых привязок, не полный census прежнего использования акцента. Чёрные task actions сохранены. {colors.sdk-link} остаётся существующей SDK-ролью, а не универсальным безопасным текстовым цветом. Исторические [59 контрастных случаев2074](<.scratch/design-preparation-2026-11-17/affected-audit-2074.json>) дополнены [текущим scoped PASS59/59](<.scratch/design-preparation-2026-11-17/effective-paint-reconciliation.json>): 56 new-accent-observed + 3 transparent-outline-observed, не сертификация палитры.

### Surface

Canvas, layer1 и layer2 остаются отдельными ролями даже при равенстве Light. Кодовый фон — {colors.code-surface}, featured-блок — {colors.featured}; это предметные поверхности, не замена всей surface ladder.

### Text

Основной текст — {colors.ink}; второй и третий уровни — {colors.ink-muted}, {colors.ink-subtle}; подписи тёмных действий — {colors.on-action}. Placeholder {colors.placeholder} сохранён по источнику и остаётся известным контрастным риском. Прозрачность {colors.input-border} равна 41/255; `resolved` каталога теряет alpha, поэтому источник цвета — `token.value` с рекурсивным раскрытием aliases.

### Semantic

{colors.semantic-success}, {colors.semantic-warning}, {colors.semantic-error} — роли StateDot, не утверждение AA для текста. {colors.error-frame}, {colors.error-banner}, {colors.error-icon} — отдельные роли ошибочного ответа; одно числовое совпадение не разрешает замену семантики.

### Dark definitions — rendering gap

`modes/light` active=true, `modes/dark` active=false; по 73 определения. Native theme objects: 0. Настоящие source definitions Dark: `bg.base→dsh.raw.color.c151517`, `bg.layer.1→c232324`, `bg.layer.2→c2c2c2e`, `text.primary→cf9fafb`, `text.secondary→ccfd3d6`, `text.tertiary→cadb2b8` (префикс цветовых ролей `dsh.color.`, primitive-префикс `dsh.raw.color.`).

`dsh.color.button.primary.fill→dsh.raw.color.cf9fafb`, `primary.text→dsh.raw.color.c0f1115`, `dsh.color.action.primary→dsh.raw.color.c7aaaff`; `learn.input.border` имеет source value `#FFFFFF33`. Это определения, не просмотренный Dark-рендер: inactive-set `resolved` отражает активный Light и не подходит для извлечения Dark. Все остальные Dark values — только из соответствующего set в [полном каталоге](<.scratch/design-preparation-2026-11-17/catalog-2066.json>).

## Typography

### Font Family

Roboto — продуктовая Stepik-derived оболочка; Inter — общие SDK/owner specimens; JetBrains Mono — код. Typography assets: 0. По решению владельца от 24.12.2026 семейство шрифта в плагине берётся у DSH и темы, а размеры, начертания и иерархия — с досок; см. LIB-59 в [правилах панели](docs/business-logic/library-and-navigation.md).

### Hierarchy

Каждый map содержит пять полей реального text shape. Источник SDK — `02 Components`, chunks [000](<.scratch/design-preparation-2026-11-17/page-585ce1b5-f426-8075-8008-ea64d1615f4a-chunk-000.json>)/[010](<.scratch/design-preparation-2026-11-17/page-585ce1b5-f426-8075-8008-ea64d1615f4a-chunk-010.json>); продукт — [640 chunk000](<.scratch/design-preparation-2026-11-17/page-6355b972-e08b-8059-8008-f10516204281-chunk-000.json>). Полные source IDs и текст — в [manifest](<.scratch/design-preparation-2026-11-17/design-md-source-manifest.json>).

| Style | Text shape ID / употребление |
| --- | --- |
| {typography.product-title} | `6355b972-e08b-8059-8008-f1051e88fbda`, заголовок шага |
| {typography.sdk-heading} | `e24280e9-9035-8039-8008-eab051e849af`, Markdown h1 |
| {typography.product-navigation} | `6355b972-e08b-8059-8008-f1051e88fb97`, nav label, не весь body продукта |
| {typography.sdk-dialog-title} | `e24280e9-9035-8039-8008-eab040b3ec53`, modal title |
| {typography.product-code} | `6355b972-e08b-8059-8008-f1051e88fbd6`, код урока |
| {typography.sdk-body} | `e24280e9-9035-8039-8008-eab06070f67d`, Markdown paragraph |
| {typography.sdk-label} | `e24280e9-9035-8039-8008-ea7d0138c4fc`, Button label |
| {typography.sdk-placeholder} | `e24280e9-9035-8039-8008-eaadb70c33d4`, Input placeholder |
| {typography.sdk-caption} | `e24280e9-9035-8039-8008-eaad75aa2000`, media caption |
| {typography.sdk-reference} | `e24280e9-9035-8039-8008-eaada5b1b3b8`, file reference |
| {typography.sdk-editor} | `644554f3-9c28-803f-8008-eb52dd6263ef`, editor content |
| {typography.sdk-tabs} | `e24280e9-9035-8039-8008-eaadc1c55889`, selected tab |
| {typography.sdk-navigation} | `e24280e9-9035-8039-8008-eaae9fbd45be`, DisclosureRow title |
| {typography.sdk-code} | `e24280e9-9035-8039-8008-eaaddb44997f`, CodeBlock code |

### Principles

Нулевой tracking всех curated styles извлечён, а не принят по умолчанию. Близкие lineHeight у {typography.sdk-label} и {typography.sdk-placeholder} сохранены без округления. `mixed` у текста урока не превращается в выдуманный единый вес; map не является полным каталогом rich-text ranges.

## Layout

### Spacing System

{spacing.compact}/{spacing.related}/{spacing.panel}/{spacing.section}/{spacing.chat} соответствуют `dsh.layout.spacing.compact/related/panel/section/chat`. {spacing.none}/{spacing.xxs}/{spacing.icon-gap}/{spacing.sm}/{spacing.button-inline} — `dsh.raw.spacing.px0/px4/px6/px10/px14`; {spacing.inset} — `learn.choice.inset.track`; {spacing.tooltip-block}/{spacing.tooltip-inline} — `learn.overlays.tooltip.padding.block/inline`; {spacing.dialog-gap} — `learn.overlays.modal.gap`.

Базовый ритм связан с 4px, но это не запрет source-specific исключений: 0.5px stroke, {spacing.inset}, {spacing.tooltip-block}, {spacing.icon-gap}, {spacing.tooltip-inline}, {spacing.sm}, {spacing.button-inline} сохраняются. Значения не округлять и не распространять на соседние контексты автоматически.

### Grid & Container

Четыре реальные editable pages — 300/480/640/1440. Размеры sampleWidth и sampleHeight в maps — fixtures, не responsive rules; в частности ширина Input не устанавливает минимальную ширину страницы. Gallery frames — рабочие витрины, не продуктовые контейнеры.

### Whitespace Philosophy

В просмотренном историческом640-примере пояснение, код, ввод и действия образуют вертикальную последовательность; интервалы задают границы чтения, а не декоративную сетку карточек. Source-derived border-box mirrors и дробная геометрия остаются в [снимках](<.scratch/design-preparation-2026-11-17/snapshot-receipt-2066.json>), не нормализуются этой документацией.

## Elevation & Depth

Система не полностью flat: у SegmentedControl и Modal есть реальные shadow bindings. Для точного воспроизведения читать `learn.tabs.control.elevation.complete`, `learn.overlays.elevation.prominent/panel`, `menu.surface.elevation` и `learn.overlays.elevation.toast` в [каталоге](<.scratch/design-preparation-2026-11-17/catalog-2066.json>); значения с alpha брать из source, не обесцвеченного `resolved`. Универсальная лестница z-index не извлечена. Input/Outline используют inner stroke, не придуманную тень.

## Shapes

### Border Radius Scale

{rounded.xs}/{rounded.sm}/{rounded.md}/{rounded.lg}/{rounded.panel} — `dsh.radius.xs/sm/md/lg/panel`; {rounded.none} — `reference.stepik.radius.zero`; {rounded.pill} — `learn.progress.tag.radius` и `learn.choice.radius.track`. Равные значения не объединяют source roles. Input/Button используют {rounded.md}, CodeBlock — {rounded.lg}, Modal — {rounded.panel}; rectangular practice wrappers и pill controls сосуществуют. Это не полный перечень локальных радиусов.

## Components

> Source: реальные `02 Components` tree и 270 ordinary assets в [каталоге](<.scratch/design-preparation-2026-11-17/catalog-2066.json>); [manifest](<.scratch/design-preparation-2026-11-17/design-md-source-manifest.json>) связывает каждый curated entry с main и descendants. Ниже 13 семейств из [coverage index](<docs/design/penpot/component-coverage-matrix.md#L9-L23>); его исторические статусы не являются текущим verdict. Неприведённые states читать из полного каталога и chunks, не достраивать по соглашениям SDK.

Общий baseline **`button-primary-md-default`**: main `e24280e9-9035-8039-8008-ea7d012b3704`, gallery `Button — State matrix`.
- Fill/text {colors.action-neutral}/{colors.on-action}, type {typography.sdk-label}, radius {rounded.md}, padding {spacing.none}/{spacing.button-inline}, gap {spacing.xxs}; height из map. Lead повторно прочитал этот sample при2076.
- Реальные имена: `Variant=Primary|Ghost|Outline|Toolbar`, `Size=Md|Sm`, `State=Default|Hover|PressedPointer|FocusKeyboard|Disabled`. Это ordinary assets, не native variant axes. Три продуктовые pagination Outline-копии восстановлены до `fills=[]`; текущая page2 осталась Primary.

### Input
**`input-default`**, **`textarea-empty`** — однострочный ввод и пустой многострочный ответ. Mains `e24280e9-9035-8039-8008-eaadb62652c8` / `e24280e9-9035-8039-8008-eab149a8b34c`.
- {colors.surface-1}, {colors.placeholder}, {typography.sdk-placeholder}, {rounded.md}; точные sample dimensions и inner border — в maps. Textarea padding {spacing.compact} со всех сторон; Input — по горизонтали. Lead повторно прочитал оба sample при2076.
- Gallery содержит Default/FocusWithin, Text, NumberError и Empty; это не обещание runtime validation. Контраст placeholder не исправлялся.

### Select
**`select-closed-unselected`** — main `e24280e9-9035-8039-8008-eaad78f7a386`; wrapper без fill, Outline trigger `e24280e9-9035-8039-8008-eaad78fe0c28`.
- Trigger: {colors.ink}, {typography.sdk-label}, {rounded.md}, {colors.outline-border}; не заливать прозрачный wrapper белым по догадке.
- Каталог: `State=Closed|Open|Disabled|FocusKeyboard|Hover|Error`, `Value=Unselected|Selected|Multiple|LongLabel`; отдельные Empty/Filtered/NoResult. Это конечные имеющиеся samples, не полное декартово произведение. Готовый публичный Select/Combobox пока не установлен.

### Tabs
**`tabs-theory`** — SegmentedControl main `e24280e9-9035-8039-8008-eaadc13ad6c1`, `Selected=Theory`.
- Track {colors.interaction-hover}, {rounded.md}, padding {spacing.xxs}, gap {spacing.inset}; selected child — {colors.surface-1}/{rounded.sm}, label {typography.sdk-tabs}. SegmentedTabs — другой существующий контекст, не тот же контракт.

### Choice
**`switch-unchecked-default`** — Switch main `e24280e9-9035-8039-8008-eaadea50f7f5`, `Checked=False, State=Default`.
- Track {colors.outline-border}/{rounded.pill}, inset {spacing.inset}; thumb — реальный ellipse, source `learn.choice.size.thumb` и `learn.choice.color.switch.thumb.off`.
- Отдельные Checkbox/Radio samples имеют совпадающие short names: различать gallery/main IDs. Имена Checked/Focus/Disabled не доказывают ARIA и inactive semantics; публичный Radio не подтверждён.

### Lesson Text
**`lesson-text-body`** — MarkdownText main `e24280e9-9035-8039-8008-eab051a57946`, `Variant=Body`; есть отдельный Compact.
- Paragraph {typography.sdk-body}, h1 {typography.sdk-heading}, {colors.ink}, {colors.canvas}, radius {rounded.none}. Lists, blockquote, attribution, inline code и table overflow существуют отдельными образцами; продуктовый Roboto не заменяется этой Inter-витриной.

### Code Block
**`code-block-header-visible-plain`** — main `e24280e9-9035-8039-8008-eaadda3a953d`, `Header=Visible, Lines=Plain`.
- {colors.code-surface}/{rounded.lg}, code {typography.sdk-code}, content padding {spacing.panel}; header и code имеют разные lineHeight. Каталог включает Hidden/Numbered, Syntax=Highlighted, Output=Error|Success и static Wrap=On|Off. CodeBlock — отображение, не доказанный редактор/исполнитель.

### Media
**`media-default`** — LessonFormula main `e24280e9-9035-8039-8008-eaad75549c04`, gallery «Формулы и медиа урока»; Default здесь не обозначает все медиа.
- {colors.canvas}/{rounded.sm}, {typography.sdk-caption}, padding {spacing.panel}, gap {spacing.related}. Существуют другие Inline/Block, Loaded/Unavailable и player Loading/Error/Recovery assets; renderer, альтернативы и media policies не устанавливаются именами макетов.

### Overlays
**`dialog-cancel-confirm`** — main `e24280e9-9035-8039-8008-eab04040ef22`, `CancelConfirm`.
- {colors.surface-2}/{rounded.panel}, title {typography.sdk-dialog-title}, gap {spacing.dialog-gap}; footer имеет inline padding {spacing.section} и gap {spacing.compact}. Имеются Tooltip, HoverCard, Toast, RiskConfirmation и общие empty/error/loading samples, не единый готовый Popover API.
- Исторические четыре native overlay runtime paths приняты при2063 (480/640/1440) и2065 (300), см. [атрибуцию](<.scratch/design-workflow-2026-11-12/overlay-runtime-final-2065.md>). Это не повторный runtime2084 и не keyboard/network proof.

### Reference
**`reference-file-display`** — ReferenceChip main `e24280e9-9035-8039-8008-eaada4c22266`, `Appearance=File, Mode=Display`.
- Без fill; {colors.sdk-link}/{typography.sdk-reference}, gap {spacing.xxs}. Command/Folder/Session/Skill, Source/Version/Unavailable/Excerpt/Attachment/Quote draft — отдельные реальные assets. Сам chip не реализует цитирование в черновик.

### Navigation
**`navigation-expanded`** — CourseModule main `e24280e9-9035-8039-8008-eaae9fb52082`, `Expanded`; дочерний DisclosureRow `e24280e9-9035-8039-8008-eaae9fbd45bd`.
- {colors.ink}/{typography.sdk-navigation}, row gap {spacing.icon-gap}; прозрачный wrapper. Collapsed/Selected/Prepared/Unprepared/Completed различать по actual asset IDs, не синтезировать из цвета. Универсальный публичный Tree не подтверждён.

### Progress
**`progress-in-progress`** — MaterialProgress main `e24280e9-9035-8039-8008-eaaea2d67c8d`, `State=InProgress`.
- {colors.surface-1}/{rounded.md}, {typography.sdk-caption}, padding {spacing.related}, gap {spacing.compact}. Каталог отдельно содержит threshold, best/last result, history/limit, zero-point, Tag tones и Pill states. Материалы, баллы и формальный порог — разные понятия; fixture40% не бизнес-дефолт.

### Practice Basic
**`practice-number-draft`** — main `e24280e9-9035-8039-8008-eaae9e25b6aa`, `Type=Number, State=Draft`.
- {colors.canvas}/{rounded.none}, {typography.sdk-caption}, padding/gap {spacing.related}; вложенный Input сохраняет собственный source style, критерий и draft status — отдельные подписи.
- Реальные Choice/MultipleChoice/Sort/Matching/Table/Gaps/Formula/FreeResponse/TextProblem/NoPoints и feedback states читать из каталога. Техническая ошибка без расхода попытки отлична от неверного ответа; разные states не сливать.

### Practice Code
**`practice-programming-editor`** — main `644554f3-9c28-803f-8008-eb10ceac08f0`, `Programming=Editor`.
- {colors.canvas}/{rounded.none}, padding {spacing.panel}, gap {spacing.compact}; editor content {typography.sdk-editor}. Внутри показаны Focus/Filled/ReadOnly/Disabled; есть SQL/Data/HTMLCSS/Parsons/Common=Feedback assets. Это композиция владельца, не runtime sandbox.
- Python3.12, 15 секунд, 256MB, stdin и баллы на историческом скриншоте — fixtures конкретного задания. Они не устанавливают provider, лимиты, file/MIME policy или обязательную среду исполнения.

## Do's and Don'ts

### Do
- Выбирать source по gallery + component ID + main ID: short names повторяются.
- Сохранять разные surface roles и роли текста (оболочка, SDK, код): это подтверждено каталогом и shape metrics. Семейства этих ролей в плагине даёт DSH, на досках остаются Roboto, Inter и JetBrains Mono.
- Брать alpha из source values, оставлять реальные off-grid и border-box исключения.
- Для изменённых copies использовать проекцию2083 и receipt2084; [текущий handoff](<.scratch/design-workflow-2026-11-12/final-handoff.md#handoff-2084>) читать с его revision-границами.

### Don't
- Не заменять тёмные task actions синим повсеместно: согласованный subset ограничен 56 синими cases.
- Не считать обычные `Property=Value` assets native variants или sample width адаптивным правилом.
- Не распространять scoped visual PASS59/59 на всю библиотеку, Dark или runtime; неизвестное остаётся в Known Gaps.

## Responsive Behavior

Наблюдаются отдельные представления 300/480/640/1440, а не автоматически media-query breakpoints. По [receipt2066](<.scratch/design-preparation-2026-11-17/snapshot-receipt-2066.json>) это 115/58/140/184 board roots, всего497; на300 дополнительно standalone text, поэтому top-level objects там116. Принятые code overflow viewports и overlay paths относятся к конкретным контекстам. Точные CSS-пороги, reflow и motion не извлечены из native frames. Однако [принятое UX3](<.scratch/design-preparation-2026-11-17/handoff-clarifications.json>) прямо задаёт ограничения: доступная ширина продуктового контейнера, сохранение существующих представлений и уже показанных узких композиций при недостатке места, context курса/шага, input, focus и outline-visibility preference при resize. Это approved clarification, не вывод из board widths; точные CSS-пороги выбираются при реализации в этих границах.

**Поправки после приёмки этапа 1.** Для Courses и «Моё обучение» применяется [требование к положению страниц](.scratch/dsh-learn-roadmap/screens.md#first-milestone-corrections) на четырёх ширинах. При смене экранов, загрузке и вводе сохраняется положение общих частей панели. Видимый скелет повторяет геометрию конкретного экрана; при коротком ответе не мигает, при долгом ожидании мягкое движение отключается настройкой уменьшения движения. Различимость подложек и шкал строится на тоне, не на резких контурах. Проверка — по [сверке дизайна](docs/agents/design-acceptance.md#transitions-and-response); исторические снимки не подтверждают движение или способ ввода.

**Движение после приёмки этапа 1.** Подходящий публичный эффект DSH используется на своём месте: например, анимация строк после действия, а не при первом чтении или полной замене списка. Для переходов страниц, материала, оглавления и смены скелета содержимым — небольшое общее оформление на ролях времени и кривых темы DSH, без новой библиотеки. Движение не сдвигает общую геометрию, не откладывает действие и не продолжает устаревший переход после новой команды. При настройке уменьшения движения содержимое и итоговые состояния остаются доступны без анимации. Публичные компоненты и точные имена CSS-переменных сверяются с реально используемой версией SDK перед реализацией.

**Совместимость тем после приёмки этапа 1.** Одна роль темы DSH (`--dsw-*`) на одно значение для пользователя: общий цвет, подложка, акцент, видимая граница или форма назначаются в общем месте, не в отдельных правилах для Claude Style или другой темы. Фиксированные радиусы 2/4/8/12 px проверяются: если для смысла есть нативная роль формы, используется она. Различимость поверхностей, состояние и читаемость не зависят от того, какое значение роли даёт тема. Сверка всех экранов конца этапа 2 включает base и фактически загруженный DSH Claude Style в Light и Dark на всех четырёх ширинах. Дополнительные темы с другой палитрой, выраженными границами и жёсткими углами и прозрачными поверхностями выбираются по подтверждённой совместимости, источнику и лицензии. Владелец отдельно подтверждает точный список до установки на изолированный стенд без ключей; дефект сторонней темы не обходится специальным CSS панели.

## Iteration Guide

1. Найти подходящий curated entry, затем открыть исходный main/descendants в [manifest](<.scratch/design-preparation-2026-11-17/design-md-source-manifest.json>); для другого состояния — полный [каталог](<.scratch/design-preparation-2026-11-17/catalog-2066.json>) и Components chunks.
2. Сохранить Light roles и контекст шрифта. Document aliases переносить как ссылки на реальные определения, а не создавать одноимённые Penpot tokens автоматически.
3. Для product copies сначала сверить [59 исправлений](<.scratch/design-preparation-2026-11-17/approved-fixes-report.md>), проекцию2083 и receipt2084; не брать прежний синий fill из2066 как текущий.
4. Перед реализацией установить публичный runtime/SDK target и согласовать нерешённые контракты. Использовать public exports выбранной версии, без deep imports из установки host.
5. После изменения затронутого scope lead выполняет обязательную визуальную проверку и отдельные runtime/a11y критерии. Data checks не закрывают этот gate; приложение данной документацией не создаётся.

## Known Gaps

- **Mandatory visual gate ЗАКРЫТ только для scoped59.** [Независимый review](<.scratch/design-preparation-2026-11-17/visual-review-independent.md>) и lead реально просмотрели все 7 PNG; paint-checks покрывают 59 unique IDs без пропусков. Metadata2076 было недостаточно: на300 getter/token показывали approved accent, raster оставался SDK-blue. Обновлены только 10 уже approved texts: полный original-color range → approved-color range в разных calls, затем late token apply при пустой selection; остальные 30 texts480/640/1440 уже rendered correct и не переписывались. PNG получены из backing pixmap собственного существующего окна через изолированный XComposite, без activation/redirection/screen capture. Это наблюдаемая консистентность paint, не доказанная внутренняя причина renderer и не инфраструктурный fix.
- **Manual checkpoint2084, не AA certification.** [Текущая version](<.scratch/design-preparation-2026-11-17/effective-paint-final-receipt.json>): `Prep — 59 approved targets: data and scoped visual checks passed`, createdAt `2026-11-17T15:25:26.918Z`, isAutosave=false. 62 measured library text failures **RETAINED** по approved scope; 1174 indeterminate texts, 69 conditional targets, focus/ARIA/keyboard/reflow/persistence и code-only проверки из [аудита](<.scratch/design-preparation-2026-11-17/accessibility-audit-2066.md>) не получают PASS. Исходные 394 строки приняты пользователем через `design-md-final-review → Да, перейти к handoff`; эта factual lead revision сохраняет normative maps и не заявляет пользовательского approval нового SHA.
- Строгая rendered-bounds/glyph pixel identity **не PASS**: 40 computed glyph metric differences относительно2066, max |Δy|=0.4499969482421875px, max |Δwidth|=0.0270843505859375px, Δx=Δheight=0. Новые 10 отличаются от2074 только textBounds; прочие projection fields всех2718 nodes, authored frames/fonts/font IDs/text/routes сохранены, 40 TextRangeStyle before/after равны. Fresh native rectangular checks220 для40 texts — все full/full, newly clipped=0; независимая Python-сверка повторила результат. Это не raster/rounded-corner identity. [Evidence2083](<.scratch/design-preparation-2026-11-17/effective-paint-evidence-2083.json>) / [reconciliation](<.scratch/design-preparation-2026-11-17/effective-paint-reconciliation.json>); старые30/170 остаются историческими2074.
- Governance: 220 exact binding proposals и четыре non-exact alpha decisions не применены; 0.5 и128/255 не считать равными. Общие masters, Control и Archive не менялись. [Согласованные границы](<.scratch/design-preparation-2026-11-17/approval-2066.json>) не разрешают массовую retokenization или исправление всей библиотеки.
- **Нет публичного runtime/SDK target.** Проект не содержит application source, package manifest, lockfile или build configuration. Исторические installed SDK versions в coverage — индекс исследования, не compatibility target; абсолютные deep imports из host недопустимы. Будущие paths/scripts здесь не назначены.
- Maps намеренно curated: 23 colors, 14 typography, 7 rounded, 14 spacing, 15 component entries, а не полный каталог382 definitions/270assets. Полный первичный набор — [каталог2066](<.scratch/design-preparation-2026-11-17/catalog-2066.json>), историческая copy-only дельта — [after2074](<.scratch/design-preparation-2026-11-17/fix-after-2066.json>), текущая scoped проекция —2083; полный fresh graph2084 не собран. Native themes/library colors/typography assets/native variants: все0; два mode sets не заменяют theme objects.
- Dark source definitions известны, Dark rendering и полная state/theme parity не проверены. Mixed/range typography не сведена к единому выдуманному стилю; font loading/fallback, motion, z-index/portal ownership, keyboard/modal focus, ARIA, реальные hit regions, zoom/reflow и input persistence остаются непроверенными.
- Provider/runtime isolation, production file/MIME limits, точные CSS-пороги, reflow и motion не извлечены из native frames; принятые UX3 container/context/input/focus/outline constraints действуют независимо от этой границы извлечения. Все размеры и примеры в samples контекстны; две страницы курсов и5/5 элементов не универсальное правило пагинации. Владелец последующих canvas/visual изменений — lead; решения о будущей реализации остаются за пользователем. Приложение не разрабатывалось; application/runtime проверки NOT RUN.
