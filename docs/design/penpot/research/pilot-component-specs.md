# Pilot: Menu, DisclosureRow и StateDot

Статический design handoff после [матрицы компонентов](component-matrix.md), [публичного SDK](sdk-public-primitives.md), [инвентаря](sdk-inventory.md), [плана](../component-plan.md) и [брифа](../pilot-screen-brief.md). Публичные CSS, declarations и скомпилированный [lib/index.js](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/index.js) версии `@deepseek-ai/dsh-client-ui-primitives` 0.2.1-rc.2 — источники, не исполняемый код; отдельный опубликованный `src/Button.tsx` ранее вернул 404, исходный TSX этих компонентов не считается прочитанным. Базовые light/dark — статическая [тема 0.2.1-rc.2](https://unpkg.com/@deepseek-ai/dsh-client-ui-theme@0.2.1-rc.2/lib/client.js), не текущие overrides. Единицы — CSS px; это не универсальная сетка или шкала углов.

## Menu и MenuSurface

| Источник → условие | Значение → применение в пилоте |
| --- | --- |
| [Menu types](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/Menu.d.ts) → controlled | Owner задаёт `open`, `anchor`, `onClose`, подписи, элементы и действия. Для строки «Цитировать» owner обеспечивает `onSelect`; компонентная строка имеет `role=menuitem`, закрытие решает owner. Связка с выделением и вставкой в draft не подтверждена. |
| Те же types → keyboard | Стрелки перемещают фокус, Escape и Shift+Tab закрывают и возвращают фокус к первой кнопке anchor; Tab на сфокусированной строке активирует её. Это контракт SDK, не проверка пилота. |
| [Menu CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/Menu.module.css) → standard list | Border-box, padding 4, gap 0, ширина min 144/max 360, border 0; стандартная строка min-height 34, padding 6 8, gap 6, radius `--dsw-radius-md` (12), 13/20, icon/check 14×14. Не устанавливать фиксированную ширину. |
| Тот же CSS → `.item:hover:not(:disabled)`, `.item:focus-visible:not(:disabled)` | `--dsw-alias-interactive-bg-hover`; focus имеет `outline: none`, заливка служит индикацией. `.item:disabled` opacity 0.4 и `cursor: not-allowed`; default фон transparent, текст `--dsw-alias-label-primary`. |
| Тот же CSS → selection и danger | `.selected` transparent с check; `.selectedFill` удерживает hover fill. `.danger` использует `--dsw-alias-state-error-primary`; hover/focus — `--dsw-alias-interactive-bg-hover-danger`. Эти варианты не обязательны для одной строки цитирования. |
| Тот же CSS → placement | In-place list absolute, top `calc(100% + 4px)`, left 0, z-index 100; top side использует bottom `calc(100% + 4px)`, align end — right 0. Portal fixed, z-index 1100, координаты из anchor; types допускают `right`, но его точная геометрия здесь не установлена. Положение относительно выделенного текста — задача owner, не готовое поведение. |
| [MenuSurface CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/MenuSurface.module.css) и [types](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/MenuSurface.d.ts) → материал | Surface radius `--dsw-radius-lg` (16), compact `--dsw-radius-md` (12); отдельный слой inset 0, `background: var(--dsw-menu-surface-fill)` и `backdrop-filter: var(--dsw-menu-backdrop-filter)`, без pointer events. Не заменять непрозрачным белым прямоугольником. |
| [Тема](https://unpkg.com/@deepseek-ai/dsh-client-ui-theme@0.2.1-rc.2/lib/client.js) + Menu CSS → elevation | `--dsw-menu-backdrop-filter: blur(40px) saturate(150%)`; `--dsw-elevation-prominent: var(--dsw-elevation-stroke), 0 3px 8px 0 #0000000a, 0 0 20px 0 #0000000d`, stroke `0 0 0 .5px var(--dsw-elevation-stroke-color)`. Menu list/submenu задаёт stroke color `--dsw-alias-border-l1`; учитывать область наследования и `body[data-ds-dark-theme] [data-menu-material]` → L3, не считать все поверхности одинаковыми. Фактический каскад не проверен. |
| MenuSurface CSS → `html[data-platform='darwin'] .backing` | Fixed backing привязан CSS anchors к границам конкретного меню, `--dsw-alias-bg-base`, z-index -1; иначе скрыт. Размытие относится к material-слою, не ко всему поддереву, чтобы не ограничивать вложенные меню и fixed overlays. Реальный рендер и поддержка anchors не проверены. |

## DisclosureRow

| Источник → условие | Значение → применение |
| --- | --- |
| [Types](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/DisclosureRow.d.ts) → controlled | Owner предоставляет `icon`, `title`, `open`, `expandable`, `onToggle`; `children`, `collapsedContent`, `headerAccessory`, `running`, `expandOnRowClick`, `previewChevron` и `keepContentWhenOpen` опциональны. Accessory — отдельное действие вне disclosure target и shimmer. Open/closed — состояния строки; это не экспортируемый Tree и не логика выбора курса. |
| [CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/DisclosureRow.module.css) → геометрия | Высота `calc(24px + var(--dsh-content-font-delta, 0px))`; leading `calc(16px + var(--dsh-content-font-delta, 0px))` квадрат, margin-right 6; не-StateDot SVG `calc(14px + var(--dsh-content-font-delta, 0px))`; title `var(--dsh-content-font-size-secondary, 13px)` / `calc(24px + var(--dsh-content-font-delta, 0px))`. При default delta 0 это 24, 16, 14 и 13/24; сохранить формулы для других настроек. |
| Тот же CSS → состояния | `.row` tertiary, `.row:hover` secondary; `[data-expandable]` cursor pointer. При наличии accessory header gap 8 и row `flex: 0 1 auto`; при hover `.iconIdle` opacity 0 и `.chevronHover` opacity 1, если соответствующие элементы присутствуют. Reduced motion отключает transition строки. Отдельные disabled/selected/focus стили не установлены. |

## StateDot

| Источник → условие | Значение → применение |
| --- | --- |
| [Types](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/StateDot.d.ts) и [CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/StateDot.module.css) → `dot` | Ровно `done`, `warning`, `ongoing`, `error`, `idle`; `Active` нет. Solid default слот 10×10, core inset 20% = 6×6; ongoing default 14×14. `size` задаёт внешний диаметр. |
| CSS → solid | `[data-state=done/warning/error/idle]` соответственно `--dsw-alias-state-success-primary`, `--dsw-alias-state-warn-primary`, `--dsw-alias-state-error-primary`, `--dsw-alias-state-idle-primary`. |
| CSS → ongoing | `--dsw-alias-label-tertiary`; ring stroke 2, круглый конец, track opacity 0.25, вращение и дуга 1.5 s. При reduced motion анимация отключена, dash `18 150`, offset `-3`. Это техническая выполняющаяся операция, не прогресс студента. |
| CSS → `step` | Круг, border 1.5; done/error заполнены своим state color, warning имеет цветной border; базовые border tertiary и foreground `--dsw-alias-label-primary-foreground`. Не назначать остальные визуальные детали по предположению. |
| Types → смысл | `aria-hidden`; owner обязан дать читаемую смысловую подпись и определить соответствие предметным статусам. Один цвет не заменяет текст. |

## Проверенные роли и пробелы

Цвета `#RRGGBBAA` сохраняют alpha. Значения ниже из [сводки матрицы](component-matrix.md#цветовые-роли-для-токенизации-пилота) и [инвентаря](sdk-inventory.md#карта-токенов-базовая-тема-host); base light/dark, без утверждения о live-теме.

| CSS role → light / dark | Документированное соответствие среди 108 → применение |
| --- | --- |
| `--dsw-alias-label-primary` → `#0f1115` / `#f9fafb` | `dsh.color.text.primary` → Menu text/check. |
| `--dsw-alias-label-secondary` → `#61666b` / `#cfd3d6`; `--dsw-alias-label-tertiary` → `#81858c` / `#adb2b8` | `dsh.color.text.secondary` и `dsh.color.text.tertiary` → Disclosure hover/default и spinner. |
| `--dsw-alias-interactive-bg-hover` → `#2631480f` / `#ffffff14` | `dsh.color.interaction.hover` → Menu hover/focus/fill selection. |
| `--dsw-alias-border-l2` → `#0000001a` / `#ffffff1f`; `--dsw-alias-bg-base` → `#fff` / `#151517` | `dsh.color.border.layer.2`, `dsh.color.bg.base` → separator/footer и Darwin backing. |
| `--dsw-alias-label-primary-foreground` → `#fff` / `#0f1115` | `dsh.color.button.primary.text` документирован для Button; тот же CSS alias нужен StateDot step, но отдельная семантическая роль step не документирована. |
| State success/warn/error/idle → `#22c55e` / `#22c55e`, `#f59e0b` / `#f59e0b`, `#ec1313` / `#f25a5a`, `#d4d4d4` / `#545557` | Отдельные роли этих состояний в опубликованной карте 108 не перечислены: кандидаты для последующего предложения, не созданные токены. |
| `--dsw-alias-menu-icon` → `#353638` / `#ebeef2`; `--dsw-alias-interactive-bg-hover-danger` → `#ec13130d` / `#f25a5a26` | Отдельные menu icon и danger-hover роли в документированной карте не найдены; нужны только при использовании соответствующих элементов. |
| `--dsw-menu-surface-fill`, `--dsw-menu-backdrop-filter`, `--dsw-elevation-prominent`, `--dsw-alias-border-l1` | Отдельные роли материала, blur и elevation/stroke в документированной карте не найдены. [CSS релизного коммита](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/packages/client/ui-theme/src/styles/design-platform.css) даёт fill `rgba(248,249,250,0.58)` / `rgba(67,69,74,0.45)`, L1 `rgba(0,0,0,0.04)` / `rgba(255,255,255,0.06)`; dark fill также подтверждён опубликованным bundle. Light в опубликованном bundle отдельно не проверен из-за усечения ответа. Darwin overrides `--dsw-specific-menu`, не `--dsw-menu-surface-fill`; не подменять layer-1. |

[План](../component-plan.md) документирует 108 токенов по количеству, но не полный поимённый экспорт: «не найдены» означает отсутствие в доступной документированной карте, а не доказательство отсутствия в самом файле. Перед предложением новых ролей ведущему сверить полный перечень; одинаковое значение не делает разные семантические роли взаимозаменяемыми. Токены здесь не создаются.

## Оставшиеся проверки

Не проверены live-каскад и overrides, фактическое разрешение menu shadow при всех scope, опубликованное значение light fill независимо от исходника релизного коммита, координаты side right, визуальный рендер, контраст, клавиатура/accessibility и интеграция выделения с composer. Статичный дизайн не подтверждает runtime-поддержку. После Button review ведущий выбирает нужные controls и проверяет эти условия на согласованном этапе; этот документ не изменяет canvas, профиль или приложение.
