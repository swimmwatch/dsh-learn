# DSH Learn: инструменты, навыки и инструкции агента

## Вывод

**DSH уже предоставляет публичные интерфейсы для инструментов и навыков плагина. Копирование навыков в workspace не обязательно.** Инструмент регистрируется через `ctx.tools.register(defineTool(...))`; навык — через `ctx.skills.register(...)` либо `ctx.skills.registerProvider(...)`. Пакет может хранить инструкции и ресурсы внутри себя. Это подтверждено опубликованными типами и исполняемой реализацией установленной версии, а не только предложениями архитектуры. [T1][T2][S1][S2][S3]

Для DSH Learn достаточно рассматривать bundle с плагинами, добавляющими возможности к существующей композиции Host. Отдельный профиль запуска или agent preset не является обязательным условием. **Полученное решение пользователя A1: сохраняем текущий выбранный чат, без обязательного отдельного пресета.** Профили и пресеты в рамках исследования создавать не нужно. Навык задаёт инструкции AI-преподавателю, а инструмент предоставляет исполняемую операцию; регистрация навыка сама по себе не регистрирует инструменты. Пакет курса из словаря DSH Learn остаётся продуктовым архивом курса, а не автоматически плагином Harness. [S1][P1][D1]

## Принятое решение после исследования

15 ноября 2026 года пользователь подтвердил A1–A2:

- Сохранить выбранный текущий чат; отдельный профиль запуска или agent preset сейчас не создавать.
- Поставлять в плагине пакетные скиллы для онбординга, планирования курса и подготовки модуля, инструменты и короткие инструкции через публичный SDK.
- Использовать штатные каталог и загрузчик скиллов, без копирования в пользовательские каталоги и без изменения пользовательских файлов инструкций.
- Правила состояния и подтверждений обеспечивать кодом, не только текстом скилла. Не обходить настройки нестандартного пресета, если необходимые возможности скрыты.
- Зафиксировать архитектуру, не начинать реализацию или установку.

Решение отражено в [Technical Design §4.3](../../.scratch/dsh-learn/technical-design.md#43-агентские-возможности-инструменты-скиллы-и-инструкции) и [PRD §8.1](../../.scratch/dsh-learn/prd.md#81-библиотека-и-беседа). Точные имена скиллов, инструменты и схемы их параметров ещё не спроектированы.

## Проверенная версия и границы исследования

- Проверен локальный runtime **`0.2.1-rc.5`**. Это установленное npm-дерево, не полный Git checkout: доступны README пакетов, публичные `.d.ts` и собранная реализация `.js`. Версия явно указана в корневом manifest и manifest пакетов tools/skills. [V1][V2][V3]
- Проверка read-only: Host, профили, службы и установленные пакеты не менялись; credentials не читались. Создан только этот отчёт в workspace. Runtime-проверки установки, включения и отключения не проводились.
- В указанном runtime не найдены AGENTS.md и существующий `.codegraph/`; индекс не создавался. Использованы read/glob/grep. Перед исследованием прочитаны проектные интеграционные правила, правила доменной документации и словарь. [D1][D2][D3]
- Context7 сначала разрешил официальный `/deepseek-ai/deepseek-harness`. Его актуальные материалы полезны для навигации, но не определяют контракт rc.5: например, текущая документация `register(definition, options?)` расходится с установленным `register(definition)` без второго аргумента. Поэтому `ToolRegistrationOptions`/условную активацию через этот аргумент **не следует обещать для rc.5**. [C1][T2]
- У DSH Learn пока нет своего manifest/lockfile с целевой совместимостью. Найденная версия — проверенная точка, не обещание поддержки всех DSH 0.2.x. В установленном tools manifest DSH peer dependencies закреплены на rc.5. [V2]

## 1. Инструменты, видимые модели

### Публичный контракт

`@deepseek-ai/dsh-tools` экспортирует основной модуль и типы. `defineTool` описывает имя, описание, параметры, `output` и `execute`; `ctx.tools.register` добавляет определение в реестр. Модель получает имя, описание и JSON Schema параметров, а не функцию исполнения. Параметры валидируются перед вызовом. [T1][V2]

Реальная реализация подключает реестр к `ctx.systemPrompt.tools(...)`. `register` проверяет `output.schema/render`, необязательный timeout, запрещает зарезервированное имя `run_code` и возвращает effect-disposer. Это поддерживаемая точка расширения; не нужно самостоятельно собирать provider request или создавать отдельный dispatcher. [T3][T4]

В native mode модель видит схемы отдельных разрешённых инструментов. В PTC mode видит `run_code` и сгенерированные программные привязки; остальные инструменты вызываются через них, а не как прямые model calls. Режим меняет представление, но не требует второй реализации инструмента. [T1]

### Область видимости и lifecycle

- Обычная Host-регистрация глобальна; регистрация через scoped context принадлежит соответствующему агентному слою. Одноимённая scoped-регистрация затеняет глобальную, дубликат внутри слоя отвергается. [T2]
- Представление собирается из global и ancestor layers, затем применяются ограничения области; собственные registrations агента остаются видимыми. Поэтому «плагин установлен» не означает «этот инструмент виден каждому агенту»: возможны ограничения, затенение, неактивная строка плагина или другой режим представления. [T5]
- Disposer снимает регистрацию, а изменение слоёв уведомляет `tools/change`; последующие запросы используют актуальный набор. Это не обещание отзыва уже отправленного модельного запроса или отмены всех начатых операций. [T3][T4]
- Политики допуска и approvals принадлежат Harness. Доступны публичные guard/events; навык не заменяет контроль прав. Сам код установленного Host-плагина исполняется in-process вне workspace sandbox, поэтому установка пакета — отдельная граница доверия. [T1][P2][D2]

## 2. Навыки из плагина: реестр и загрузчик

### Реестр существует как публичный API

`@deepseek-ai/dsh-skill` разделяет три роли: registry, конкретный provider и consumer. В публичных типах имеются:

- `SkillRegistration` с `name`, `description`, `source`, `content` и необязательными invocation/provider/resource metadata;
- `ctx.skills.register(skill)` для готового runtime-навыка;
- `SkillProvider` с асинхронными `list(options)` и `get(candidate, options)`;
- `ctx.skills.registerProvider(factory)`, которому передаются registration-scoped `signal` и `invalidate`;
- чтение каталога и полного содержимого через registry. [S1][S2]

`list` публикует краткие summaries/candidates, `get` загружает полный текст по требованию. `resourceBase` допускает directory, URL или opaque-описание. Абсолютный файловый `path` необязателен: виртуальный навык поддержан типами. Это опровергает предположение, что плагин обязан писать `SKILL.md` в workspace. [S1]

### Реальный пример упаковки

`dsh-skill-badge` уже делает именно это: `inject = ['skills']`; при `apply` вызывает `ctx.skills.registerProvider`. Метаданные объявлены в коде, Markdown читается из package assets относительно `import.meta.url`; `source` равен `bundled`, приоритет задаётся публичной константой `BUNDLED_SKILL_RANK`. [S3]

Bundle отдельно объявляет `dsh.bundle.patch`, включает зависимость на provider package и вставляет строку provider-плагина. Таким образом:

| Ответственность | Владелец |
| --- | --- |
| Текст навыка, метаданные, ресурсы, их загрузка | Пакет/provider DSH Learn |
| Слияние каталога, приоритеты, scoped lookup, invalidation | `dsh-skill` |
| Доставка каталога модели и tool `skill` | `dsh-tool-skill` |
| Поиск пользовательских/project `SKILL.md` | `dsh-skill-filesystem`, альтернативный provider |
| Установка зависимости, выбор bundle и композиция | Profile/Plugin Manager/Host |

Это пример фактически поставленного пакета, не требование копировать его experimental-название или архитектуру один-в-один. [S3][P3][P4]

### Приоритеты и выключение

Provider регистрируется синхронно в `apply`; асинхронное discovery выполняется внутри `list`. При disposal provider удаляется и его lifecycle signal abort-ится; runtime skill тоже удаляется effect-disposer. Реестр сбрасывает каталог и уведомляет consumers. [S2][S4]

Глобальные навыки объединяются с цепочкой scope текущего агента: ближайший слой побеждает по имени. Rank сравнивается внутри одного слоя, а не отменяет scoped override. Для прямых runtime-регистраций project entries выше runtime, runtime выше user; дубликат runtime внутри слоя оставляет первое определение. Для bundled provider порядок задаёт `rank`, а не само строковое поле `source`. [S1][S2][S4][S5]

**Важно для существующих чатов:** host-scope registry contributions входят в lookup scope агента; отдельная копия skills service на каждый preset для этого не нужна. Но конкретный consumer должен быть смонтирован и видеть тот же реестр, а одноимённый scoped skill может затенить глобальный. Изоляция service realm — отдельная возможность Cordis, не синоним registration scope. [S5][P5]

### Когда модель узнаёт о навыке и загружает его

Штатный consumer — `dsh-tool-skill`, а не сам registry. Перед каждым model step он получает snapshot для текущих cwd/scope, фильтрует `modelInvocable` и публикует краткий каталог. Каталог добавляется только когда этот агент видит именно соответствующий tool `skill`. Изменившийся полный snapshot заменяет прежний список; incomplete snapshot сохраняет прежнее состояние. Пустой replacement прямо сообщает, что прежние имена больше недоступны. [S6]

Полное содержимое загружается вызовом tool `skill`: он повторно проверяет текущую доступность и invocation policy и вызывает `ctx.skills.get`. Явный пользовательский вызов — отдельный путь: проверяется `userInvocable`, и полный текст инжектируется без обязательного повторного model tool call. Оба флага управляют вызовом, а не установкой или удалением пакета. [S7]

Выключение provider убирает будущую доступность после фактического disposal и обновления каталога. Оно **не является стиранием уже загруженных инструкций из истории**: это вывод из добавления replacement-сообщений и удаления registrations, а не обещанный API отзыва прошлых сообщений. [S4][S6]

### Файловый путь — альтернатива, не обязательный installer

`dsh-skill-filesystem` обнаруживает project `.dsh/skills` и `.agents/skills`, custom roots, user roots под DSH/agents home и bundled root. Внутри одного слоя порядок такой: project-dsh 100, project-agents 200, runtime registration 250, custom 300, user-dsh 400, user-agents 500, bundled 600. Поэтому `register({ source: 'bundled', ... })` не делает runtime skill низкоприоритетным bundled provider: для native bundled precedence следует использовать provider candidate с `BUNDLED_SKILL_RANK`. [S1][S8][S9]

Поиск читает непосредственные подкаталоги с `SKILL.md` и плоские Markdown-файлы, а не произвольное рекурсивное дерево. Нужны валидные `name` и `description`; файловые флаги — `disable-model-invocation` и `user-invocable`. При отсутствии ближайшего `.git` project root равен текущему cwd, что существенно для пока не Git-workspace DSH Learn. [S10][S11][S12]

Файловый provider занимается discovery/load/watch, не установкой и не учётом владельца скопированных файлов. Если сторонний installer всё же записал файлы в project/user root, выключение его plugin registration само по себе эти файлы не удалит: независимый filesystem provider продолжит их находить. Это архитектурное следствие разделения API; автоматическая очистка таких файлов не подтверждена. Для пакетных навыков provider lifecycle устраняет необходимость такой копии. [S4][S8]

## 3. Инструкции без навыка

Для обязательного текста, который должен участвовать в сборке prompt независимо от вызова `skill`, существует публичный `ctx.systemPrompt.section(...)`. Для динамического контекста — `ctx.systemPrompt.context(...)`. Оба используют scoped effect lifecycle; section принимает уникальное имя, порядок и строку либо синхронный provider текста. Это другой механизм, чем загружаемая по требованию инструкция навыка. [I1][I2]

Файлы workspace-инструкций обслуживает `dsh-agent-instructions`: baseline включает user-global и project chain; последующие успешные first-party `read/write/edit` обнаруживают вложенные инструкции и изменения. Это **не непрерывный watcher**. По умолчанию поддержаны AGENTS/CLAUDE и local overlays; shell navigation не заменяет structured fs touch. Реализация подписана на `agent/pre-step` и `tools/result`. [I3][I4]

Следовательно, для поставки штатных инструкций плагина не следует без необходимости переписывать пользовательский AGENTS.md: доступны skill provider и prompt-section API. Выбор между ними зависит от того, нужна ли инструкция всегда или только при соответствующей задаче. Это рекомендация для DSH Learn, а не существующая реализация проекта.

## 4. Profile, bundle и agent preset — разные понятия

Profile задаёт композицию приложения (`web`, `headless`, `acp`, `sdk` и т. п.). Bundle добавляет patch-слой с plugin rows. Agent preset — агентная композиция инструментов/инструкций внутри Host. Bundle может объявить preset посредством вставки `dsh-agent-preset` row, но preset registry не принимает произвольную YAML-запись из UI: его read API только отображает декларацию. [P1][P5]

Preset plugin registrations наследуют его scope. Существующие агенты удерживают прежнюю ревизию после изменения декларации; новый агент получает текущую. Смена preset в начавшейся сессии запрещена кодом (`agent-preset/locked` после начала первого turn). Поэтому preset нельзя обещать как переключатель учебного режима в произвольном уже заполненном чате. [P5][P6]

Отдельно: provider и consumers изолированного preset service должны находиться в одном `cordis:group` isolation realm; обычный `agent.ctx` сам по себе не переключает service lookup на такой private realm. Для обычных глобальных extensions предпочтительнее использовать существующие Host services, а не заводить изолированный skills registry. [P5]

## 5. Установка и activation

Plugin Manager различает dependency installation и saved bundle selection. Отключение bundle сохраняет зависимость; установка нового bundle обычно включает его. Изменение действует на все сессии соответствующего profile. С HMR композиция обновляется живьём; без HMR работающая композиция сохраняется до перезапуска. Настройка HMR в конкретном активном профиле в этом исследовании не проверялась. [P2]

В актуальном для этой установки app-boot описана проверка `engines.dsh` либо DSH peer dependencies на границе композиции. Это admission check, не доказательство поведения всех API и не sandbox. README пакетов могут расходиться: найденное в package-manifest README утверждение об отсутствии enforcement нельзя использовать вместо более конкретного app-boot контракта. Полноценная совместимость DSH Learn потребует выбранного version range и отдельных тестов на выбранных runtime. [P1]

## 6. Практический результат для DSH Learn

1. **Подтверждено:** поставлять tools и skills одним installable bundle возможно без изменения исходников Harness и без копирования skills в каждый workspace. [T1][S3][P3][P4]
2. **Рекомендация:** использовать пакетные assets + `registerProvider` для набора учебных навыков; `register` подходит для небольшого готового runtime-текста. Это выбор будущей реализации, не уже созданный API DSH Learn. [S1][S2]
3. **Подтверждено:** обязательные инструкции могут идти через prompt section, а контекст и права должны оставаться в native Host facilities. [I1][D2]
4. **Ограничение:** bundle installation, plugin mount, model catalog discovery и skill body loading — разные стадии; наличие npm-пакета не доказывает доступность навыка в текущем чате. [P2][S2]
5. **Не сделано:** плагин не разработан и не установлен, профили не созданы, работающий GUI/Host не перезапускался. Этот отчёт устанавливает интерфейсы для последующего проектирования, а не подтверждает готовую интеграцию.

## Источники

Локальные ссылки ниже фиксируют точные строки установленного runtime. Исходные `src/*.ts` из upstream README в npm-поставке отсутствуют; поэтому реализация цитируется по реально доступному `lib/index.js`, а не по выдуманным исходным строкам.

[V1]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/package.json#L1-L5>
[V2]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-tools/package.json#L1-L51>
[V3]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill/package.json#L1-L34>
[D1]: <../../GLOSSARY.md>
[D2]: <../INTEGRATIONS.md#L5-L10>
[D3]: <../agents/domain.md#L5-L11>
[C1]: <https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/tools.zh.md>
[T1]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-tools/README.md#L26-L89>
[T2]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-tools/lib/types/index.d.ts#L631-L645>
[T3]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-tools/lib/index.js#L2783-L2806>
[T4]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-tools/lib/index.js#L2974-L2983>
[T5]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-tools/lib/index.js#L3040-L3080>
[S1]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill/lib/types/index.d.ts#L1-L90>
[S2]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill/lib/types/index.d.ts#L165-L264>
[S3]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill-badge/lib/index.js#L10-L50>
[S4]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill/lib/index.js#L147-L214>
[S5]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill/lib/index.js#L298-L329>
[S6]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-tool-skill/lib/index.js#L931-L1013>
[S7]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-tool-skill/lib/index.js#L866-L929>
[S8]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill-filesystem/lib/index.js#L28-L188>
[S9]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill/lib/index.js#L20-L23>
[S10]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill-filesystem/lib/index.js#L584-L615>
[S11]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill-filesystem/lib/index.js#L667-L707>
[S12]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-skill-filesystem/lib/index.js#L810-L880>
[I1]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-system-prompt/lib/types/index.d.ts#L46-L83>
[I2]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-system-prompt/lib/index.js#L244-L281>
[I3]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-agent-instructions/README.md#L28-L68>
[I4]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-agent-instructions/lib/index.js#L1406-L1444>
[P1]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-app-boot/README.md#L30-L63>
[P2]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-plugin-manager/README.md#L14-L40>
[P3]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-experimental-badge-skill-bundle/package.json#L17-L42>
[P4]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-experimental-badge-skill-bundle/cordis.patch.yml#L1-L3>
[P5]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-agent-preset-registry/README.md#L46-L99>
[P6]: </home/dmitry-vasiliev/.local/share/dsh/runtimes/0.2.1-rc.5/node_modules/@deepseek-ai/dsh-agent-preset-registry/lib/index.js#L743-L761>
