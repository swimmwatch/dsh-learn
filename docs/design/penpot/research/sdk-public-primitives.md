# Публичные UI primitives DSH: уточнение после локального среза

**Версия:** `@deepseek-ai/dsh-client-ui-primitives` 0.2.1-rc.2. Это источник для дизайна текущей установки, не утверждённый compatibility target будущего плагина.

## Источники

- [Точный manifest npm](https://registry.npmjs.org/@deepseek-ai%2Fdsh-client-ui-primitives/0.2.1-rc.2), HTTP 200: публичный пакет, MIT, `lib/types/index.d.ts`, репозиторий DeepSeek Harness и каталог `packages/client/ui-primitives`.
- [README той же опубликованной версии](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/README.zh.md), HTTP 200: назначение компонентов, геометрия, темы, состояния и ограничения.
- [Публичный index declarations](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/types/index.d.ts), HTTP 200: подтверждённые экспорты.

Тексты прочитаны как первичные источники, не исполнялись. Установка и загрузка npm tarball не выполнялись. Локальная недоступность отдельного пакета из [первичного инвентаря](sdk-inventory.md) не означает отсутствия публичного пакета: primitives встроены в web shell как builtin module.

## Что теперь подтверждено

| Экспорт / группа | Факт из опубликованной версии | Значение для дизайна |
| --- | --- | --- |
| `Button` | Варианты primary, ghost, outline, toolbar; md H36/R12, sm H28/R8; ref native button | Переиспользовать подтверждённые геометрию и варианты, не проектировать произвольную кнопку по одному accent |
| `Switch` | 36×20, обязательный label, отдельный alias thumb, disabled styling | Настройка и её подпись принадлежат owner; это не произвольный декоративный toggle |
| `Checkbox`, `Input` | Есть публичные экспорты и описание назначения; Checkbox с label, controlled/keyboard/disabled, Input — однострочный | Ранее неподтверждённый общий набор полей частично найден; точную CSS-геометрию и props каждого control ещё читать перед воспроизведением |
| `Menu`, `MenuItemButton`, `MenuSurface` | Общие строки/материал, клавиатурная навигация и возврат фокуса; material предоставляется MenuSurface | Для цитирования и меню брать общий SDK-контракт, не внутренний компонент другого плагина |
| `DisclosureRow` | Компактная строка 24 px, заголовок/контент рядом, отдельный accessory | Подходит для определённых строк, но не заменяет произвольную карточку курса и не доказывает универсальный Tree |
| `StateDot` | done, warning, ongoing, error, idle; Active отсутствует; aria-hidden, имя предоставляет owner; appearance step | Не изобретать Active как существующий SDK variant; текстовый статус не заменять одним цветным маркером |
| `Pill`, `Tag`, `SegmentedControl`, `SegmentedTabs` | Разные контракты интерактивности и семантики | Не считать визуально похожие badges/tabs взаимозаменяемыми |
| `MarkdownText`, `CodeBlock` | Публичные экспорты; GFM/TeX, body и compact, compact 13 px / 20 px, compact headings 600; owner labels | Текст шага и код строятся на SDK; размеры зависят от роли и настроек, не все элементы равны 14/11 px |
| `ReferenceChip`, `UserTextRun` | Публичные inline-примитивы; данные/активация подаются owner | Есть готовый визуальный язык ссылок, но это не готовый перенос произвольного выделения в composer |
| `Modal`, `Tooltip`, `Toast`, `RiskConfirmation` | Публичные экспорты, описанные owner labels и поведение | Применять по задаче, не превращать каждый учебный сценарий в новый обязательный диалог |

## Темы, локализация и границы

Документация описывает primitives как zero-Cordis React-компоненты, стилизованные через `--dsw-*` токены. Плагины должны собирать собственную предметную UI-композицию из этих общих controls, а не импортировать внутренние компоненты другого плагина или копировать существующие.

Компоненты не читают locale приложения сами: локализованные label предоставляет feature owner. Это согласуется с отдельным исследованием [шрифтов и письменностей](font-policy.md): locale label и font fallback не один механизм.

Прочитанные manifest, каталог и index закрывают пробел о существовании публичного SDK. Полная CSS-геометрия каждого control, полный набор его props/состояний, реальный рендер, текущие theme overrides и совместимость с конкретными selector-изменениями [Claude skin](theme-compatibility.md) ещё не подтверждены. MIT пакета не заменяет проверку лицензии конкретного внешнего artwork. Ничего не создано в Penpot, profile или работающем DSH.
