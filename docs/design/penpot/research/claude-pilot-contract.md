# Claude 0.19.9: контракт новых ролей пилота

## Срез и степень достоверности

Только данные для будущего статического preview: default Claude colour card, light и dark, `@deepseek-ai/dsh-client-ui-theme` **0.2.1-rc.2**, primitives **0.2.1-rc.2**, skin **0.19.9**, без дополнительных overrides. Версии установленных [skin](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/package.json#L1-L5>) и [base theme](</home/dmitry-vasiliev/.npm/_npx/78be13bdbdc65bc8/node_modules/@deepseek-ai/dsh-client-ui-theme/package.json#L1-L5>) проверены; [STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L59-L78>) описывает default card. Это не чтение пользовательских настроек и не live cascade. Для preview принят host-font вариант **Inter / JetBrains Mono**, а не исходный default `typeface=claude`; это не утверждение о шрифтах реального host. Проприетарные шрифты и artwork не копируются.

Входы: [Button](claude-button-contract.md), [общие Claude-роли](claude-preview-tokens.md), [спецификации пилота](pilot-component-specs.md), рецепты [Menu](../../../../.scratch/dsh-learn/menu-recipe.json), [StateDot](../../../../.scratch/dsh-learn/state-dot-recipe.json), [DisclosureRow](../../../../.scratch/dsh-learn/disclosure-row-recipe.json). Значения ниже не создают компоненты или токены и не доказывают наличие всех имён в полном каталоге. Формулы, alpha и отдельные семантические роли сохранять; итоговое смешение зависит от подложки.

## StateDot: четыре новые цветовые роли

[StateDot CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/StateDot.module.css) задаёт `color` по `data-state`, а core рисует `currentColor`. Базовые значения и цепочки к статическим цветам — [публичный исходник точного релиза](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/packages/client/ui-theme/src/styles/design-platform.css); соответствующие переменные находятся в установленном [bundle base](</home/dmitry-vasiliev/.npm/_npx/78be13bdbdc65bc8/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js#L1413>). В пределах проверенного STYLE и буквальных вхождений bundle skin отсутствие собственных глобальных объявлений этих четырёх aliases — ограниченное свидетельство наследования base, не доказательство отсутствия любого CSS-правила в иных контекстах.

| Роль рецепта → alias | Light | Dark | Base-цепочка light / dark |
| --- | --- | --- | --- |
| `stateDot.color.success` → `--dsw-alias-state-success-primary` (`done`) | `#22c55e` | `#22c55e` | `--dsw-static-green-500` / то же |
| `stateDot.color.warning` → `--dsw-alias-state-warn-primary` | `#f59e0b` | `#f59e0b` | `--dsw-static-amber-500` / то же |
| `stateDot.color.error` → `--dsw-alias-state-error-primary` | `#ec1313` | `#f25a5a` | `--dsw-static-red-600` / `--dsw-static-red-400` |
| `stateDot.color.idle` → `--dsw-alias-state-idle-primary` | `#d4d4d4` | `#545557` | `--dsw-static-neutral-300` / `--dsw-static-neutral-600` |

`ongoing` использует существующую tertiary-роль, а не цвет idle; это техническая операция. SDK скрывает StateDot от accessibility tree: подпись и предметное значение обеспечивает owner. Не заменять цвета глобальными `--dsh-claude-status-*`: они относятся к другим контекстам ([STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L146-L149>)).

## DisclosureRow: наследование текста

[Disclosure CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/DisclosureRow.module.css) задаёт `.row` `color: var(--dsw-alias-label-tertiary)`, при `.row:hover` — secondary. `.title` и `.leading` явно имеют `color: inherit`; SVG или owner children с собственной краской могут отличаться. StateDot сам задаёт `color`, его нельзя перекрашивать просто по наследованию. При контролируемой Claude card [STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L160-L163>) даёт:

| Состояние и существующая роль | Light | Dark |
| --- | --- | --- |
| Default / `dsh.color.text.tertiary` | `#91888a` | `#9c9395` |
| Hover / `dsh.color.text.secondary` | `#70686a` | `#beb6b8` |

Это значения skin aliases, не новые глобальные цвета Disclosure. Контекстные селекторы и children могут изменить результат; реальная специфичность для будущего размещения не проверена.

## Menu: материал и разные области действия stroke

[MenuSurface CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/MenuSurface.module.css) помещает fill и backdrop-filter на отдельный inset material-слой. Буквальный поиск объявлений в [bundle skin](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/lib/client.js#L12>) находит и `--dsw-menu-surface-fill:`, и `--dsw-menu-backdrop-filter:`; вывод поиска усечён, поэтому полный scope этих объявлений независимо не установлен. [STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L546-L561>) отдельно описывает стилизацию помеченных hero menus; другие перечисленные меню сохраняют host design. Для обычного Menu **вне таких контекстов и при отсутствии иных локальных overrides** значения fill и filter предполагаются унаследованными из base, а не из `--dsw-alias-bg-layer-1`:

| Роль | Light | Dark | Источник и scope |
| --- | --- | --- | --- |
| `menu.surface.fill` / `--dsw-menu-surface-fill` | `rgba(248, 249, 250, 0.58)` | `rgba(67, 69, 74, 0.45)` | Base `body` / `body[data-ds-dark-theme]`; [исходник релиза](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/packages/client/ui-theme/src/styles/design-platform.css). Сохранить alpha; прежняя оговорка о независимой проверке light bundle остаётся, если она не выполнена. |
| `menu.surface.backdrop.filter` / `--dsw-menu-backdrop-filter` | `blur(40px) saturate(150%)` | то же | Base `body`, [bundle](</home/dmitry-vasiliev/.npm/_npx/78be13bdbdc65bc8/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js#L1425>); фильтруется фон material, не всё поддерево. |
| `menu.surface.border.l1` / `--dsw-alias-border-l1` | `#e9e9e9` | `rgba(255, 255, 255, 0.09)` | Claude global alias, [STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L132-L134>); **не** base-значения из рецепта. |
| `--dsw-alias-border-l3` | `#cfcfcf` | `rgba(255, 255, 255, 0.3)` | Claude global alias, тот же STYLE; отдельная роль, не замена L1. |

[Menu CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/Menu.module.css) на `.list, .submenu` задаёт `--dsw-elevation-stroke-color: var(--dsw-alias-border-l1)` и `box-shadow: var(--dsw-elevation-prominent)`. Base задаёт по умолчанию stroke color L4 на `body`, но отдельно `body[data-ds-dark-theme] [data-menu-material] { --dsw-elevation-stroke-color: var(--dsw-alias-border-l3) }`; одновременно `body, body *` заново определяет формулы elevation ([bundle](</home/dmitry-vasiliev/.npm/_npx/78be13bdbdc65bc8/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js#L1425>)). Формула для обеих схем:

```css
--dsw-elevation-stroke: 0 0 0 .5px var(--dsw-elevation-stroke-color);
--dsw-elevation-prominent: var(--dsw-elevation-stroke), 0 3px 8px 0 #0000000a, 0 0 20px 0 #0000000d;
```

В [исходнике Menu релизного коммита](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/packages/client/ui-primitives/src/Menu.tsx) list/submenu передают свои классы в [MenuSurface](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/packages/client/ui-primitives/src/MenuSurface.tsx), который ставит `data-menu-material="translucent"` на **тот же элемент**. При указанных правилах и без конкурирующих overrides dark-селектор более специфичен, чем `.list`/`.submenu`: ожидаемый stroke обычного dark Menu — **L3 `rgba(255,255,255,0.3)`**, а light — L1 `#e9e9e9`. Это вывод по исходному расположению и специфичности, не проверенный live результат. У другого элемента или при наследовании от предка локальный L1 может победить; нельзя заменять глобальную роль L1 значением L3. Независимая проверка расположения атрибута в опубликованном bundle primitives здесь не выполнена.

На Darwin backing ограничен CSS anchors и использует `--dsw-alias-bg-base`; Darwin override `--dsw-specific-menu` не доказывает замену `--dsw-menu-surface-fill`. Представление рецепта — лишь приближение: background blur 40 без saturation 150%, три тени со снимком цвета вместо привязки; учитывать различие dark L3 и alpha.

## Остальные source-derived роли для полных статических режимов

Из рецептов получается 27 задействованных новых ролей: 14 Menu, семь StateDot и шесть DisclosureRow; три дополнительно описанные, но не используемые builder-ом роли StateDot (`stroke.ongoing`, `opacity.ongoing.track`, `stroke.step`) не включены в этот счёт. Названия Disclosure ниже соответствуют ключам `resolverRoles`; окончательные имена и сверка полного каталога не установлены. Значения одинаковы в light/dark, если не указано иное выше.

| Группа | Роли и значения |
| --- | --- |
| StateDot geometry | `stateDot.size.dot.slot` 10px; `stateDot.size.dot.core` 6px = `0.6 × slot` (inset 20% с каждой стороны); `stateDot.size.ongoing.slot` 14px. Это значения default размера, не ограничение `size` prop. |
| DisclosureRow geometry | `rowHeight` `calc(24px + var(--dsh-content-font-delta, 0px))`; `leadingSize` `calc(16px + var(--dsh-content-font-delta, 0px))`; `glyphSize` `calc(14px + var(--dsh-content-font-delta, 0px))` для non-StateDot SVG; `leadingGap` 6px; `fontSize` `var(--dsh-content-font-size-secondary, 13px)`; `lineHeight` та же формула, что rowHeight. При delta 0: 24/16/14/6/13/24px. Base формирует secondary через `min(calc(var(--dsh-content-font-size,14px) - 1px), max(13px, calc(var(--dsh-content-font-size,14px) - 2px)))`; fallback не заменяет действующую переменную. |
| Menu dimensions | `menu.item.font.size` 13px; `menu.item.line.height` 20px; `menu.item.padding.inline` 8px; `menu.item.padding.block` 6px; `menu.item.gap` 6px; `menu.item.min.height` 34px; `menu.item.opacity.disabled` 0.4; `menu.list.padding` 4px; `menu.list.min.width` 144px; `menu.list.max.width` 360px. Плюс четыре роли материала, фильтра, elevation и L1 выше. |

Источники формул — CSS компонентов, [base bundle](</home/dmitry-vasiliev/.npm/_npx/78be13bdbdc65bc8/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js#L1425>) и точные рецепты. Line-height в рецептах — метаданные/ratio mirror, не нативная привязка; alpha, фильтр и тень не гарантированно воспроизводимы. В существующих ролях Menu текст primary `#161616` / `#fdfdfd`, hover `rgba(6,6,6,0.08)` / `rgba(255,255,255,0.08)`; текущий документ дополняет, а не заменяет [общую карту](claude-preview-tokens.md).

## Границы решения

Для статических 27 ролей источники дают значения или явные формулы в этом срезе; это не подтверждение полного каталога, фактического каскада, визуального соответствия, поддержки anchors, поведения клавиатуры или доступности. Поиск отсутствия ограничен установленными публичными STYLE/bundle и названными селекторами; иные локальные правила, плагины, карточки и настройки не исключены. Не считать все MenuSurface экземплярами стандартного Menu. Значения теней зависят от элемента вычисления и порядка/специфичности применимых CSS.

Условный light Button primary остаётся **3.12:1 default / 4.03:1 hover** при белом foreground; не подменять цвет ради успешного аудита. Происхождение, условия и ограничения — [Button contract](claude-button-contract.md#варианты-и-состояния). Следующий этап, если будет разрешён, — сверка полного каталога и конкретного размещения/каскада владельцем будущего preview; здесь ничего не создавалось и настройки не менялись.
