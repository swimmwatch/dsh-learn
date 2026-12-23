# Claude 0.19.9: подготовка токенов статического preview

## Срез и происхождение

Это предложение, не изменение Penpot, темы или host и не снимок активной пользовательской конфигурации. Установленный [manifest](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/package.json#L2-L4>) подтверждает `dsh-claude-style` **0.19.9**; точный packageDir ранее получен через Host Config entry `include:ui-skin-claude-style`. [README](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/README.en.md#L19-L36>) и поставляемый [STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L17-L36>) — первичные документы именно этой версии. Исходный `tokens.json`, упомянутый STYLE, в поставку не включён; используем сгенерированную таблицу STYLE и локальный bundle, не текущий master.

[Defaults исходника](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/lib/host/settings.js#L123-L136>): `brand=claude`, `brandInk=original`, `paletteColors=brand`, `brandAccent` и четыре пользовательских цвета пусты, пользовательские цвета при отсутствии берутся из карточки; `palette=claude`, opacity `100`, `typeface=claude` ([settings](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/lib/host/settings.js#L175-L178>)). Первая карточка `claude` — default; также объявлена `deepseek`, возможна пользовательская карточка; отдельный режим цветов следует host ([STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L75-L79), [наследование](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L195-L218>)). README описывает светлый/тёмный режим вслед за системой. Фактически выбранные человеком значения неизвестны.

**Фиксация для representative static preview:** default Claude colour card, отдельно light и dark, при этом **host typeface вместо исходного default `claude`** — только воображаемый параметр среза, ничего в настройках не менять. Для самих статических образцов согласованы Inter и JetBrains Mono; это не утверждение, что host реально их использует. Runtime наследует типографические роли и настройки host/темы, а не фиксирует эти семейства ([решение DES-002](../design-decisions.md#L13-L21)). Проприетарные Anthropic fonts и artwork не переносить.

## Общие роли двух наборов

Для `modes/claude-light` и `modes/claude-dark` использовать те же имена, что у базовых режимов: ниже имена из [карты основы](../foundation-proposal.md#L38-L52), не новые CSS API. Наборы и значения пока не созданы. Таблица — точные готовые значения из [STYLE:125–169](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L125-L169>), с сохранением alpha.

| Роль Penpot | CSS источник → назначение | Claude light | Claude dark |
| --- | --- | --- | --- |
| `dsh.color.bg.base` | `--dsw-alias-bg-base` → фон | `#ffffff` | `#191919` |
| `dsh.color.bg.layer.1` | `--dsw-alias-bg-layer-1` → слой 1 | `#ffffff` | `#212121` |
| `dsh.color.bg.layer.2` | `--dsw-alias-bg-layer-2` → слой 2 | `#ffffff` | `#282828` |
| `dsh.color.text.primary` | `--dsw-alias-label-primary` → основной текст | `#161616` | `#fdfdfd` |
| `dsh.color.text.secondary` | `--dsw-alias-label-secondary` → вторичный текст | `#70686a` | `#beb6b8` |
| `dsh.color.text.tertiary` | `--dsw-alias-label-tertiary` → третичный текст | `#91888a` | `#9c9395` |
| `dsh.color.border.layer.2` | `--dsw-alias-border-l2` → граница | `#dedede` | `rgba(255, 255, 255, 0.18)` |
| `dsh.color.interaction.hover` | `--dsw-alias-interactive-bg-hover` → `--dsh-claude-hover-bg`, hover wash | `rgba(6, 6, 6, 0.08)` | `rgba(255, 255, 255, 0.08)` |
| `dsh.color.action.primary` | `--dsw-alias-state-business-primary` → business accent | `#d97757` | `#d97757` |

Для имеющейся десятой роли цвета выделения необходимо сверить её фактическое имя перед созданием набора: базовый `--dsw-alias-bg-document-selection` — `color-mix(in srgb, #3b82f6 40%, transparent)` ([инвентарь](sdk-inventory.md#L25-L36)); документированный Claude alias override этой переменной не установлен. Поэтому не подменять её сплошным синим `::selection` ниже: последнее имеет другой scope и правила каскада. CSS computation здесь не выполнялось; результат `color-mix`, alpha и наложения зависят от представления и поверхности.

## Дополнительные роли и неизведанные места

Эти отдельные роли нужны для последующих образцов, но их имена и добавление в оба базовых и оба Claude-набора ещё требуют согласования. Не сливать роли из-за совпадения значений. Источник значений — [STYLE:125–169](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L125-L169>), если не указано иное.

| Источник → назначение | Light | Dark |
| --- | --- | --- |
| `--dsw-alias-button-primary-fill` → заливка primary | `#d97757` | `#d97757` |
| `--dsw-alias-button-primary-hover` → hover primary | `#c46343` | `#eb9170` |
| `--dsw-alias-brand-text` → on-accent brand role | `#ffffff` | `#fbfbfb` |
| Primary button text | Для контролируемого base + skin среза ожидается `#FFFFFF` по документированному наследованию host; не `brand-text`. См. уточнение ведущего ниже; live не проверен | Аналогично ожидается `#0F1115`; live не проверен |
| `--dsw-focus-ring-color` → keyboard focus | `rgba(20, 20, 19, 0.45)` | `rgba(250, 249, 245, 0.60)` |
| `--dsh-claude-inline-code-bg` → inline code wash | `rgba(6, 6, 6, 0.05)` | `rgba(255, 255, 255, 0.05)` |
| `--dsh-claude-inline-code-fg` → inline code ink | `#161616` | `#fdfdfd` |
| `--dsw-alias-markdown-code-block` → фон блока кода | `#ffffff` | `#212121` |
| `--dsw-alias-markdown-code-block-banner` → баннер кода | `#ffffff` | `#282828` |
| `--dsh-claude-link` → ссылка в Markdown | `#184f95` | `#8ab4f8` |
| `--dsh-claude-link-underline` → подчёркивание Markdown | `rgba(24, 79, 149, 0.6)` | `rgba(138, 180, 248, 0.6)` |
| `--dsw-alias-link` → обычная UI-ссылка | `#bf6446` | `#eaa088` |

Не путать keyboard focus с business accent или отдельным синим `--dsh-claude-field-ring: #2a78d6` для переименования. Host `:focus-visible` и fallback skin определяют поведение; цвет сам по себе не задаёт состояние ([STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L309-L318>)).

Для выделения текста [bundle 0.19.9](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/lib/client.js#L12>) задаёт ограниченный `::selection` для перечисленных текстовых элементов внутри `[data-chat-flow]` и `[data-lexical-editor]`: активное окно `#3366d0` / текст `#fff`, размытое окно `#c7c7c6` / `#000`, в обоих режимах. Для `code:not(pre code)` внутри chat-flow фон отдельно: light активный `#366bdb`, неактивный `#d1d1d0`; dark активный `#285ece`, неактивный `#c4c4c3`. Это селекторные правила, не универсальные токены Penpot; фактический каскад конкретного учебного документа не проверен. [STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L456-L476>) описывает контекст и смену при потере фокуса.

Брендовые значения в таблице уже сведены при сборке к литералам, а пользовательская карточка применяет relative colors в CSS ([STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L25-L36>)). Ступени, например `accent-hover`: light `Δl -0.063 · C ×1.01`, dark `Δl +0.071 · C ×0.91 · h +2`, перечислены в [таблице](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L81-L123>); пустой столбец seed не позволяет восстановить полную привязку и алгоритм для произвольных пользовательских цветов. Не вычислять и не придумывать HEX для них.

Геометрия — отдельный пробел, не вывод из палитры: STYLE описывает 4/8/16 px, popover 12 px и строки 6 px, 1 px outline, 0.5 px separator и 4 px rhythm, с исключениями host controls ([STYLE](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L281-L299>)). Это не универсальная SDK-шкала. Точные геометрия и состояния каждого control, применение alpha в Penpot, остальные markdown-состояния и фактический каскад остаются неподтверждёнными; native-компоненты здесь не исследовались. Охват всех тем и настроек не обещается.

## Минимальный следующий шаг

Ведущему сопоставить десятую существующую цветовую роль с источником selection и отдельно подтвердить недостающие button/focus/Markdown роли перед изменением Penpot. Затем после согласования создать только два набора, проверяя реальные привязки и alpha при активации каждого; визуальная и accessibility-проверки preview ещё не выполнены. Никаких изменений актуального config.

## Уточнение ведущего после исследования

Фактическое имя десятой роли подтверждено в Penpot: `dsh.color.document.selection`; она относится к `--dsw-alias-bg-document-selection` и primitive `dsh.raw.color.c3b82f666`. Это не chat/composer `::selection`. Для representative среза предлагается сохранить наследование этой host-alias роли, явно не объявляя его проверкой всех selector-scopes skin.

[Button CSS и базовая тема](component-matrix.md#L31-L56) подтверждают, что primary label читает `--dsw-alias-label-primary-foreground`: white в base light и `#0F1115` в base dark. [STYLE 0.19.9:59–65](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-claude-style/docs/STYLE.md#L59-L65>) явно говорит, что этот foreground skin оставляет host. Отсюда для контролируемого сочетания base 0.2.1-rc.2 + skin 0.19.9 без иных overrides ожидаются `#FFFFFF` / `#0F1115`, а не `brand-text`. Это вывод по двум документированным контрактам, не измерение live-каскада.

Условный расчёт для этих ролей обнаружил риск: Claude light primary default `#FFFFFF` на `#D97757` — **3.12:1**, hover на `#C46343` — **4.03:1**, оба ниже 4.5:1 для обычного текста. Claude dark с ожидаемым `#0F1115` даёт 6.05:1 / 7.93:1. Значения не следует скрыто менять ради успешного аудита. Перед принятием соответствующих Claude-компонентов ведущий проверяет наследование/состояния и отмечает проблему исходного оформления; применимость Primary в учебном экране оценивается отдельно. Матрица базовой темы от этого не блокируется.
