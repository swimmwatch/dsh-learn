# Claude 0.19.9 + SDK Button: статический контракт

## Область и доказательства

Это исследование для будущих Claude-наборов и кадров, не новая палитра и не проверка работающего интерфейса. Контролируемый срез: публичный primitives **0.2.1-rc.2**, базовая тема той же версии и установленный [dsh-claude-style 0.19.9](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/package.json#L1-L5>), default Claude colour card, отдельно light/dark, без других overrides. Вместо исходного `typeface=claude` используется ранее согласованный host-font preview: Inter для UI и JetBrains Mono для кода; это не утверждение о реальном host. Проприетарные шрифты и artwork не копируются. Контекст и ранее принятые ограничения: [Claude snapshot](claude-preview-tokens.md), [матрица](component-matrix.md), [совместимость](theme-compatibility.md), [план](../component-plan.md).

Первичные источники: [точный Button CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/Button.module.css), [публичные типы](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/Button.d.ts), [STYLE установленного skin](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L59-L78>), ограниченный поиск селекторов в [установленном bundle](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/lib/client.js#L12-L13>) и [базовая тема](</home/dmitry-vasiliev/.npm/_npx/78be13bdbdc65bc8/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js#L1413-L1416>). JS только прочитан, не исполнялся. Классы Button ниже — локальные CSS-модуля, а не обещание буквальных DOM class names.

## Роли и вычисление

Значения skin — документированные значения default card [STYLE:125–167](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L125-L167>); значения, оставленные host, — **вывод** для указанной базовой темы, не всеобщая гарантия. Прозрачные значения не сплющивать до выбранной подложки.

| CSS роль | Light | Dark | Источник |
| --- | --- | --- | --- |
| `--dsw-alias-button-primary-fill` | `#d97757` | `#d97757` | skin |
| `--dsw-alias-button-primary-hover` | `#c46343` | `#eb9170` | skin |
| `--dsw-alias-label-primary-foreground` | `#ffffff` | `#0f1115` | base, если skin default card и нет других overrides |
| `--dsw-alias-label-primary` | `#161616` | `#fdfdfd` | skin |
| `--dsw-alias-interactive-bg-hover` | `rgba(6, 6, 6, 0.08)` | `rgba(255, 255, 255, 0.08)` | skin, через `--dsh-claude-hover-bg` |
| `--dsw-alias-interactive-bg-active` | `rgba(246, 136, 98, 0.26)` | `rgba(217, 119, 87, 0.3)` | skin |
| `--dsw-alias-border-l3` | `#cfcfcf` | `rgba(255, 255, 255, 0.3)` | skin |
| `--dsw-alias-button-tool-bar-fill` | `#54555780` | `#54555780` | base, не найден в bundle skin |
| `--dsw-alias-button-tool-bar-hover` | `#54555799` | `#54555799` | base, не найден в bundle skin |
| `--dsw-focus-ring-color` | `rgba(20, 20, 19, 0.45)` | `rgba(250, 249, 245, 0.60)` | skin |

`--dsw-alias-brand-text` (`#ffffff` / `#fbfbfb`) — другая роль, не основной foreground Button. Наличие или отсутствие значения проверено по таблице STYLE и буквальному поиску в установленном bundle; другие плагины, local custom properties и каскад могут изменить результат. Карточка custom отличается: четыре селектора `[data-dsh-claude-custom-palette]` для двух брендов и двух схем явно задают `--dsw-alias-label-primary-foreground: var(--dsh-claude-custom-accent-ink)`. Их нельзя переносить на default card. Цвета custom задаются relative-color формулами; не угадывать конечные HEX.

## Варианты и состояния

Все строки относятся к обычному SDK Button вне специальных контекстных селекторов ниже. `:hover` и ghost `:active` в SDK исключают `:disabled`; каскад при одновременных hover/active требует учёта порядка. Для PressedPointer в плане курсор остаётся над control.

| Вариант | Default | Hover | PressedPointer | Текст |
| --- | --- | --- | --- | --- |
| Primary | primary-fill | primary-hover | отдельного active нет, при hover остаётся hover | primary-foreground |
| Ghost | transparent | interactive-hover | interactive-active | label-primary |
| Outline | transparent, border L3 | interactive-hover | отдельного active нет, при hover остаётся hover | label-primary |
| Toolbar | tool-bar-fill | tool-bar-hover | отдельного active нет, при hover остаётся hover | label-primary |

SDK непосредственно задаёт `.primary { color: var(--dsw-alias-label-primary-foreground) }`, а не наследование CSS-свойства `color` от родителя. **Наследуется значение custom property** из host-темы, если на пути нет переопределения. STYLE говорит, что default skin оставляет эту роль host; найденные селекторные исключения ниже не отменяют этот вывод для обычного Button. В частности, явный composer-primary/sidebar.settings повторяет тот же foreground, а не выбирает `brand-text`. Для белого текста на default/hover light получаются **3.12:1 / 4.03:1**, оба ниже 4.5:1 для обычного текста; dark `#0f1115` на соответствующих заливках — 6.05:1 / 7.93:1. Это условный расчёт непрозрачных цветов, не измерение интерфейса. Не скрывать и не перекрашивать проблему; контекстные исключения могут дать иные сочетания.

Disabled: SDK `.button:disabled` задаёт `opacity: 0.4` всему элементу и `cursor: not-allowed`; конечный цвет композиции зависит от подложки. Alpha hover/active и toolbar также зависят от поверхности. Отдельных красок active для остальных вариантов, а также loading/success/error SDK здесь не задаёт. Текстовые children с собственным `color` могут не принять цвет самой кнопки.

## Геометрия, тип и фокус

SDK `.button`: `box-sizing: border-box`, `inline-flex`, центрирование, gap 4px, border none, transparent, padding `0 14px`, 14px/22px; локально семейство и вес не заданы. `.md`: height 36px, radius `var(--dsw-radius-md)`; `.sm`: height 28px, radius `var(--dsw-radius-sm)`, padding `0 10px`, 12px/18px. Для контролируемой base темы радиусы соответственно 12px/8px; Button не содержит fallback для этих `var()`. Outline — `0.5px solid var(--dsw-alias-border-l3)` внутри border-box. Минимальная ширина не установлена. Optional icon — 16×16px; default variant ghost, default size md; native button attributes и ref передаются согласно типам. Не выводить радиус Button из общей 4/8/16 лестницы STYLE.

У Button собственного focus CSS нет. Host `:focus-visible` устанавливает ширину 2px и `outline-color: var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary))`; pointer-modality правило может сделать её прозрачной. Skin для `:where(body[data-dsh-claude-style] :is(button,input,textarea,select,[role=button],[role=tab],[role=treeitem]):focus-visible)` задаёт `outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary))` и `outline-offset: 1px`. Это fallback нулевой специфичности, не гарантия конечного outline: более специфичные host/component/plugin правила, порядок, modality и браузер могут изменить или убрать его. См. также [STYLE:309–318](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L309-L318>). FocusKeyboard-образец условный; поведение клавиатуры не проверено.

## Проверенные контекстные исключения skin

В [bundle](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/lib/client.js#L12-L13>) селекторы зависят от `body[data-dsh-claude-style]`, конкретных атрибутов и DOM; это не общий стиль всех SDK variants:

- `button[data-dsh-claude-part~=composer-primary]` и прямой `button`/`[role=button]` внутри `[data-slot="sidebar.settings"]`: radius `9999px`, primary-fill, primary-foreground с fallback `#faf9f5`, weight 500; hover — primary-hover. Отдельное light-правило повторяет fill/foreground. Эти hover-селекторы не содержат `:not(:disabled)`; результат disabled/hover зависит от каскада.
- При `[data-dsh-claude-composer-active]` внутри `[data-dsh-claude-part~=hero-workspace-row]` кнопки получают font-size 13px, secondary text и radius 7px. Внутри `[data-dsh-claude-home-hero]` тот же ряд дополнительно задаёт height 28px, padding `0 10px`, border `1px solid color-mix(in srgb, var(--dsw-alias-label-primary, #161616) 12%, transparent)`, radius 8px, transparent и hover mix 5%; пересечение и порядок правил важны.
- В `[data-dsh-claude-question-surface]>footer>div:last-child` кнопки без `aria-label` получают min-height 36px, padding `7px 14px`, border 0, radius 10px, 14px/20px, weight 500; первая получает chip/label-primary, последняя inverse-fill/inverse-ink. Если элемент одновременно первый и последний, применимость и порядок обоих правил существенны.
- `.dsh-claude-view-switch>*` получает tertiary text, 12px/18px, radius 5px, transparent и `border:none!important`; hover меняет текст на primary. Это правило может совпасть с кнопкой независимо от её SDK variant. Аналогично маркированные send/stop/commands в активном composer имеют собственные размеры, цвета и состояния; например, inline send/stop — 26×26px, padding 0, radius 6px, с дополнительными условиями и `!important`. Не обобщать на остальные кнопки.
- `.dsh-claude-settings-row button:disabled` задаёт opacity `.45`; отдельный `.dsh-claude-settings-button:disabled` задаёт `.5`, а внешние plugin-specific правила могут конкурировать. Эти значения не заменяют SDK `.4` вне своего контекста.

При любом совпадении необходимо вычислять specificity, `!important`, порядок и применимость предков; отдельные дочерние элементы также могут иметь свои цвета. Бounded-поиск не доказывает отсутствие всех возможных контекстных переопределений.

## Неизвестное и последующая проверка

Это не live cascade, не аудит доступности и не обещание поддержки других тем, предпочтений или пользовательских карточек. Не проверены реальная DOM-принадлежность будущего учебного Button, установленный порядок stylesheet, системные настройки, фактические шрифты, рендер alpha/focus и контраст всех состояний. Перед Claude-клетками ведущему проверить конкретный DOM и каскад, обозначить light contrast failures и результаты проверки, не исправляя источник незаметной подменой цвета. Базовую матрицу это не блокирует.
