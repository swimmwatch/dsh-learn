# DSH Learn: первичная матрица компонентов для пилота

## Область и источники

Это предложение для первого контрольного экрана, не реализация и не утверждённая полная библиотека. Основной источник — публичный `@deepseek-ai/dsh-client-ui-primitives` **0.2.1-rc.2**: [manifest](https://registry.npmjs.org/@deepseek-ai%2Fdsh-client-ui-primitives/0.2.1-rc.2), [индекс типов](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/index.d.ts), [содержимое пакета](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/?meta). Исходный отдельный `src/Button.tsx` в опубликованном пакете отвечает 404, хотя manifest содержит export pattern `./src/*`; не следует считать его прочитанным. Доступная скомпилированная реализация Button находится в [lib/index.js](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/index.js), импортирующем `./Button.module.css`; ниже использован именно [этот CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/Button.module.css) и [публичный тип](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/Button.d.ts). Тексты не исполнялись и пакет не устанавливался.

Значения базовой темы — из установленного [@deepseek-ai/dsh-client-ui-theme 0.2.1-rc.2](</home/dmitry-vasiliev/.npm/_npx/78be13bdbdc65bc8/node_modules/@deepseek-ai/dsh-client-ui-theme/package.json>) и его [bundle:1413–1416](</home/dmitry-vasiliev/.npm/_npx/78be13bdbdc65bc8/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js#L1413-L1416>). Опубликованный [bundle той же версии](https://unpkg.com/@deepseek-ai/dsh-client-ui-theme@0.2.1-rc.2/lib/client.js) побайтово совпал с установленным по SHA-256 `f9915fb53d5f156e75291e63be66c80e607a82bfd03c7d583e0a12ebef5a6cb8`. `body` задаёт light, `body[data-ds-dark-theme]` — dark. Это статическая базовая тема, не доказательство текущих overrides. [Решения](../design-decisions.md) требуют наследования темы, а не замены цветами снимка; [предыдущий срез](sdk-public-primitives.md) описывает рамки SDK.

## Button: полные подтверждённые оси SDK

| Ось | Значения и default |
| --- | --- |
| `variant` | `primary`, `ghost`, `outline`, `toolbar`; default `ghost` |
| `size` | `md`, `sm`; default `md` |
| Содержимое | `children`, необязательный ведущий `icon` в оболочке 16×16 px; иконка не создаёт отдельный размер |
| Интерактивность | native `<button>`, ref и native button attributes; default `type="button"`, переданный native `type` может переопределить его |

### Геометрия и текст

CSS `.button`: `box-sizing: border-box`, `inline-flex`, центрирование по обеим осям, `gap: 4px`, `border: none`, `cursor: pointer`, прозрачный фон, `color: var(--dsw-alias-label-primary)`; семейство шрифта и вес компонентом не заданы. Значения ниже — CSS px, не предполагаемая глобальная сетка.

| Класс | Height | Radius | Padding | Font size / line-height |
| --- | --- | --- | --- | --- |
| `.md` + `.button` | 36px | `var(--dsw-radius-md)` = 12px | `0 14px` | 14px / 22px |
| `.sm` + `.button` | 28px | `var(--dsw-radius-sm)` = 8px | `0 10px` | 12px / 18px |

У этих `var()` в самом CSS Button fallback не указан. `outline` задаёт `border: 0.5px solid var(--dsw-alias-border-l3)` внутри border-box, а не увеличивает объявленную высоту. Другим вариантам базовый border не задан. Размер минимальной ширины, font-weight и font-family не установлены локально Button; не придумывать их.

### Селекторы и состояния

| Вариант | Default | Hover при `:not(:disabled)` | Pressed / `:active` |
| --- | --- | --- | --- |
| `.primary` | фон `var(--dsw-alias-button-primary-fill)`; текст `var(--dsw-alias-label-primary-foreground)` | `.primary:hover:not(:disabled)` → `var(--dsw-alias-button-primary-hover)` | отдельного правила в Button CSS нет |
| `.ghost` | transparent, текст `var(--dsw-alias-label-primary)` | `.ghost:hover:not(:disabled)` → `var(--dsw-alias-interactive-bg-hover)` | `.ghost:active:not(:disabled)` → `var(--dsw-alias-interactive-bg-active)` |
| `.outline` | transparent, текст `var(--dsw-alias-label-primary)`, обводка L3 0.5px | `.outline:hover:not(:disabled)` → `var(--dsw-alias-interactive-bg-hover)` | отдельного правила в Button CSS нет |
| `.toolbar` | `var(--dsw-alias-button-tool-bar-fill)`, текст `var(--dsw-alias-label-primary)` | `.toolbar:hover:not(:disabled)` → `var(--dsw-alias-button-tool-bar-hover)` | отдельного правила в Button CSS нет |

Все `var()` в таблице не содержат fallback в Button CSS. `:disabled` для всех: `opacity: 0.4` на всём элементе, `cursor: not-allowed`; hover/active выше исключают disabled. Нативное disabled — не отдельная палитра, конечный цвет зависит от подложки.

У Button нет собственного focus-селектора. В базовой теме глобальный `:focus-visible` задаёт `outline-width: var(--dsw-focus-ring-width)` с `--dsw-focus-ring-width: 2px` и `outline-color: var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary))`. Это fallback цепочки, не button fill. Для `html[data-input-modality=pointer] body :focus-visible:not(:read-write)` тема ставит `--dsw-focus-ring-color: transparent; outline-color: #0000`. Стиль outline и offset данным правилом не заданы: нельзя обещать конкретную форму/зазор или видимость без проверки каскада и браузера. Отдельных props/оформления Button для loading, success, error, selected или pressed кроме указанного ghost нет; native атрибуты могут передаваться owner, но не являются доказательством отдельного оформления SDK.

## Цветовые роли для токенизации пилота

Здесь `#RRGGBBAA` сохраняет alpha; transparent — буквальное значение CSS. Ниже не предлагается подменять роли одинаковым accent или финальными значениями в коде. Существующий набор токенов не менялся. Таблица — **кандидаты для добавления недостающих семантических ролей после сверки фактических имён существующего набора**, а не утверждение, что каждая отсутствует. Различные имена сохранять даже при совпадении значений.

| CSS semantic variable / назначение | Light | Dark |
| --- | --- | --- |
| `--dsw-alias-button-primary-fill` → `--dsw-alias-brand-primary` | `#0f1115` | `#f9fafb` |
| `--dsw-alias-button-primary-hover` | `#43454a` | `#ebeef2` |
| `--dsw-alias-button-tool-bar-fill` | `#54555780` | `#54555780` |
| `--dsw-alias-button-tool-bar-hover` | `#54555799` | `#54555799` |
| `--dsw-alias-label-primary-foreground` | `#fff` | `#0f1115` |
| `--dsw-alias-label-primary` | `#0f1115` | `#f9fafb` |
| `--dsw-alias-interactive-bg-hover` | `#2631480f` | `#ffffff14` |
| `--dsw-alias-interactive-bg-active` | `#2631481a` | `#ffffff24` |
| `--dsw-alias-border-l3` | `#0000001f` | `#ffffff29` |
| `--dsw-alias-state-business-primary` (focus fallback, reference text) | `#4176e6` | `#7aaaff` |
| `--dsw-alias-label-secondary` | `#61666b` | `#cfd3d6` |
| `--dsw-alias-label-tertiary` | `#81858c` | `#adb2b8` |
| `--dsw-alias-menu-icon` | `#353638` | `#ebeef2` |
| `--dsw-alias-interactive-bg-hover-danger` | `#ec13130d` | `#f25a5a26` |
| `--dsw-alias-state-success-primary` | `#22c55e` | `#22c55e` |
| `--dsw-alias-state-warn-primary` | `#f59e0b` | `#f59e0b` |
| `--dsw-alias-state-error-primary` | `#ec1313` | `#f25a5a` |
| `--dsw-alias-state-idle-primary` | `#d4d4d4` | `#545557` |
| `--dsw-alias-border-l2` | `#0000001a` | `#ffffff1f` |

Для `--dsw-focus-ring-color` фиксированного значения по умолчанию не заявлено: используйте цепочку fallback выше. Радиусы `--dsw-radius-md` и `--dsw-radius-sm` и существующие текстовые/поверхностные роли уже описаны в [инвентаре](sdk-inventory.md). Цветовая сводка не устанавливает применённые пользовательские темы или контраст всех сочетаний.

## Другие контракты первого экрана: ограниченный срез

- **Menu / MenuItemButton.** [Типы](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/Menu.d.ts), [CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/Menu.module.css). Menu управляется owner (`open`, `onClose`, anchor); данные допускают item / separator / label, disabled, danger, submenu, shortcut. Компонентная строка — `role=menuitem`, `onSelect`, icon, shortcut, disabled, danger, separatorBefore; закрытие решает owner. Arrow навигация и возврат фокуса, выбранное `selection: check` по умолчанию или `fill`. Стандартная строка: min-height 34px, padding 6px 8px, gap 6px, radius md, 13px/20px; dense min-height 30px и padding-block 4px; compact min-height 24px, padding 2px 6px, gap 5px, radius sm, 11px/17px. `:hover` и `:focus-visible` используют hover fill, у focus `outline: none`; disabled opacity 0.4; danger имеет свой текст/error и danger hover/focus. Выделенный check не меняет фон, fill удерживает hover. Карточка list padding 4px, min-width 144px, max-width 360px; material определяется также MenuSurface, не приравнивать к простому белому прямоугольнику. Тип разрешает side `bottom | top | right`, при этом текст JSDoc описывает bottom/top: точную геометрию right не проверяли.
- **StateDot.** [Типы](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/StateDot.d.ts), [CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/StateDot.module.css). `done | warning | ongoing | error | idle`, appearance `dot | step`; default dot, size default 14px для ongoing, 10px для solid. Solid имеет core с inset 20% (6px при слоте 10px); ongoing — анимированный ring, с reduced-motion без анимации. Step содержит 1.5px border, done/error заполнены, warning имеет цветную границу; не считать active вариантом. `aria-hidden`, смысловой текст обязан дать owner. Значение учебного статуса — отдельное решение продукта.
- **DisclosureRow.** [Типы](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/DisclosureRow.d.ts), [CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/DisclosureRow.module.css). Owner задаёт icon, title, open, expandable, onToggle; есть running, expandOnRowClick, previewChevron, collapsedContent, headerAccessory и children. Строка `height: calc(24px + var(--dsh-content-font-delta, 0px))`, leading 16px + delta, gap 6px, текст `var(--dsh-content-font-size-secondary, 13px)` с line-height 24px + delta. Текст tertiary, hover secondary; accessory отделён от disclosure target и shimmer. Это не доказательство универсального дерева курса.
- **ReferenceChip.** [Типы](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/user-text.d.ts), [CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/user-text.module.css). Owner поставляет `appearance`, `label`, `title`, опциональный `onActivate`; без action это отображение, с action — доступная с клавиатуры кнопка. Выделение текста и повторные клики не активируют. Inline, margin 0 2px, business-primary, weight 500; иконка 1em, margin-right 4px, vertical-align -0.125em. `skill`/`command` используют `var(--dsw-font-markdown-code-font-family)` без указанного здесь fallback. Это представление ссылки, а не готовое добавление цитаты в draft.

## Предлагаемый минимум первого pilot

1. Button: показать все 4 SDK-варианта × 2 размера в базовом состоянии; для каждого — hover, disabled и focus как условное глобальное правило; дополнительно ghost active. Это набор для ревью, а не требование рисовать несуществующие отдельные стили pressed для остальных. Иконка — отдельная демонстрация content, не третья size.
2. Для контрольного экрана — по необходимости: Menu standard с обычной строкой, focused/hover и disabled, плюс selected только если сценарий его использует; StateDot только с подтверждёнными состояниями, соответствие курсу отдельно; DisclosureRow closed/open; ReferenceChip display/action только где действительно нужен. Dense/compact и danger — подтверждённые SDK опции, но не обязательные для первого экрана без соответствующей задачи.
3. Показать base light/dark и сначала сверить кандидаты ролей с существующим набором; добавить недостающие роли только после отдельного согласования. Не создавать их в рамках этого исследования.

## Непроверенное

Не проверялись live cascade, текущие overrides, Claude light/dark, реальный рендер, контраст и доступность каждого состояния, существующие точные имена Penpot semantic tokens, геометрия меню right и полный визуальный контракт остальных компонентов. Отдельная ссылка на исходный TSX недоступна в опубликованной версии; bundle и declarations — имеющиеся первичные доказательства. Не использовались Client Theme, Penpot, UI или сервер; файлы существующих токенов не менялись.
