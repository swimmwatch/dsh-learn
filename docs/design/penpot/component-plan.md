# DSH Learn: план первой библиотеки компонентов

**Статус:** созданы первые 55 обычных компонентов: [Button 40](button-matrix-checkpoint.json) и [15 блоков пилота](pilot-components-checkpoint.json); это **не полная библиотека**. По последнему прямому требованию пользователя сборка экранов остановлена до полноты функциональных блоков. Новый Workflow распределяет 13 блоков между отдельными построителями: девять базовых параллельно, затем четыре зависящие от них композиции. Контраст витрины исправлен; SDK-образцы не перекрашены скрытно. Claude и полная приёмка библиотеки остаются незавершёнными.

## Контракт

- **Контекст:** документ DSH Learn; до Button было 59 токенов, после согласованного расширения — 108. Режимы base light/dark. Согласованные Inter/JetBrains Mono — только preview. Реализация использует native SDK и наследует DSH/theme.
- **Цель первого шага:** воспроизвести Button из `@deepseek-ai/dsh-client-ui-primitives` 0.2.1-rc.2, не придумать новый control.
- **Источники:** [реальная матрица и CSS](research/component-matrix.md), [публичный SDK](research/sdk-public-primitives.md), [Claude snapshot](research/claude-preview-tokens.md), [решения](design-decisions.md). Функциональную полноту сверять с [наблюдавшимися поверхностями Stepik](../../design-research/stepik/stepik.org.md), [каталогом заданий](../../../.scratch/dsh-learn/stepik-task-types-reference.md), [учебным циклом](../../../.scratch/dsh-learn/stepik-learning-flow-reference.md) и утверждённым PRD. CSS-значения и палитра Stepik — не источник оформления DSH.
- **Ограничения:** native геометрия, разные semantic roles даже при равных значениях, полное покрытие согласованных состояний; без несуществующего loading prop. Иконки не становятся дополнительным размером.
- **Приёмка:** построены все согласованные клетки, проверены именование, токены, шрифты, границы, контраст и изображения. Неудачные проверки отмечаются, а не скрываются под заявлением общего соответствия.

## Первая матрица: Button

| Ось | Значения |
| --- | --- |
| Variant | Primary, Ghost, Outline, Toolbar — ровно четыре SDK-варианта |
| Size | Md, Sm — ровно два SDK-размера |
| State | Default, Hover, PressedPointer, FocusKeyboard, Disabled |
| Content | Текст без иконки; геометрия optional leading icon 16×16 известна, но отдельную ось пока не создаём |

**Итого: 40 клеток.** У Ghost PressedPointer имеет подтверждённый active fill. У Primary/Outline/Toolbar отдельного `:active` оформления нет: в образце нажатия указатель остаётся над кнопкой, поэтому используются те же подтверждённые hover-значения, без новой палитры. Это состояние визуального образца, не новый Button prop.

FocusKeyboard показывает известные ширину 2 px и semantic color глобального keyboard focus. Точная форма outline, style и offset зависят от каскада/браузера и не объявляются установленным SDK-контрактом. Статический образец должен иметь соответствующую пометку. Программное поведение фокуса не проверяется картинкой.

| Размер | Высота | Радиус | Inline padding | Текст / line-height |
| --- | --- | --- | --- | --- |
| Md | 36 px | 12 px | 14 px | 14 / 22 px |
| Sm | 28 px | 8 px | 10 px | 12 / 18 px |

Общий gap 4 px, vertical padding 0; Outline border 0.5 px внутри border-box; Disabled opacity 0.4 на всём control. Семейство и вес Button локально не задаёт: preview наследует согласованный UI-контекст. Minimum width в исходном Button не задан — не добавлять его. Значения 14/10/0.5 не округляются ради типовой 4 px сетки Penpot kit.

## Дополнительные роли для Button

Следующие значения предлагаются только для Penpot; они не становятся константами приложения. Совпадающие исходные значения переиспользуют существующие примитивы.

| Семантическая роль Penpot | Источник | Base light | Base dark |
| --- | --- | --- | --- |
| `dsh.color.button.primary.fill` | `--dsw-alias-button-primary-fill` | `#0F1115` | `#F9FAFB` |
| `dsh.color.button.primary.hover` | `--dsw-alias-button-primary-hover` | `#43454A` | `#EBEEF2` |
| `dsh.color.button.primary.text` | `--dsw-alias-label-primary-foreground` | `#FFFFFF` | `#0F1115` |
| `dsh.color.button.toolbar.fill` | `--dsw-alias-button-tool-bar-fill` | `#54555780` | `#54555780` |
| `dsh.color.button.toolbar.hover` | `--dsw-alias-button-tool-bar-hover` | `#54555799` | `#54555799` |
| `dsh.color.interaction.active` | `--dsw-alias-interactive-bg-active` | `#2631481A` | `#FFFFFF24` |
| `dsh.color.border.layer.3` | `--dsw-alias-border-l3` | `#0000001F` | `#FFFFFF29` |
| `dsh.color.focus.ring` | Base focus-color fallback к business-primary | `#4176E6` | `#7AAAFF` |

Существующие text.primary и interaction.hover используются в Ghost/Outline; прозрачный фон — отсутствие paint, а не белый Board. Primary — нейтральный brand, **не** синий business accent. Для геометрии добавляются локальные component-роли heights 36/28, padding 14/10/0, gap 4, border 0.5, opacity 1/0.4, font size 14/12 и line-height 22/18. Новые значения берутся из source CSS; общий «универсальный spacing SDK» не объявляется. Возможные ограничения API привязок line-height фиксируются отдельно и не меняют CSS-контракт.

## Сохранность файла

Используется безопасный путь: отдельный обычный компонент на каждую клетку, по одному `createComponent` за вызов, с именем вида `Button / Variant=Ghost, Size=Md, State=Default`. Нативный variant container и опасные операции rename/detach/remove variant не выполняются. Это полная матрица отдельных компонентов, не обещание работающего `switchVariant`.

Причина — зафиксированный в Penpot kit риск повреждения сохраняемого файла при variant-mutation. Объединение в native variants возможно только как отдельный согласованный шаг на проверенной копии; оно не требуется для создания редактируемой библиотеки и дальнейших экранов.

## После Button

Для первого учебного экрана по необходимости: обычная строка Menu для цитирования; StateDot с реальными SDK-состояниями и отдельно согласованным учебным смыслом; DisclosureRow open/closed; ReferenceChip display/action. Универсальные Tree/Progress не объявляются SDK-экспортами. Остальные controls и форматы практики добавляются по сценариям PRD, а не ради полного каталога.

Claude light/dark остаются обязательной частью покрытия. Источник статического snapshot — default Claude colour card 0.19.9, но с ранее согласованным host-font preview вместо source-default `typeface=claude`. Это не изменение текущего профиля. Роль `dsh.color.document.selection` относится к alias документа; узкие chat/composer `::selection` skin не подменяют её. По документированной цепочке base foreground, которую skin не меняет, для controlled preview ожидаются white / `#0F1115`; это не измерение live-каскада. Условный расчёт выявил риск Claude light primary: 3.12:1 в default и 4.03:1 в hover, ниже 4.5:1 для обычного текста. Перед принятием этих Claude-клеток ведущий проверяет цепочку и отмечает проблему исходной темы; скрытое перекрашивание не допускается. Базовая Button-матрица от этого не блокируется. Совместимость и доступность всех режимов пока не заявляются.

## Контрольные точки

1. Матрица и дополнительные роли согласованы.
2. База Ghost/Md/Default создана на странице 02 Components; главный компонент и связанный экземпляр проверены в base light/dark. 38 нативных привязок соответствуют плану. Line-height 22 px зеркалируется из собственного source token в коэффициент 22/14 и помечен metadata, а не выдаётся за отдельный нативный token binding.
3. После согласования базы созданы остальные 39 клеток: 40 уникальных обычных компонентов, 736 нативных привязок компонентов, 8 помеченных focus-reference. Outline сохраняет source padding и border 0.5; четыре производных child margins, привязанные к border-width role, моделируют вклад CSS border-box. Это не новые CSS margins. Line-height остаётся явно помеченным source-token mirror.
4. [Полная контрольная точка](button-matrix-checkpoint.json): независимые SDK/token и accessibility аудиты base light; 40 цветов dark проверены четырьмя пакетами, оба экспорта просмотрены, light восстановлен. Ошибок файла и отсутствующих клеток нет. Условные ограничения source Outline/focus/target и alpha не превращаются в заявление полного WCAG-соответствия.
5. После визуального согласования полной матрицы дополнить Claude-покрытие и необходимые компоненты по [source specs](research/pilot-component-specs.md), затем собрать [пилот](pilot-screen-brief.md) и [оставшиеся состояния PRD](screen-coverage-plan.md).
