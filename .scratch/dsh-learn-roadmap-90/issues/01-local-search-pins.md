# 01: Pin the two local search parts

**What to build:** Task 46 has one independently verifiable inventory for selecting the pinned local search parts. It can identify an exact release asset without mistaking asset availability for route eligibility.

**Blocked by:** None (can start immediately).

**Status:** resolved

**Screens, state IDs, boards:** None. No UI, board details or SDK work; see [spec traceability](../spec.md#prd-screen-and-contract-traceability), lines 54–64.

## Inputs and edit boundary

- [Specification](../spec.md#implementation-decisions), D1 and D3–D4, lines 29–32, and [T1](../spec.md#testing-decisions), lines 34–40. [Task preparation](../../dsh-learn-roadmap/issues/90-local-processing-plan.md#facts-from-the-project), lines 85–118, links the exact publisher release APIs, recipes, model revision metadata and licenses.
- [Task 04 release evidence](../../../docs/research/task-04-processing-releases.md#search-qwen-weights-llamacpp-and-qdrant), lines 29–37; [technical design §12](../../dsh-learn/technical-design.md#установка-по-системам), lines 476–489 and 493–509, for platform limits, rights and measurements owned later. Read the primary metadata for the selected assets only; do not request binaries, weights or image layers.
- Expected changes: create the pin section of `docs/contracts/local-search-installation-plan.md` and record results in this ticket. Do not edit the decision section, the install contract or ticket 02. Planning budget: under 15 KB of local document excerpts plus the relevant publisher metadata, no code inputs, about 80–140 added lines across two Markdown files.

## Acceptance criteria

- [x] Record Qdrant `v1.21.0` as `vector-store`, llama.cpp `b13683` with `llama-server` and the official Qwen3-Embedding 4B `Q4_K_M` weight at the exact specified revision as `search-model`. CPU is the baseline; no substitute pins.
- [x] For each recorded asset, cite primary evidence for the exact version or revision, asset name, acquisition address, published SHA-256 or image digest, byte size when known and license. Record target platform, ABI and processor requirements where established; distinguish unknown values from zero or support. Download sizes do not state a disk or memory requirement.
- [x] The actual pin inventory distinguishes candidates, unsupported routes and gaps in evidence without promoting a published archive or image to a confirmed route. It retains the two native gaps and the absence of an evidenced compatible container pairing for these pins.
- [x] Verify T1 metadata directly in the authored pin section against independent published values; a mismatch is fixed there or recorded as unresolved evidence that cannot support an offer. Record what was checked, without asset downloads, vendor execution, or a claim of runtime or redistribution validation.

## Comments

### Сверка пинов по источникам

Сверяем [опись](../../../docs/contracts/local-search-installation-plan.md#закреплённые-артефакты), а не установщик. Независимые значения собраны из метаданных издателей до написания описи: имена, URL, хеши и размеры архивов — из API выпусков, вес — из API модели и LFS-указателя, образ — из API реестра. До добавления описи проверка её наличия ожидаемо не проходила. Сверка не запрашивает архивы, веса или слои и не запускает артефакты.

| Правило и критерий | Источник ожидаемого | Место в описи и свидетельство |
| --- | --- | --- |
| D1, критерий 1: версии, владельцы частей и CPU | [D1](../spec.md#implementation-decisions), [релиз Qdrant](https://api.github.com/repos/qdrant/qdrant/releases/tags/v1.21.0), [релиз llama.cpp](https://api.github.com/repos/ggml-org/llama.cpp/releases/tags/b13683), [карточка Qwen](https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/blob/f4602530db1d980e16da9d7d3a70294cf5c190be/README.md) | Вводный абзац: `vector-store` — `v1.21.0`, `search-model` — `b13683` и точный GGUF, отдельные сборки с ускорением не выбраны. |
| D1, T1, критерии 2 и 4: точные метаданные Qdrant | [API выпуска](https://api.github.com/repos/qdrant/qdrant/releases/tags/v1.21.0) | «Нативные архивы Qdrant»: шесть полных строк сверяются по `name`, `browser_download_url`, `digest`, `size`. GNU и musl не объединены в один архив. |
| D1, T1, критерии 2 и 4: точные метаданные `llama-server` | [API выпуска](https://api.github.com/repos/ggml-org/llama.cpp/releases/tags/b13683) | «Нативные CPU-сборки»: пять полных строк сверяются по `name`, `browser_download_url`, `digest`, `size`. |
| D1, T1, критерии 2 и 4: точные метаданные весов | [API ревизии](https://huggingface.co/api/models/Qwen/Qwen3-Embedding-4B-GGUF/revision/f4602530db1d980e16da9d7d3a70294cf5c190be?blobs=true) и [указатель](https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/raw/f4602530db1d980e16da9d7d3a70294cf5c190be/Qwen3-Embedding-4B-Q4_K_M.gguf) | «Общий файл весов Qwen»: сверены ревизия, имя, адрес с этой ревизией, размер и LFS SHA-256. Адрес загрузки не запрашивался. |
| D1, T1, критерии 2 и 4: неизменяемые адреса образов | [Метаданные Docker Hub](https://hub.docker.com/v2/repositories/qdrant/qdrant/tags/v1.21.0) | «Контейнерные кандидаты»: дайджест индекса отделён от двух адресов по дайджесту манифеста; размеры сверены с `images[].size`, размер индекса не приписан образу и наоборот. |
| D1, T1, критерий 2: цели платформ, ABI и ISA | [Рецепт Qdrant](https://github.com/qdrant/qdrant/blob/v1.21.0/.github/workflows/release-artifacts.yml#L9-L108), [рецепт llama.cpp](https://github.com/ggml-org/llama.cpp/blob/b13683/.github/workflows/release.yml), [подготовка, строки 102–106](../../dsh-learn-roadmap/issues/90-local-processing-plan.md#facts-from-the-project) | Таблицы целей и примечания сверены с рецептами: 13.3 — цель macOS ARM64, версии Ubuntu — среды сборки; флаги Windows различаются между x64 и ARM64. Обязательные инструкции, прочие версии среды и полный ABI явно не подтверждены. GGUF не выдаётся за нативную программу. |
| D3, критерии 2 и 3: размер и пригодность различаются | [D3](../spec.md#implementation-decisions), [техпроект, строки 505–509](../../dsh-learn/technical-design.md#что-ещё-проверяется) | Вводный абзац: размеры загрузки не являются требованиями, ни пик 5,3 ГБ, ни предложение 16 ГБ не становятся минимумом; неизвестное значение не равно нулю, а неизвестное обязательное значение не подтверждает пригодность. |
| D3, критерий 3: две конкретные нативные дыры | [API Qdrant](https://api.github.com/repos/qdrant/qdrant/releases/tags/v1.21.0), [API llama.cpp](https://api.github.com/repos/ggml-org/llama.cpp/releases/tags/b13683), [техпроект, строки 478–489](../../dsh-learn/technical-design.md#установка-по-системам) | По спискам релизных архивов и целям рецептов: Windows ARM64 — нет нативного Qdrant; macOS Intel — нет нативного llama.cpp. Контрпримеры в описи — Windows ARM64 CPU-архив llama.cpp и Darwin x64-архив Qdrant не образуют пары. |
| D3, критерий 3: нет подтверждённой контейнерной или смешанной пары | [Метаданные Qdrant](https://hub.docker.com/v2/repositories/qdrant/qdrant/tags/v1.21.0), [рецепт публикации llama.cpp](https://github.com/ggml-org/llama.cpp/blob/b13683/.github/workflows/docker.yml), [подготовка, строки 113–118](../../dsh-learn-roadmap/issues/90-local-processing-plan.md#facts-from-the-project) | В описи есть только Qdrant-кандидаты. `404 MANIFEST_UNKNOWN` от прежней сверки не объявлен глобальным отсутствием образа; наличие Docker не заполняет нативные дыры. |
| D3–D4, критерий 3: отказ без скрытой подмены | [D3–D4](../spec.md#implementation-decisions), [техпроект, строка 489](../../dsh-learn/technical-design.md#установка-по-системам) | «Выбор маршрута пары»: нет предложения без пары; остаётся поиск по словам, не подбираются эмуляция, собственная сборка, другая версия, модель, неодобренный образ или облако. |
| D1, D4, критерии 2 и 4: лицензии не заменяют проверку состава | [Qdrant Apache-2.0](https://github.com/qdrant/qdrant/blob/v1.21.0/LICENSE), [llama.cpp MIT](https://github.com/ggml-org/llama.cpp/blob/b13683/LICENSE), [Qwen Apache-2.0](https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/blob/f4602530db1d980e16da9d7d3a70294cf5c190be/README.md), [техпроект, строки 493–503](../../dsh-learn/technical-design.md#лицензии-частей-и-весов) | Лицензия связана с каждым издателем и версией. Учёт состава и уведомлений перед упаковкой или зеркалированием остаётся отдельной проверкой. |
| D4, T1: один вход задачи 46, план до согласия, не `ready` | [D4](../spec.md#implementation-decisions), [план интеграции](../map.md#group-integration-and-handoff), [границы продукта, строки 54–64](../spec.md#prd-screen-and-contract-traceability) | «Граница плана»: метаданные не означают разрешение, проверку байтов или готовность. Единственный документ с пинами и решением, на него ссылается [действующий контракт задачи 46](../../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing). Нет UI, исполняемого читателя или второго манифеста. |

Доказательства проверок хранятся вне Git, в `.local/task-runs/dsh-learn-roadmap-90/`: `01-expected-metadata.log`, `01-expected-recipes.log`, `01-t1-red.log`, `01-t1-check.log`, `01-install.log`, `01-check.log`.

- 2026-12-28 — Интегрирован `bc1043ee4ff362fc933b6459180d149462c28709`. Метаданные T1 сверены; `pnpm run check` на ветке тикета завершился с кодом 0. Журналы сохранены в рабочей копии DSL-90.
