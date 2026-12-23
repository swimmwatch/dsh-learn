# Выделение учебного материала и контекст чата

**Вывод: частичное совпадение; готовое решение Q73 не подтверждено.** Не проверялись работающий интерфейс, выполнение или совместимость плагинов. Требование: выбранный пользователем чат, без автоматического переключения и отправки; кнопки «Спросить»/«Изменить» в учебной панели не добавлять.

## Находки

- [dsh-better-sidebar README, строки 125–136](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-better-sidebar/README.md#L125-L136>): публично описывает `registerTab` и `registerFileViewer` для сторонних поверхностей. [Строки 110–115](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-better-sidebar/README.md#L110-L115>): действие редактора «Add to conversation» добавляет компактный reference chip. Это не доказательство произвольного выделения на учебной поверхности или нужного выбора чата.
- [Каталог better-sidebar, строки 184–191](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/dsh-better-sidebar/README.md#L184-L191>) называет отдельный `dsh-sidebar-preview-select`: выделение текста в sidebar preview и плавающее «send to session». Это только описание из каталога, не контракт самого плагина: попадание в черновик вместо отправки, выбор текущего чата и работа на собственных поверхностях не подтверждены. Host `Config.listConfigs` по точному имени вернул пустой список; статус установки этим не установлен.
- [ask-ai-chat-canvas README, строки 1–21 и 41–46](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/ask-ai-chat-canvas/README.md#L1-L21>): виджет рендерится в sandboxed iframe в конце завершённого ответа; host API и `postMessage` action bridge отсутствуют. Перенос выделения в чат не документирован.
- [Live Canvas README, строки 50–59, 175–185 и 259–275](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/@goodandready/dsh-live-canvas/README.md#L50-L59>): поддерживает собственные preview-поверхности, инспекцию и визуальные аннотации для агента, но описанного переноса выделенного текста в черновик чата нет. Аннотация не равнозначна цитированию. Настройка `autoOpenOnHtmlGen` имеет значение по умолчанию `true` в [README](</home/dmitry-vasiliev/.dsh/profiles/web/node_modules/@goodandready/dsh-live-canvas/README.md#L233-L251>) и live Config schema; это открытие Canvas, а не доказательство переключения чата.

## Граница проверки

`cordis_inspect_list` и Host `Config.listConfigs` использованы для точных entry `include:ask-ai-chat-canvas`, `include:better-sidebar`, `include:dsh-live-canvas`; `packageDir` использован для чтения README. `status: absent` у первого означает отсутствие Config schema, не отсутствие пакета. Точечный Client Service directory не ответил до тайм-аута; подключение страницы и повторный запрос не выполнялись. Плагины, конфигурация и UI не изменялись.
