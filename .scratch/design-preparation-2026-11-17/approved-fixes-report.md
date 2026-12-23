# DSH Learn — 59 согласованных правок

Статус2084: **59/59 одобренных элементов подтверждены данными и scoped visual review**. Это не полный AA PASS и не разрешение начать реализацию.

## CURRENT2084 — завершённая проверка

- Настоящая ручная версия: `Prep — 59 approved targets: data and scoped visual checks passed`, `createdAt=2026-11-17T15:25:26.918Z`, `isAutosave=false`; observed file revision **2084**, не public version ID. [Финальная квитанция](<effective-paint-final-receipt.json>).
- Lead и независимый reviewer реально просмотрели семь PNG: все59целевых элементов, четыре ширины,56новых blue paints и3светлых Outline; пропусков/дубликатов нет. [Независимый отчёт и изображения](<visual-review-independent.md>).
- Визуальная проверка поймала недостаточность прежнего dataPASS: десять текстов на300 сохраняли old-blue raster при новом getter/token. Завершены только их ранее одобренные paint: full text range original→approved color и позднее восстановление того же token binding. Ни новых targets, ни новых цветов. Остальные30текстов уже отображались правильно и не переписывались. Точная внутренняя причина renderer не доказана.
- [Новые native данные2083](<effective-paint-evidence-2083.json>) и [независимая сверка/контраст](<effective-paint-reconciliation.json>):2718 объектов, все40font/frame/text/token checks;270 masters,382definitions и355Control root IDs не изменились. Контраст59/59пройден:18.896452:1 и6.070824:1. Прямоугольная обрезка220checks — full/full, newlyClipped0.
- **Строгая glyph-bounds идентичность по-прежнему не пройдена:** теперь40computed deltas относительно2066, из них30были раскрыты при2074 и10добавились после effective paint refresh. Прежний максимум не увеличился: |Δy|0.4499969482421875px, |Δwidth|0.0270843505859375px, Δx/Δheight0. Authored geometry/font IDs/characters/routes сохранены; ручной компенсации не было.
- Безопасный путь — только уже существующий собственный XComposite backing pixmap окна Penpot, не screen/root pixels. Activation/redirection/restart не нужны. Представления пяти страниц восстановлены, active01Foundations, selection0. Временный loopback receiver остановлен и его job собран.

**Остаток:**62известных библиотечных текстовых случаев и conditional/code-only вопросы остаются принятыми ограничениями. Следующий этап и разрешение разработки задаёт пользователь отдельно; дополнительного ручного вывода окна Penpot больше не требуется.

## История2074/2076 — решение и первоначальное сохранение

Пользователь выбрал «59 точечных правок»: [approval](<approval-2066.json>), [исходный конечный план](<proposed-fixes-2066.json>), [единые замечания](<findings-and-fix-plan.md>). Machine proposal оставлен неизменным как исходное предложение; фактическое применение подтверждает отдельная квитанция.

Genuine manual version независимо прочитана после сохранения:

- Label: `Prep — 59 approved contrast corrections; data checks passed, visual review pending`.
- `createdAt=2026-11-17T12:27:54.841Z`, `isAutosave=false`.
- Наблюдавшаяся текущая file revision: **2076**, не public version ID.
- [Native receipt](<fix-final-receipt.json>) содержит решение, 59 applied IDs / 59 verified IDs, текущие checks и in-file ledger `penpot-ai/dsh-learn-approved-fixes-2026-11-17`.

## Первоначальные фактические изменения

1. Три Outline-копии 480 px восстановлены до `fills=[]`; тёмные подписи «1» сохранены. Текущая страница 2 остаётся dark Primary с белой «2»; геометрия и route-to-page1 не менялись.
2. В 40 синих подписях «Продолжить» и 16 синих action heads применён существующий `reference.stepik.color.accent` #295CC8. Значения токенов не менялись.
3. Четыре последовательные партии 14/17/14/14; каждая проверялась в **следующем** MCP вызове. Никаких новых tokens/masters/variants, detach/resetOverrides/updateMain, изменений Control/Archive или приложения.

## Первоначальные повторные проверки2074

| Проверка | Реальный результат / границы |
| --- | --- |
| 59 target paints/bindings | PASS: все 59 прочитаны после применения, затем полная свежая target-проверка при 2074 |
| Контраст 59 text cases | PASS: [affected audit2074](<affected-audit-2074.json>), тем же проверенным RGBA ancestor/sibling solver, без запуска всего старого генератора. Три pagination = 18.89645205438:1; 56 blue actions = 6.07082400356:1 |
| Authored frames/text/fonts/component IDs/interactions | PASS: 2718 node projections в 10 affected roots совпали, кроме согласованных fill/binding и отдельно раскрытых computed textBounds |
| 270 source master projections | PASS: совпали до/после, включая descendants, в captured полях |
| Token catalog/active sets | PASS: source values/types/names/sets не менялись |
| Control | PASS для точного списка 355 root IDs; сам Control ни одной операцией не редактировался. Новый полный visual/raw audit Control не проводился |
| Строгая rendered-bounds идентичность | **FAIL / non-identical:** у 30 approved link labels пересчитались computed textBounds; не скрыто допуском |
| Clipping regression по computed bounds | 170 current native rectangular clipping checks, newly clipped 0. Это не raster/rounded-corner certification |
| Новый экспорт | **FAILED:** небольшой post-fix pagination SVG также получил exporter HTTP500/ResourceRequest timeout. Ранее PNG300 и smallFocusmain тоже не прошли |
| Альтернативный снимок окна | **REJECTED:** pixels оказались от перекрывающего окна; снимок не принят как Penpot evidence и локальный файл удалён. Его содержимое не используется в design/handoff |

## Историческое раскрытие text metric drift2074

[Неизменённый первичный after snapshot](<fix-after-2066.json>) сохраняет первоначальный строгий failed comparison. [Reconciliation](<fix-reconciliation-2074.json>) отдельно показывает причину: 30 textBounds изменились при обновлении цвета; authoring x/y/width/height, characters, font family/size/weight/lineHeight и interactions совпадают. Max absolute deltas: x 0, y 0.4499969482421875 px, width 0.0270843505859375 px, height 0. Причина внутреннего native пересчёта не утверждается как установленная; ручной компенсации геометрии не было. Пиксельная идентичность не заявляется.

Current native проверка повторила 170 clip ancestor tests и не нашла newly-clipped текста. Before/after glyph boxes и actual current clipping bounds записаны в [native receipt](<fix-final-receipt.json>). [Baseline до правок](<fix-baseline-2066.json>) сохранён отдельно. Source snapshots2066 не перезаписаны.

## Историческое состояние после2076

62 library text failures и остальные conditional/indeterminate/code-only вопросы сохранены по согласованному scope. Полная библиотека и продукт не сертифицированы AA. Предыдущие принятые runtime2063/2065 сценарии не переоткрываются автоматически; новые цвета не меняли их графы.

Активная страница возвращена в 01 Foundations, selection 0; инспекционный viewport480 восстановлен. Loopback-мост остановлен, job получен; native mutations остановлены после именованного checkpoint. DESIGN.md и handoff ещё не созданы в этом этапе.

Пользователь отдельно разрешил краткую активацию существующего окна Penpot. Обычный activation request не дал подтверждённого foreground; после второго стандартного raise/focus запроса два сигнала фокуса также не позволили пройти защитный capture guard. Обе попытки остановились **до** новых снимков; дальнейшего переключения/синтетического ввода не было. Масштаб480 и активная01Foundations восстановлены, file revision осталась2076. Повторные автоматические попытки остановлены.

На этапе2076 следующим действием был ручной вывод окна пользователем. Этот blocker снят безопасным изолированным off-screen чтением и завершённой scoped проверкой2084 выше; старые ошибки экспортера и первый отклонённый снимок не переименованы в PASS. Приложение не разрабатывалось.
