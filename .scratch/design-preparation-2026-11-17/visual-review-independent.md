# Независимое scoped visual review — 59 approved targets

**Вердикт: scoped PASS.** Все семь обязательных PNG реально открыты через `read_image`. В пределах 59 согласованных элементов не обнаружены неверный accent, потеря читаемости/состояния или новая обрезка. Это не полная AA-сертификация и не проверка приложения.

## Метод и границы

- Reviewer: `visual-final-review`, независимый от canvas owner `lead`; только локальные сохранённые данные. Penpot MCP, browser, network и захват новых изображений не использовались. Canvas, ledger, manifests и существующие файлы не менялись. Создан только этот новый отчёт; отсутствие файла проверено перед созданием.
- Прочитаны инструкции Penpot kit, skill `penpot-audit-accessibility` и [Issue tracker](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/docs/agents/issue-tracker.md). Live-фазы skill и запись в native ledger намеренно не выполнялись: прямой запрет делегирования имеет приоритет. Структурированный JSON включён ниже, отдельный файл не создавался.
- Scope: [visual-review-scopes-2076.json](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-review-scopes-2076.json), 10 roots, 59 уникальных approved IDs: 40 text + 16 blue button heads + 3 Outline pagination fills. Не вся библиотека и не весь PRD.
- Независимо вычисленный SHA-256 [immutable plan](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/proposed-fixes-2066.json) совпал с authoritative [approval](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/approval-2066.json): `d5647ca711b4529075ce5de24e9a2f8352f5790dbf3060b6f26da21068154116`. Исторический proposal status не переписан.
- Название каталога `visual-2076` не является утверждением native revision каждого кадра. Переданная lead атрибуция final paint — data revision 2083; independently проверены локальные байты/проекции, не текущее live состояние и не новый save checkpoint.

## Реально просмотренные обязательные изображения

| Изображение | Target roots | Целей | Наблюдение |
| --- | --- | ---: | --- |
| [mobile-300-final.png](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/mobile-300-final.png) | `cce83b1c-a731-8066-8008-f1042ed5ea7f`, `6694e711-09ae-8097-8008-f1aeeeb5a160` | 14 | 10 читаемых blue links и 4 blue buttons с белыми подписями; нет потери букв/новой обрезки. Обе страницы и их различные текущие pager states различимы. |
| [mobile-480-before.png](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/mobile-480-before.png) | `6355b972-e08b-8059-8008-f104ef876b9c`, `6694e711-09ae-8097-8008-f1a9e3a2ed3e` | 15 | 14 blue targets читаемы; page-1 Outline на второй странице светлый, его тёмная «1» видна; current page-2 остаётся тёмным с белой «2». `before` здесь не baseline до 59 правок. |
| [pager-480-inprogress.png](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/pager-480-inprogress.png) | `6694e711-09ae-8097-8008-f1ab77f6a6d7` | 1 | Target `6694e711-09ae-8097-8008-f1abc26bc928`: светлый Outline «1», тёмный selected «2», disabled next визуально сохранён. Весь target виден. |
| [pager-480-all.png](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/pager-480-all.png) | `6694e711-09ae-8097-8008-f1abe89e8394` | 1 | Target `6694e711-09ae-8097-8008-f1ac35bbff14`: «1» не сливается с selected «2»; подпись и outline видны полностью. |
| [panel-640-both-pages.png](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/panel-640-both-pages.png) | `6355b972-e08b-8059-8008-f1051e88aca7`, `6694e711-09ae-8097-8008-f1a7cbc29649` | 14 | 10 ссылок + 4 кнопки читаемы и целиком видны; не обнаружены новые пересечения с заголовками/метриками или потеря состояния. |
| [desktop-1440-page1.png](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/desktop-1440-page1.png) | `56dfeee2-bda7-806c-8008-f105dc76d30c` | 7 | 5 ссылок + 2 кнопки читаемы; ссылки не перекрывают соседние метрики; все target boxes внутри изображения. |
| [desktop-1440-page2.png](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/desktop-1440-page2.png) | `53b4c305-be1e-8076-8008-f1b318097208` | 7 | 5 ссылок + 2 кнопки читаемы; current page-2 визуально отличается от Outline page-1; новой обрезки целей не видно. |
| **Итого** | **10 roots** | **59** | **56 new-accent-observed + 3 transparent-outline-observed; дефектов в scope не найдено.** |

Верхняя MCP toolbar видна на части кадров, но **не перекрывает ни один целевой box**: все 59 boxes ниже консервативной верхней зоны `y ≤ 136` PNG. Частично видимые соседние boards не являются target clipping. Два pager crop показывают нужную область, а не полный root; полнота прочих областей этих roots не заявляется.

Дополнительно реально открыты [mobile-300-both-pages.png](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/mobile-300-both-pages.png) для сравнения старого paint и [mobile-300-revisit.png](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/mobile-300-revisit.png) после возврата. В revisit все 14 целей визуально сохранены; [revisit paint-check](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/mobile-300-revisit.paint-check.json) сообщает 14/14. Это не новый runtime overlay test.

## Независимая проверка scoped paint proof

Все семь соответствующих paint-check JSON прочитаны: [300](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/mobile-300-final.paint-check.json), [480](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/mobile-480-before.paint-check.json), [pager in-progress](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/pager-480-inprogress.paint-check.json), [pager all](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/pager-480-all.paint-check.json), [640](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/panel-640-both-pages.paint-check.json), [desktop page 1](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/desktop-1440-page1.paint-check.json), [desktop page 2](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/visual-2076/desktop-1440-page2.paint-check.json).

Read-only Python computation над исходными RGBA PNG, без запуска write-mode helper, подтвердила:

- Точное равенство множества 59 IDs immutable plan, scopes и семи paint-check; нет дубликатов и пропусков; root IDs совпадают. Все boxes в пределах соответствующего PNG.
- На всех 16 button heads есть минимум 50 точных пикселей `#295CC8`; на всех 40 text targets есть более 10 цветных blue pixels и как минимум **233** blue pixels с `B < 225`. Минимальный B по text boxes: 189–201; точных `#4176E6` в этих text boxes нет. Старый blue `B=230` при обычном сглаживании на белом не даёт такие тёмные синие пиксели. Это подтверждение фактического paint, не измерение WCAG по anti-aliasing краям и не обещание точного solid pixel внутри каждого glyph.
- На 3 Outline targets white-like area >60%, dark area <20%; визуально подтверждены тёмные цифры, светлый фон и отличие current page. PNG сам по себе не доказывает пустой native fills array — для этого нужна структурная база.
- Сохранённые capture receipts указывают окно `0x6800017`, отсутствие activation/redirection requests и `canvasChanges=0`. Новый capture reviewer не делал; происхождение за пределами этих receipts live не перепроверялось.
- Контраст независимо пересчитан из source colors: `#295CC8` / white **6.070824003558185:1** в обоих направлениях, `#0F1115` / white **18.896452054380127:1**. Для этих цветовых пар порог 4.5:1 пройден; это не распространяется на другие library colors или весь экран.

Первый computational запуск не стартовал: `python` через pyenv отсутствовал, exit 127. После проверки интерпретатора вычисления успешно выполнены `/usr/bin/python3` 3.12.3. Зависимости и runtime settings не менялись.

## Native evidence и обязательные ограничения

Локально сверено [effective-paint-evidence-2083.json](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/effective-paint-evidence-2083.json), без claim нового live probe:

- Реальные 2718 after rows сравнены с [old after projection](/home/dmitry-vasiliev/PycharmProjects/open-source/dsh-learn/.scratch/design-preparation-2026-11-17/fix-after-2066.json): ID sets равны; различия только `textBounds` у ровно 10 refreshed text IDs на 300. После удаления исключительно `textBounds` соответствующие полные rows равны.
- Все 40 recorded before/after TextRangeStyle records полностью равны, все 40 существующих accent bindings и new source paint корректны. Это подтверждает сохранение authored font/frame/characters и остальных записанных атрибутов; не строгую идентичность glyph bbox.
- **Strict bbox identity — не PASS.** Всего 40 glyph metric deltas относительно 2066: прежние 30 + новые 10. Максимальные абсолютные изменения: Y `0.4499969482421875`, width `0.0270843505859375`, X и height `0`. Authored geometry сохранена; визуально новой обрезки/потери читаемости не найдено.
- Все **220** recorded fresh rectangular ancestor clip checks для **40** text IDs имеют `beforeFull=true`, `afterFull=true`; `newlyClipped=0`. Synthetic page root UUID0 не входит в checks. Это scoped rectangular containment evidence, не общая гарантия всех masks/overflow/runtime layouts.
- Сводки evidence сохраняют равенство 270 source masters, token catalog и Control IDs; новых raw master/Control live чтений reviewer не выполнял. Переданная база: 382 definitions, 355 Control roots. Полного повторного обхода всего файла нет.
- Refresh затронул только 10 уже approved text IDs на 300; другие 30 text не переписывались. Точная внутренняя причина stale renderer **не доказана**. Успешный repaint не позволяет приписать её конкретному механизму кеширования.
- **62 library text failures остаются согласованным debt.** Shared assets не исправлялись этим review и не получают новый PASS.
- Dynamic focus, ARIA, keyboard, reflow, code persistence, backend и application implementation: **NOT RUN**. Приложение не разрабатывалось. Source graph/actions не получают новый runtime PASS; прежние overlay runtime результаты остаются при **2063** для 480/640/1440 и **2065** для 300, а не при 2083.

## Структурированный scoped результат

`level` ниже — целевой порог контраста AA, не certification. `summary.pass=59` считает scoped target outcomes; это не 59 независимых WCAG criteria. Нулевые findings означают отсутствие найденных дефектов только в рассмотренных 59 целях, а не закрытие library debt.

```json
{
  "runId": "visual-final-review-2083",
  "scope": "59 approved target IDs in visual-review-scopes-2076.json: 10 roots, seven actual PNGs; scoped paint/readability/state/clipping review only",
  "level": "AA",
  "summary": { "high": 0, "medium": 0, "low": 0, "pass": 59 },
  "highOrMedium": 0,
  "findings": [],
  "assumptions": [
    "Local captures and recorded native evidence only; no live Penpot/browser/network access",
    "56 new-accent-observed and 3 transparent-outline-observed, exact approved ID set",
    "Strict glyph bbox identity is not PASS; authored geometry preserved",
    "62 library text failures remain debt; application/backend and dynamic accessibility NOT RUN",
    "Native save checkpoint after revision 2083 is owned by lead and is not attested here"
  ],
  "truncation": "Explicitly limited to the 59 approved targets, not the full PRD/library or complete AA certification"
}
```

**Следующее действие / владелец:** lead сохраняет узкий checkpoint и интегрирует этот scoped вывод в документы/manifests с сохранением указанных ограничений. Reviewer не изменяет эти артефакты и не выполняет исправления.
