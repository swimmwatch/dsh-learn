# План установки локального поиска по смыслу

## Закреплённые артефакты

Это вход задачи 46 для двух частей локальной среды обработки материалов: `vector-store` — Qdrant `v1.21.0`, `search-model` — `llama-server` из llama.cpp `b13683` **вместе** с официальным файлом Qwen3-Embedding-4B `Q4_K_M` указанной ниже ревизии. Базовый путь — CPU; отдельные сборки с ускорением не выбираются этой описью.

Строки описи — **кандидаты**, а не разрешение предложить установку. Контрольные суммы, дайджесты и размеры взяты из метаданных издателей; содержимое архивов, слоёв образов и весов не скачивали и не проверяли. Размер загрузки не равен занимаемому месту, необходимому свободному месту или минимуму оперативной памяти. Точные пороги памяти и диска, требования к совместному запуску и сведения о машине остаются в задаче 46; ни наблюдавшийся пик 5,3 ГБ, ни предложение 16 ГБ не задают минимум. Неизвестное значение не равно нулю и не подтверждает совместимость. Недоступный точный артефакт, известное несоответствие требованиям и отсутствие обязательного факта — разные основания не использовать соответствующий кандидат.

### `vector-store`: нативные архивы Qdrant

Версия всех строк — `v1.21.0`. Имена, адреса, SHA-256 и размеры архивов — из [API выпуска Qdrant][qdrant-release]. Целевые платформы и ABI — из [рецепта выпуска][qdrant-recipe] и имён опубликованных файлов. Лицензия Qdrant — [Apache-2.0][qdrant-license].

| Целевая система и ABI | Архив и адрес загрузки | SHA-256 | Байт |
| --- | --- | --- | ---: |
| Linux x64, GNU | [qdrant-x86_64-unknown-linux-gnu.tar.gz](https://github.com/qdrant/qdrant/releases/download/v1.21.0/qdrant-x86_64-unknown-linux-gnu.tar.gz) | `77c84ab3fea38257456df2da6a3d5e0579d4d710310df3fbd2137ff671ec7438` | 36010553 |
| Linux x64, musl | [qdrant-x86_64-unknown-linux-musl.tar.gz](https://github.com/qdrant/qdrant/releases/download/v1.21.0/qdrant-x86_64-unknown-linux-musl.tar.gz) | `3d31e85e54cf6e461680dafdbe7d45ac6e16635ba6e7fa721e1b65c707d03e69` | 36129447 |
| Linux ARM64, musl | [qdrant-aarch64-unknown-linux-musl.tar.gz](https://github.com/qdrant/qdrant/releases/download/v1.21.0/qdrant-aarch64-unknown-linux-musl.tar.gz) | `dbd156b5242d99c132e29bf51d23fa54e2aa6dc6cb8efdb3d203703a201a1556` | 33154785 |
| macOS Intel x64, Darwin | [qdrant-x86_64-apple-darwin.tar.gz](https://github.com/qdrant/qdrant/releases/download/v1.21.0/qdrant-x86_64-apple-darwin.tar.gz) | `d76176e76870bcaac26305c618dcd5fa8949e88f0961c518127f75337be8dd46` | 34057266 |
| macOS Apple Silicon ARM64, Darwin | [qdrant-aarch64-apple-darwin.tar.gz](https://github.com/qdrant/qdrant/releases/download/v1.21.0/qdrant-aarch64-apple-darwin.tar.gz) | `42fa18e85665494fa2df53581f7ef109a3a80b09ff3442e635ca7968cf1ee7b7` | 30626354 |
| Windows x64, MSVC | [qdrant-x86_64-pc-windows-msvc.zip](https://github.com/qdrant/qdrant/releases/download/v1.21.0/qdrant-x86_64-pc-windows-msvc.zip) | `204f52da70a6dc6b2efb8e28566a622c5cc5dad8b869578543d6c03c3677446a` | 32905601 |

Минимальные версии ОС и системных библиотек, точный набор обязательных инструкций процессора (ISA) и требования к памяти для этих архивов не установлены. Цель `musl` сама по себе не подтверждает независимость от библиотек машины. Для Windows ARM64 в этом выпуске нативного архива Qdrant нет: API публикует только Windows x64, а рецепт не содержит цели Windows ARM64.

### `search-model`: нативные CPU-сборки `llama-server`

Версия всех строк — `b13683`. Имена, адреса, SHA-256 и размеры архивов — из [API выпуска llama.cpp][llama-release]. Целевые платформы и параметры сборки — из рецепта выпуска для [Ubuntu][llama-ubuntu], [Windows][llama-windows] и [macOS][llama-macos]. Лицензия llama.cpp — [MIT][llama-license].

| Целевая система | Архив и адрес загрузки | SHA-256 | Байт |
| --- | --- | --- | ---: |
| Linux x64 (сборка Ubuntu) | [llama-b13683-bin-ubuntu-x64.tar.gz](https://github.com/ggml-org/llama.cpp/releases/download/b13683/llama-b13683-bin-ubuntu-x64.tar.gz) | `1281913e3e54566a8bb2f2bea9303f9554cabe8139c88d84626abd00757f29c3` | 24819461 |
| Linux ARM64 (сборка Ubuntu) | [llama-b13683-bin-ubuntu-arm64.tar.gz](https://github.com/ggml-org/llama.cpp/releases/download/b13683/llama-b13683-bin-ubuntu-arm64.tar.gz) | `b9768e6ac16a0f17f7b621adf5b72efed982f418899bc028c54b32876487b24a` | 20251875 |
| Windows x64 | [llama-b13683-bin-win-cpu-x64.zip](https://github.com/ggml-org/llama.cpp/releases/download/b13683/llama-b13683-bin-win-cpu-x64.zip) | `ccda6033fdd95d62093ff3239e4ffc5edaf4eb08691e7457c2bc840f85c8e545` | 27768909 |
| Windows ARM64 | [llama-b13683-bin-win-cpu-arm64.zip](https://github.com/ggml-org/llama.cpp/releases/download/b13683/llama-b13683-bin-win-cpu-arm64.zip) | `f52109f7e04fd0962d268ccb76f38db30ddef78eb04a88431d1bdb761b329b98` | 15593176 |
| macOS Apple Silicon ARM64 (Darwin, цель развёртывания 13.3) | [llama-b13683-bin-macos-arm64.tar.gz](https://github.com/ggml-org/llama.cpp/releases/download/b13683/llama-b13683-bin-macos-arm64.tar.gz) | `6883f442716abeedd0aedb4cf896a27d2ac20d01a5c0b2acd3bfa02104e240c7` | 17906451 |

- **Linux:** рецепт использует раннеры `ubuntu-22.04` (x64) и `ubuntu-24.04-arm` (ARM64). Для обеих целей `GGML_NATIVE=OFF`, `GGML_BACKEND_DL=ON`, `GGML_CPU_ALL_VARIANTS=ON`. Версия системы раннера не задаёт минимальную версию дистрибутива или glibc и не доказывает совместимость с musl.
- **Windows:** рецепт использует LLVM с окружением MSVC. Для обеих целей `GGML_NATIVE=OFF`, `GGML_BACKEND_DL=ON`; `GGML_CPU_ALL_VARIANTS=ON` для x64 и `OFF` для ARM64. Это параметры сборки, не точное требование к версии ABI, библиотекам или ОС.
- **macOS:** `CMAKE_OSX_DEPLOYMENT_TARGET=13.3` — опубликованная цель сборки ARM64, а не проверка работы на macOS 13.3. Для macOS Intel нативного архива llama.cpp в `b13683` нет: API и рецепт содержат только цель ARM64 для macOS.

Обязательный ISA для каждого архива, полный набор требований к ABI и библиотекам среды выполнения и минимум памяти не подтверждены. Имя `cpu` и параметры сборки не подтверждают запуск на любом процессоре соответствующей архитектуры.

### `search-model`: общий файл весов Qwen

Издатель и репозиторий: `Qwen/Qwen3-Embedding-4B-GGUF`. Ревизия `f4602530db1d980e16da9d7d3a70294cf5c190be`. [API модели][qwen-metadata] и [LFS-указатель][qwen-pointer] подтверждают файл, размер и SHA-256. В [карточке этой ревизии][qwen-card] указана лицензия Apache-2.0 и описан режим эмбеддингов `llama-server`.

| Файл и точный адрес загрузки | LFS SHA-256 | Байт |
| --- | --- | ---: |
| [Qwen3-Embedding-4B-Q4_K_M.gguf](https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/resolve/f4602530db1d980e16da9d7d3a70294cf5c190be/Qwen3-Embedding-4B-Q4_K_M.gguf) | `2b0cf8f17b4c723c27303015383c27ec4bf2d8314bb677d05e920dd70bb0f16b` | 2496703776 |

GGUF — данные модели, не платформенный исполняемый файл: отдельная цель ОС, архитектура, ABI и ISA к файлу весов не применяются. Требования определяются совместимым `llama-server` и работой с этой моделью; размер файла не задаёт расход памяти.

### Контейнерные кандидаты `vector-store`

[Метаданные Docker Hub][qdrant-registry] для `docker.io/qdrant/qdrant:v1.21.0` публикуют дайджест индекса `sha256:2cbc4543e574deb7df55e41eea0acfe577765ed5c3eebd850e9b6000466aeb23` и два платформенных манифеста. Размер индекса не установлен; `images[].size` ниже — опубликованный размер соответствующего образа, не размер его манифеста и не объём установки. Адреса по дайджесту манифеста не зависят от перемещения тега. Лицензия исходного Qdrant — [Apache-2.0][qdrant-license]; лицензии компонентов образа отдельно не проверены.

| Цель образа | Адрес получения по дайджесту манифеста | Размер образа, байт |
| --- | --- | ---: |
| `linux/amd64` | `docker.io/qdrant/qdrant@sha256:0aac489847fb389eb8577cab31db64958ccac6a619f3d5946fbd2afaf16ff68b` | 75118794 |
| `linux/arm64` | `docker.io/qdrant/qdrant@sha256:5de7dd6626c73262ec30811e4db537750a1842e23db9207d2373b4f2bfd5a2ae` | 73448062 |

Платформа манифеста — цель внутри контейнера, не подтверждение совместимости машины. Требования образов к ABI, ISA, памяти и диску не установлены. [Рецепт публикации llama.cpp][llama-docker] не подтверждает опубликованный образ для `b13683`; [при подготовке задачи][task-preparation] запросы манифестов `server-b13683` и `full-b13683` вернули `404 MANIFEST_UNKNOWN`. Это пробел в свидетельствах, не утверждение об отсутствии образов везде. Совместимая контейнерная пара для этих версий не подтверждена, в том числе смешанная пара из нативного архива и образа.

### Границы подтверждения

**Windows ARM64** без нативного Qdrant и **macOS Intel** без нативного `llama-server` не имеют нативной пары. Наличие Docker и отдельного образа Qdrant не даёт предложения установки на этих системах. Не заменяем отсутствующий артефакт эмуляцией, собственной сборкой, старым выпуском, другой моделью, неодобренным образом или облачной услугой. Если пары нет, остаётся поиск по словам.

Предпочтительно получать точный артефакт с исходного адреса после согласия, затем работать офлайн. Лицензии издателей не заменяют учёт вложенных зависимостей, лицензий и уведомлений перед упаковкой или зеркалированием; при распространении соблюдаются применимые условия Apache-2.0 § 4 и MIT. Пригодность плана не означает согласие, разрешение на загрузку или `ready`: получение, проверка байтов, установка, жизненный цикл и фактическая готовность обеих частей остаются в [контракте задачи 46](creation-materials.md#learn_environment_changeinstall-processing).

[qdrant-release]: https://api.github.com/repos/qdrant/qdrant/releases/tags/v1.21.0
[qdrant-recipe]: https://github.com/qdrant/qdrant/blob/v1.21.0/.github/workflows/release-artifacts.yml#L9-L108
[qdrant-license]: https://github.com/qdrant/qdrant/blob/v1.21.0/LICENSE
[qdrant-registry]: https://hub.docker.com/v2/repositories/qdrant/qdrant/tags/v1.21.0
[llama-release]: https://api.github.com/repos/ggml-org/llama.cpp/releases/tags/b13683
[llama-ubuntu]: https://github.com/ggml-org/llama.cpp/blob/b13683/.github/workflows/release.yml#L164-L237
[llama-windows]: https://github.com/ggml-org/llama.cpp/blob/b13683/.github/workflows/release.yml#L869-L932
[llama-macos]: https://github.com/ggml-org/llama.cpp/blob/b13683/.github/workflows/release.yml#L97-L148
[llama-license]: https://github.com/ggml-org/llama.cpp/blob/b13683/LICENSE
[llama-docker]: https://github.com/ggml-org/llama.cpp/blob/b13683/.github/workflows/docker.yml
[qwen-metadata]: https://huggingface.co/api/models/Qwen/Qwen3-Embedding-4B-GGUF/revision/f4602530db1d980e16da9d7d3a70294cf5c190be?blobs=true
[qwen-pointer]: https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/raw/f4602530db1d980e16da9d7d3a70294cf5c190be/Qwen3-Embedding-4B-Q4_K_M.gguf
[qwen-card]: https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF/blob/f4602530db1d980e16da9d7d3a70294cf5c190be/README.md
[task-preparation]: ../../.scratch/dsh-learn-roadmap/issues/90-local-processing-plan.md#facts-from-the-project
