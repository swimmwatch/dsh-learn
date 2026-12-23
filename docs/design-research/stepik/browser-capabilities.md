# Проверка возможностей DSH Browser

**Дата:** 8 ноября 2026 года.  
**Проверили:** Terra — read-only разведка контрактов и исходников; Soul — повторное чтение ключевых контрактов и проверка нативного браузера.  
**Вывод:** текущий DSH Browser работает для текстового UX-исследования, но не предоставляет screenshot, computed styles или resize. Это ограничение продукта, не установленная поломка.

## 1. Подтверждённые контракты

- [README установленного bridge:5–7](</home/dmitry-vasiliev/Documents/deepseek-harness/default-workspace/dsh-browser/packages/browser/bridge-browser/README.md#L5-L7>) прямо описывает text-only browser tools: structured text, numbered inventory, masked forms, сохранение browser login state.
- [BridgeCaps:63–70](</home/dmitry-vasiliev/Documents/deepseek-harness/default-workspace/dsh-browser/packages/browser/bridge-browser/src/protocol.ts#L63-L70>) содержит `textOnly: true`; комментарий прямо указывает отсутствие screenshots.
- [Полный список Tools:53–70](</home/dmitry-vasiliev/Documents/deepseek-harness/default-workspace/dsh-browser/packages/browser/bridge-browser/src/tools.ts#L53-L70>) включает snapshot, click/type/press/scroll, navigation/tabs, get_text/wait. Screenshot, evaluate, computed-style extraction и resize в нём отсутствуют.
- [Вызов bridge:83–94](</home/dmitry-vasiliev/Documents/deepseek-harness/default-workspace/dsh-browser/packages/browser/bridge-browser/src/tools.ts#L83-L94>) передаёт ID агента как sessionId.
- [Нормализация результата:103–108](</home/dmitry-vasiliev/Documents/deepseek-harness/default-workspace/dsh-browser/packages/browser/bridge-browser/src/tools.ts#L103-L108>) возвращает текстовый результат, не image attachment.

Фактическая версия загруженного Chrome extension не сопоставлена с исходниками отдельно; это предел проверки, а не доказательство несовпадения.

## 2. Проверенный runtime-путь

1. `browser_open_tab` открыл Stepik в новой фоновой вкладке.
2. `browser_snapshot` получил каталог и страницу реального курса, включая действия и ссылки.
3. Для прежней потерянной привязки snapshot сообщал о закрытой controlled-вкладке.
4. `browser_list_tabs` и явный `browser_follow_tab` восстановили привязку к разрешённой пользователем вкладке библиотеки; последующий snapshot получил «Моё обучение».
5. В библиотеке обнаружены реальные ссылки на курсы; для нового прохода назначены разные курсы разным Terra.

Следовательно, исходная потеря controlled target не означает, что весь DSH Browser не работает. Наличие текстового snapshot не означает наличия screenshots или измерений.

Отдельный MCP CloakBrowser возвращал `Session not found` при проверке списка вкладок и bridge info. Это другой провайдер; его ошибка не является неисправностью DSH Browser.

## 3. Вкладки и авторизация

Исходники предусматривают per-session привязки. Первый параллельный проход вернул разные собственные tab ID у трёх Terra; при этом вкладки используют общий browser profile/login state.

Изоляцию профиля или гостевого контекста нельзя обещать по факту создания новой вкладки. После прямого разрешения пользователя разрешено читать его библиотеку и доступные курсы. Ответы/код не отправляются, пользовательские решения, настройки и ручные отметки не изменяются. Пассивная фиксация просмотра самой платформой возможна.

Сведения о посторонних вкладках и личные значения обучения в артефакты не включаются.

## 4. Что можно завершить сейчас

- Реальные пути библиотека → программа → урок → шаг.
- Текстовую структуру навигации, перечень элементов управления и форм.
- Сценарии работы с теорией и практикой в пределах чтения.
- Разграничение наблюдённых состояний и недоступных к проверке отправок.

Пока нельзя объявлять полученными: screenshots, точные размеры/цвета/шрифты/состояния по computed styles, адаптивные viewport-замеры, завершённые Measure/Pattern/Taste/Observer результаты.

## 5. Необходимое расширение для полного taste-этапа

Скриншоты и структурированные визуальные измерения потребовали бы согласованного расширения Host Tools/wire result и Chrome extension handlers, с сохранением привязки к разрешённой вкладке, origin approvals и границ доступа. Произвольный JavaScript в пользовательских страницах не должен незаметно появиться под видом диагностики.

Это отдельная доработка, не переключение существующей настройки. Изменений исходников, профиля, Chrome extension или работающего DSH в ходе проверки не делали. Выполнение продуктового интерфейса не начинали.
