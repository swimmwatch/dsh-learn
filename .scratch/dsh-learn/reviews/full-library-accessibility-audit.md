# Полный статический аудит доступности DSH Learn

**Статус: завершённая статическая оценка. Соответствие AA не заявляется: есть измеренные нарушения контраста и runtime/semantic indeterminate.**

## Объём и определения

Полностью прочитан обычный JSON-снимок: **2707 узлов, 2590 видимых, 117 скрытых; все 1210 видимых текстовых узлов; 363 токена в 13 наборах; 240 assets/components**. Проверены parent/children, отсутствие циклов, геометрия, RGBA, opacity, шрифты и ссылки компонентов. Все 13 статических owner-матриц приняты; их отсутствие не переоткрывается. 17 групп снимка = 13 owner-семейств + три общие галереи + заголовок. Выборки/усечения нет.

Оценка завершена в пределах конечных статических данных, даже когда критерий fail или runtime indeterminate. Никаких изменений дизайна, палитры, токенов, режимов, профиля, приложения или сервера; MCP/перенос данных не использованы.

Текстовые строки: **1076 pass / 98 fail / 35 inactive-exempt-candidate / 1 indeterminate**. Это строки, не число прошедших критериев. Отчёт содержит 25 High и 93 Medium сгруппированных findings; **highOrMedium=118**. summary.pass — число прошедших текстовых строк, не сертификация.

## Метод контраста и сверка классификаций

Два независимых RGBA-луча: изображение с foreground и без него. На каждом уровне child subtree композится поверх собственной заливки parent, затем opacity группы применяется к обоим лучам ровно один раз. Уже сведённый фон предка повторно не ослабляется. WCAG sRGB luminance; сравнение без округления: обычный текст 4.5:1, крупный ≥24px или ≥18⅔px bold — 3:1. Семь активных ✓ — UI-индикаторы 3:1, не обычный текст 4.5:1; восьмой — inactive candidate.

Белый canvas не подставляется. На каждом ancestor-уровне учитываются более ранние sibling rectangular underlays по captured children paint order и геометрии; exact IDs сохранены в paintLayers.siblingUnderlayIds. Текст проверен в центре и четырёх внутренних углах textBounds, берётся минимальный ratio; любой неизвестный луч даёт indeterminate. Image/gradient/path silhouette/поздний перекрывающий sibling/отсутствие непрозрачного canvas дают indeterminate. Gallery-title не имеет captured opaque backdrop. Это не пиксельный растеризатор: curved corners, blend/shadow effects и незафиксированные transforms остаются ограничением. Изображения не объявлены контрастными по заливке карточки.

Disabled-кандидат требует реального inactive-control context: имя конкретного контрола и уменьшенная opacity, явно disabled native field с неуточнённым стилем либо globally-disabled control. Соседние captions/wells, только называющие Disabled specimen, не освобождаются. Само inactive-исключение подлежит подтверждению настоящей disabled-семантики при реализации.

Предыдущий ancestor-only baseline пересчитан независимо с теми же определениями; его counts и все отличия sibling-aware измерений (32 строк) перечислены по ID в classificationReconciliation. Белые presentation-wells галереи Button — реальные sibling underlays: focus blue/white=4.234920, а не ложные blue/gray=2.781213 от ancestor-only модели. Исторические 1072/104/33/1 не независимые ожидаемые литералы: меняются определения UI-symbol/text и inactive-контекста. Итоги не подгонялись; baseline mismatch не является незавершённой работой.

Контрольные значения: #4176E6 / white **4.2349202659:1**, #EC1313 / white **4.49762993819:1** — оба fail обычного текста. Tag danger/warning/info/success: **3.815257 / 1.960010 / 3.750173 / 2.092153:1**. Caption `644554f3-9c28-803f-8008-eb22edbb390a` не disabled: #61666B / #CBD2DC **3.8085869465:1**.

## Все группы текстовых нарушений

| Finding | Семейство / владелец | Foreground / background | Ratio | Узлов |
|---|---|---|---:|---:|
| a11y-text-001 | Checkbox, Radio, Switch / owner-error-helper | #ec1313 / #ffffff | 4.4976299382 | 1 |
| a11y-text-002 | CodeBlock и inline code / upstream-native-code-typography | #81858c / #f9fafb | 3.5459232895 | 3 |
| a11y-text-003 | CodeBlock и inline code / upstream-native-code-typography | #81858c / #fafafa | 3.5502058624 | 1 |
| a11y-text-004 | CodeBlock и inline code / upstream-native-syntax | #2f9e44 / #f9fafb | 3.2969524526 | 1 |
| a11y-text-005 | CodeBlock и inline code / upstream-native-syntax | #d6336c / #f9fafb | 4.4172056261 | 1 |
| a11y-text-006 | Dialog, Tooltip, Popover и общие состояния / owner-gallery-caption | #61666b / #cbd2dc | 3.8085869465 | 16 |
| a11y-text-007 | Input, Textarea, поиск, числовой ввод / owner-error-helper | #ec1313 / #ffffff | 4.4976299382 | 4 |
| a11y-text-008 | Input, Textarea, поиск, числовой ввод / upstream-native-input-placeholder | #e1e5ee / #ffffff | 1.2617277442 | 10 |
| a11y-text-009 | ReferenceChip, вложения и источники / upstream-native-reference-chip | #4176e6 / #ffffff | 4.2349202659 | 21 |
| a11y-text-010 | SDK — Pilot blocks / upstream-native-disclosure | #81858c / #ffffff | 3.7055814088 | 2 |
| a11y-text-011 | Select и Combobox / owner-error-helper | #ec1313 / #ffffff | 4.4976299382 | 1 |
| a11y-text-012 | Select и Combobox / upstream-native-input-placeholder | #e1e5ee / #ffffff | 1.2617277442 | 1 |
| a11y-text-013 | Tabs и переключатели разделов / upstream-native-input-placeholder | #e1e5ee / #ffffff | 1.2617277442 | 1 |
| a11y-text-014 | Навигация курса, Tree и breadcrumbs / owner-navigation | #4176e6 / #f2f3f4 | 3.8030589076 | 1 |
| a11y-text-015 | Навигация курса, Tree и breadcrumbs / owner-navigation | #4176e6 / #ffffff | 4.2349202659 | 9 |
| a11y-text-016 | Программирование, SQL, данные, HTML / CSS, Парсонс / owner-html-preview | #4176e6 / #f9fafb | 4.0524551329 | 1 |
| a11y-text-017 | Прогресс, баллы, попытки и feedback / upstream-native-tag | #22c55e / #e9f9ef | 2.0921532920 | 1 |
| a11y-text-018 | Прогресс, баллы, попытки и feedback / upstream-native-tag | #4176e6 / #ecf1fc | 3.7501727326 | 1 |
| a11y-text-019 | Прогресс, баллы, попытки и feedback / upstream-native-tag | #81858c / #ffffff | 3.7055814088 | 3 |
| a11y-text-020 | Прогресс, баллы, попытки и feedback / upstream-native-tag | #ec1313 / #fde7e7 | 3.8152570608 | 1 |
| a11y-text-021 | Прогресс, баллы, попытки и feedback / upstream-native-tag | #f59e0b / #fef3e2 | 1.9600104703 | 1 |
| a11y-text-022 | Текст и Markdown урока / upstream-native-markdown | #4176e6 / #ffffff | 4.2349202659 | 3 |
| a11y-text-023 | Текст и Markdown урока / upstream-native-markdown | #81858c / #ffffff | 3.7055814088 | 6 |
| a11y-text-024 | Формы базовых практик / owner-error-helper | #ec1313 / #ffffff | 4.4976299382 | 1 |
| a11y-text-025 | Формы базовых практик / upstream-native-input-placeholder | #e1e5ee / #ffffff | 1.2617277442 | 7 |

## Точные owner-исправления: предложения, не применение

**34 текстовых ID** имеют рассчитанный owner-remedy: `tokens.fill → dsh.color.text.primary`, `fills[0].fillColor → #0F1115` в BaseLight. Из них **23 прямых owner-text предложения** (16 captions, 7 error helpers) и **11 conditional owner adaptations** (10 navigation labels, 1 authored HTML preview). Для navigation необходимо сохранить явную link/selected affordance; нельзя просто убрать единственный цветовой признак. У HTML preview цвет задан в самом authored CSS: companion `characters`-правка узла `644554f3-9c28-803f-8008-eb1133a131e4` должна быть согласована с preview, иначе сохранить measured fail, а не перекрасить preview произвольно. Геометрия и upstream palette не меняются. Все ID, свойства, approvalClass и ratios ниже и в inventory.ownerFixes.

| Owner | Shape ID | Старый token | Предложенный token | Ratio после |
|---|---|---|---|---:|
| owner-error-helper | `e24280e9-9035-8039-8008-eab33f3de14f` | `stateDot.color.error` | `dsh.color.text.primary` | 18.896452 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb52c3e54e50` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb52a72957f1` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb2c7942cefe` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb2c7853ab52` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb2c6ccd1c99` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb2c6c1b13a8` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb2c6aec9bd4` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb22c0578b16` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb22379df811` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb22a515a05a` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb22a431849a` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb22a365150d` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb2236dcae19` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb22ee6cd65f` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb22edbb390a` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-gallery-caption | `644554f3-9c28-803f-8008-eb22ecc4b238` | `dsh.color.text.secondary` | `dsh.color.text.primary` | 12.409931 |
| owner-error-helper | `e24280e9-9035-8039-8008-eab16e6d6b57` | `stateDot.color.error` | `dsh.color.text.primary` | 18.896452 |
| owner-error-helper | `e24280e9-9035-8039-8008-eab0b939a692` | `stateDot.color.error` | `dsh.color.text.primary` | 18.896452 |
| owner-error-helper | `644554f3-9c28-803f-8008-eb1df2af40e0` | `stateDot.color.error` | `dsh.color.text.primary` | 18.896452 |
| owner-error-helper | `e24280e9-9035-8039-8008-eaae02f8060f` | `stateDot.color.error` | `dsh.color.text.primary` | 18.896452 |
| owner-error-helper | `e24280e9-9035-8039-8008-eab20d445b5a` | `stateDot.color.error` | `dsh.color.text.primary` | 18.896452 |
| owner-navigation | `644554f3-9c28-803f-8008-eb1e98e397f1` | `dsh.color.action.primary` | `dsh.color.text.primary` | 16.969462 |
| owner-navigation | `644554f3-9c28-803f-8008-eb1e9900544b` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.896452 |
| owner-navigation | `644554f3-9c28-803f-8008-eb1e98c47340` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.896452 |
| owner-navigation | `644554f3-9c28-803f-8008-eb1979d2835e` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.896452 |
| owner-navigation | `644554f3-9c28-803f-8008-eb1933ad15b0` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.896452 |
| owner-navigation | `644554f3-9c28-803f-8008-eb191bb8f1dd` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.896452 |
| owner-navigation | `644554f3-9c28-803f-8008-eb14ccf666c6` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.896452 |
| owner-navigation | `644554f3-9c28-803f-8008-eb10cc6e8b7d` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.896452 |
| owner-navigation | `644554f3-9c28-803f-8008-eb10cb9e53f9` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.896452 |
| owner-navigation | `644554f3-9c28-803f-8008-eb10cb08790d` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.896452 |
| owner-html-preview | `644554f3-9c28-803f-8008-eb113420a0d9` | `dsh.color.action.primary` | `dsh.color.text.primary` | 18.082282 |
| owner-error-helper | `644554f3-9c28-803f-8008-eb52ad84bb11` | `stateDot.color.error` | `dsh.color.text.primary` | 18.896452 |

### Отдельно: upstream/native constraints

**64 failing текстовых ID** принадлежат source-derived placeholders, Tag, ReferenceChip/blue links, compact Markdown/Disclosure, CodeBlock syntax/tertiary typography. У каждой строки есть ownership и parent path; все ID входят в failureGroups/JSON findings. Это измеренные нарушения, не AA pass по причине source fidelity. Не предлагается произвольная перекраска SDK или изменение общей палитры. Владелец SDK рассматривает native constraint; владелец Learn при реализации выбирает отдельно согласованный доступный вариант/эквивалент, не меняя faithful specimen. Placeholder не заменяет постоянный label. Syntax #D6336C/#F9FAFB=4.417206 и #2F9E44/#F9FAFB=3.296952 остаются fail.

## Targets: полный инвентарь, соседство и исключения

Все 2707 ID классифицированы. Найдено **532 candidate/proxy строк: 411 named-control/text-action и 121 composite/display/uncertain proxies**. Это не число реальных интерактивных целей. Каждая содержит размеры, путь, компонент, видимый текст, label/helper candidates, семантическую уверенность, inactive/read-only context, nested proxies, пять ближайших соседей и все потенциальные 24px-circle collisions. Соседи проверяются среди всех non-nested named controls семейства; помечается sameScenario. Альтернативные состояния галереи не выдаются за одновременно существующие controls.

Активных named candidates с размером proxy <24px: **44**. Геометрические результаты: `{"not-needed-proxy-at-least24": 475, "clear-in-captured-proxy-geometry": 57}`. **Проверенных spacing exceptions: 0**: не установлены actual activation rectangles/совместимость состояний. Даже чистая proxy-геометрия не доказывает исключение. WCAG 2.2 AA требует 24×24 CSS px либо применимого подтверждённого исключения; 44×44 — рекомендация для primary, не AA минимум.

Контрольные примеры: checkbox `e24280e9-9035-8039-8008-eab11d972756` — row 270×24, artwork `e24280e9-9035-8039-8008-eab11d972758` — 16×16; clickable label не доказан. Radio-group `644554f3-9c28-803f-8008-eb10c9d85e88`: options `644554f3-9c28-803f-8008-eb10c9d8b03b` / `644554f3-9c28-803f-8008-eb10c9d85e8a` — 250×20; 16px control не заменяется автоматически всей строкой. Retry `644554f3-9c28-803f-8008-eb505c05fdcf` / `644554f3-9c28-803f-8008-eb2b801b517a` — 173×36: proxy ≥24, но не 44 по высоте.

Owner property remedy для exact IDs из findings `a11y-target-*`: определить activation box; если <24 и нет подтверждённого исключения, задать owner hit-region min-width/min-height ≥24, primary предпочтительно 44. Не расширять 16px декоративный SVG и не объявлять readonly Tag/StateDot целью. Copy text, standalone breadcrumb/link text и display ReferenceChip отдельно отмечены как region/activation indeterminate, без выдуманных ARIA/clickable labels.

## Нетекстовый контраст и static focus

Инвентаризированы все **929 painted visible non-text nodes**, 321 relevant fill/stroke tests. Для UI boundaries/state/focus вычислены foreground/background rays, local stroke opacity, group opacity, width/alignment и outside/inside adjacency; low-contrast essentiality findings сгруппированы по exact ID/property. Декоративные поверхности не названы WCAG-ошибками автоматически. Например прозрачная граница unchecked checkbox и низкоконтрастный track требуют решения, является ли элемент необходимым для идентификации active control/state. Native/UA/inactive исключения не предполагаются без реализации.

Static focus outline nodes: **40**. Их палитра/контраст и геометрия записаны; проверка обводки сама по себе не доказывает keyboard focus visibility/non-obscuration. Для focus ring поверх Button отдельно вычисляется exterior ancestor surface, а не синий interior кнопки. Все вычисления доступны в nonTextContrast; conditional non-text findings — `a11y-ui-*`. Конкретный owner-кейс Parsons `644554f3-9c28-803f-8008-eb19968aeea1`: inner blue focus stroke на alpha-selection #B1CDFB = 2.619727:1; предложение `strokes[0].strokeAlignment: inner → outer` сохраняет palette и даёт blue/white 4.234920, но требует review внешнего clipping/видимости. Adjacent progress segments blue/tertiary = 1.142849:1; их exact IDs/properties перечислены отдельно от native constraints. Для labeled Button низкоконтрастная необязательная граница не является автоматическим WCAG fail: essentiality явно условна.

## Семантика, labels, медиа и порядок

Полностью перечислены **57 field candidates**, 7 radio/checkbox group specimens, 14 media/formula/transcript owners, 76 heading/title-name catalogue rows и визуальный порядок по 133 сценариям. Для каждого field указаны фактически существующие persistent label/helper/error/placeholder IDs; отсутствие/наличие текста не доказывает association. Для radio нужны legend/group и native option labels; native disabled/read-only attrs проверяются в реализации.

Image/diagram specimens уже содержат конкретные alt-text, caption и source-узлы; mediaInventory хранит их точные ID. Не заявляется отсутствие альтернатив вообще и не приравниваются видимые annotations к настоящему alt. Captions/Transcript actions и длинная transcript есть в графе, но нет player/track association, синхронизации captions/audio description. Retry/Open source видимы; implementation должен дать им contextual names и recovery/focus behavior, без выдуманных атрибутов.

Typography/heading catalogue — не приложение с единой h1→h2 последовательностью. Размер шрифта не доказывает heading role. Локальные h1…h6/content relationships сохраняются как intent; реальная семантическая иерархия зависит от страницы урока, поэтому нарушение последовательности по всей галерее не выдумывается.

Keyboard/ARIA/player не реализованы в этой статической библиотеке. По exact owner IDs в `a11y-semantic-*` требуется native labels/names, radio groups, tab/tabpanel/current/expanded relationships, link destinations, modal entry/containment/return, tooltip Escape/focus, toast/live feedback. Для Parsons уже нарисованы add/remove/move/indent controls; требуется реализовать keyboard альтернативу drag, а не рисовать фиктивный новый control. visualOrderByScenario — только top-left heuristic, не tab order.

## Итог по критериям и ответственность

- **Fail:** 1.4.3 на измеренных captured pairs. Не исправлено этим аудитом.
- **UI:** 1.4.11 — измерения завершены; low-contrast boundaries/indicators имеют conditional essentiality findings, семь active ✓ проверены при 3:1.
- **Indeterminate:** 2.5.8 actual hit regions/spacing; 1.1.1/1.2.x programmatic alternatives/media; 1.3.1/3.3.2/4.1.2 semantics; 2.1.1/2.4.3/2.4.7/2.4.11 keyboard/focus. Причина — не реализованный runtime, не пропущенная статическая выборка.
- **Owner Learn:** рассмотреть 23 прямых текстовых remedies и 11 conditional adaptations с сохранением source/example intent и affordances; определить hit regions и сопоставить существующие labels/alt/actions с runtime.
- **Upstream SDK:** рассмотреть source constraints отдельно; не менять native palette в рамках этого поручения.
- **Implementation owner:** при появлении приложения проверить клавиатуру/семантику/player/target exceptions по полному inventory. Runtime audit не запускался и не выдаётся за pass.

## Проверки генерации

Python json.load/json parsing полностью обработал input и предыдущие partial artifacts. Проверены DAG/parent-children, точное покрытие 1210 text IDs и 2707 node IDs, уникальность candidate IDs, принадлежность всех failing IDs группам, все owner-remedy ratios ≥4.5, known blue/red pairs без округления и отдельный regression на group opacity. JSON отчёта проверяется по accessibility-report.schema.json; highOrMedium вычисляется по findings. Генератор воспроизводим и не требует сети/новых зависимостей.

Файлы: [отчёт JSON](</home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/dsh-learn/reviews/full-library-accessibility-audit.json>), [полный инвентарь](</home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/dsh-learn/reviews/full-library-accessibility-inventory.json>), [локальный генератор](</home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/dsh-learn/reviews/generate-full-library-accessibility.py>).
