# Настоящие отчёты трёх Exercism Test Runners

Дата: **24 декабря 2026 года**. Запуски программ проверки для Python, Go и TypeScript и образа SQLite. Это доказательства, а не требования: правила чтения отчёта, контейнер и исходы описывает [контракт сервера выполнения](../contracts/exercises.md#сервер-выполнения). Скрипты, решения и отчёты без правок: [опыты, Exercism](../../.scratch/experiments/README.md#exercism).

## Что запускалось

- **Компьютер:** ноутбук, Ubuntu 24.04, amd64, 24 ядра, 31 ГБ памяти, Docker Engine 29.10.2, cgroup v2.
- **Запущено:** 79 проверок, 22 пробных запуска, 28 запусков SQL, отдельные опыты с Docker ([docker-facts.txt](../../.scratch/experiments/exercism/docker-facts.txt)).
- **Повторено в тот же день из копии в репозитории:** [check_rules.py](../../.scratch/experiments/exercism/check_rules.py) применяет правила контракта ко всем 79 отчётам, расхождений нет. Контейнеры второй раз не запускались.
- **Не проверялось:** macOS, Windows и ARM.

| Язык | Образ |
| --- | --- |
| Python | `exercism/python-test-runner@sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5` |
| Go | `exercism/go-test-runner@sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565` |
| TypeScript | `exercism/typescript-test-runner@sha256:a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4` |
| SQL | `exercism/sqlite-test-runner@sha256:2ddac687c79c76a50a21c3a51ae19e418bddf0919ec74cb953f05dad3a8bc91a` |

Все четыре программы — под AGPL-3.0 (по их репозиториям на GitHub). Образов здесь нет, решения и тесты наши, заданий Exercism среди них нет.

Каждый запуск — новый контейнер: без сети, `--read-only`, `--cap-drop ALL`, `no-new-privileges`, `--ipc none`, `--ulimit msgqueue=0:0`, один процессор, 256 процессов, память без подкачки (Python 512 МиБ, Go и TypeScript 1 ГиБ), `--log-driver none`. Пользователь и настройки — как у будущих профилей: Go — 1000, кеш сборки образа только для чтения, `GODEBUG=goindex=0`; TypeScript — 65534, `NODE_OPTIONS=--max-old-space-size=4096`; Python — 65534. Случаи с `-empty-cache`, `-no-option` и `-module-index` сняты с другой настройкой для сравнения. `/solution`, `/output` и `/tmp` — `tmpfs` с `size` и `nr_inodes`. Файлы входят потоком `tar`, отчёт выходит потоком до остановки. Предел времени: Python 15 с, TypeScript 40 с, Go 20 с. После запуска контейнер удалён.

Четыре теста по порядку: открытый, закрытый, закрытый, открытый. В Go открытые и закрытые подтесты стоят в разных функциях, CODE-41. В каталоге случая лежат решение, `results.json` без правок, `run.json` и конец журнала. `results-before-kill.txt` — что лежало в файле отчёта перед остановкой по времени.

## Выводы

1. **Ошибка сборки.** Python и Go — версия 3, TypeScript — версия 1. Поле `tests`: у Python пустой список, у Go `null` при ошибке сборки и пустой список в остальных случаях, у TypeScript его нет.
2. **Версия 1 у TypeScript** бывает и без вины решения: нет файла теста, сборщику не хватило памяти.
3. **Функция не объявлена.** Go — ошибка сборки, названы только строки теста. Python — ошибка загрузки, названы оба файла. TypeScript проверяет типы без файлов тестов: сборка проходит, каждый тест — `fail` с `TypeError: … is not a function`.
4. **Исключение в тесте** у всех трёх — `fail`. Python: сообщение начинается с имени исключения, проверка теста — `AssertionError`. TypeScript: проверка теста — `Error:` с раскрашенным `expect(`, исключение — имя ошибки и строка `at … probe.ts:2:25`.
5. **Паника в Go** обрывает процесс: следующих тестов в отчёте нет. Текста паники в сообщении теста чаще нет, если тест не первый в своей группе (3 запуска из 3). `taskIdsEnabled` добавляет только невыполненные тесты верхнего уровня, подтесты пропадают.
6. **Исключение при загрузке решения** — `error`. Python и TypeScript не называют в сообщении ни одного файла.
7. **Нехватка памяти.** Docker ставит `OOMKilled`, даже если убит не главный процесс. При этом отчёт может быть верного вида: Go — `fail`, сборка Go и TypeScript — `error`. Node останавливается на своём пределе раньше контейнера, `OOMKilled` нет. С `NODE_OPTIONS=--max-old-space-size` больше памяти контейнера признак появляется.
8. **Предел времени.** У Python и Go файла нет, у TypeScript файл уже есть и негоден.
9. **Решение завершило процесс.** `sys.exit` — `fail` с `SystemExit`, `os.Exit(3)` — тест `error` без текста, `os._exit` — файла нет, `process.exit` — файл из одного перевода строки.
10. **Вывод решения.** Поля `output` у Python и Go нет. Go кладёт вывод в `message` непройденного теста, туда же попадает отложенный вывод других тестов. TypeScript теряет обычный вывод, а в `output` кладёт только тот, который не смог привязать к тесту: ввод закрытых тестов пришёл в открытый.
11. **Пути.** Python заменяет `/` точкой: `.solution.probe.py`. TypeScript пишет `<solution><solution>probe.ts:2:25`, Go — `./probe.go:4:14`.
12. **Код завершения** контейнера с верным отчётом всегда 0, даже у проваленных тестов.
13. **Время.** Go с кешем образа — 3–7 с, с пустым — 27 с, в первой серии 17–39 с. TypeScript — 4–17 с, Python — около 2 с. Память: Go 143 МиБ, с пустым кешем до 394 МиБ, TypeScript до 532 МиБ, Python до 47 МиБ.
14. **Место.** TypeScript копирует в `/output` 61 МиБ и 4541 файл. Go с кешем образа пишет в `/tmp` 44 КиБ, с пустым — 62 МиБ и до 1362 файлов. Всё это входит в предел памяти.
15. **Кеш Go только для чтения.** Без `GODEBUG=goindex=0` сборка не идёт, если файлы старше двух секунд: Go пишет в кеш указатель модуля. Верное решение получает `error` (`go/correct-module-index`).
16. **`/dev/shm`.** Даже при корне только для чтения каталог доступен на запись: 64 МиБ вне `size` и `nr_inodes`. `--shm-size 0` его не закрывает, `--ipc none` убирает. `/dev/mqueue` остаётся, очереди закрывает `--ulimit msgqueue=0:0`. Со всеми тремя программами обе настройки работают.
17. **Пробный запуск.** [trial.py](../../.scratch/experiments/exercism/trial.py), 22 запуска, отчёты в [trial](../../.scratch/experiments/exercism/trial): сборка и программа различаются по метке в потоке ошибок. TypeScript, проверено отдельно: в `/solution` сборка не находит настроек и библиотек; без `--disable-warning=ExperimentalWarning` верный запуск печатает предупреждение; без `NODE_OPTIONS` программа, заполнившая память, заканчивается ошибкой выполнения с кодом 139, а не пределом памяти.
18. **SQL.** [sql.py](../../.scratch/experiments/exercism/sql.py), SQLite 3.53.4, образ только для amd64. Три запроса через программу проверки (верный — `pass`, неверный — `fail`, с ошибкой — `error`) и двенадцать напрямую. [sql_types.py](../../.scratch/experiments/exercism/sql_types.py): столбцы пустого результата, классы значений и второе выражение, ещё тринадцать запросов. Отчёты в [sql](../../.scratch/experiments/exercism/sql).

## Все запуски

«Код» — код завершения программы проверки.

| Случай | Отчёт | Тесты | Код | Нехватка памяти | Секунды |
| --- | --- | --- | --- | --- | --- |
| [`python/correct`](../../.scratch/experiments/exercism/python/correct) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 2.3 |
| [`python/deferred-output-wrong`](../../.scratch/experiments/exercism/python/deferred-output-wrong) | версия 3, `fail` | pass, pass, fail, fail | 0 | нет | 1.8 |
| [`python/exception-all-tests`](../../.scratch/experiments/exercism/python/exception-all-tests) | версия 3, `fail` | fail, fail, fail, fail | 0 | нет | 1.7 |
| [`python/exception-one-test`](../../.scratch/experiments/exercism/python/exception-one-test) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 1.7 |
| [`python/exit-one-test`](../../.scratch/experiments/exercism/python/exit-one-test) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 1.6 |
| [`python/hard-exit`](../../.scratch/experiments/exercism/python/hard-exit) | нет файла | — | 3 | нет | 1.5 |
| [`python/hidden-output`](../../.scratch/experiments/exercism/python/hidden-output) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 1.8 |
| [`python/hidden-output-wrong`](../../.scratch/experiments/exercism/python/hidden-output-wrong) | версия 3, `fail` | fail, pass, pass, pass | 0 | нет | 1.9 |
| [`python/import-exception`](../../.scratch/experiments/exercism/python/import-exception) | версия 3, `error` | — | 0 | нет | 1.8 |
| [`python/long-output`](../../.scratch/experiments/exercism/python/long-output) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 1.6 |
| [`python/low-memory`](../../.scratch/experiments/exercism/python/low-memory) | нет файла | — | 137 | да | 1.1 |
| [`python/memory-limit`](../../.scratch/experiments/exercism/python/memory-limit) | нет файла | — | 137 | да | 2.9 |
| [`python/missing-function`](../../.scratch/experiments/exercism/python/missing-function) | версия 3, `error` | — | 0 | нет | 1.7 |
| [`python/recursion`](../../.scratch/experiments/exercism/python/recursion) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 1.6 |
| [`python/shared-state-wrong`](../../.scratch/experiments/exercism/python/shared-state-wrong) | версия 3, `fail` | pass, pass, fail, fail | 0 | нет | 1.5 |
| [`python/solution-assert`](../../.scratch/experiments/exercism/python/solution-assert) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 1.7 |
| [`python/syntax-error`](../../.scratch/experiments/exercism/python/syntax-error) | версия 3, `error` | — | 0 | нет | 1.9 |
| [`python/tests-broken`](../../.scratch/experiments/exercism/python/tests-broken) | версия 3, `error` | — | 0 | нет | 1.9 |
| [`python/tests-missing`](../../.scratch/experiments/exercism/python/tests-missing) | версия 3, `error` | — | 0 | нет | 1.6 |
| [`python/time-limit`](../../.scratch/experiments/exercism/python/time-limit) | нет файла | — | остановлена | нет | 15.2 |
| [`python/wrong`](../../.scratch/experiments/exercism/python/wrong) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 1.8 |
| [`go/both-files-error`](../../.scratch/experiments/exercism/go/both-files-error) | версия 3, `error` | — | 0 | нет | 2.7 |
| [`go/correct`](../../.scratch/experiments/exercism/go/correct) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 3.3 |
| [`go/correct-empty-cache`](../../.scratch/experiments/exercism/go/correct-empty-cache) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 26.9 |
| [`go/correct-module-index`](../../.scratch/experiments/exercism/go/correct-module-index) | версия 3, `error` | — | 0 | нет | 0.4 |
| [`go/deferred-output`](../../.scratch/experiments/exercism/go/deferred-output) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 3.2 |
| [`go/deferred-output-wrong`](../../.scratch/experiments/exercism/go/deferred-output-wrong) | версия 3, `fail` | pass, pass, fail, fail | 0 | нет | 6.8 |
| [`go/exception-all-tests`](../../.scratch/experiments/exercism/go/exception-all-tests) | версия 3, `fail` | fail | 0 | нет | 5.3 |
| [`go/exception-all-tests-2`](../../.scratch/experiments/exercism/go/exception-all-tests-2) | версия 3, `fail` | fail | 0 | нет | 6.5 |
| [`go/exception-last-test`](../../.scratch/experiments/exercism/go/exception-last-test) | версия 3, `fail` | pass, pass, pass, fail | 0 | нет | 6.1 |
| [`go/exception-one-test`](../../.scratch/experiments/exercism/go/exception-one-test) | версия 3, `fail` | pass, fail | 0 | нет | 5.0 |
| [`go/exception-one-test-2`](../../.scratch/experiments/exercism/go/exception-one-test-2) | версия 3, `fail` | pass, fail | 0 | нет | 6.4 |
| [`go/exception-one-test-3`](../../.scratch/experiments/exercism/go/exception-one-test-3) | версия 3, `fail` | pass, fail | 0 | нет | 6.6 |
| [`go/exception-one-test-empty-cache`](../../.scratch/experiments/exercism/go/exception-one-test-empty-cache) | версия 3, `fail` | pass, fail | 0 | нет | 27.0 |
| [`go/exception-one-test-taskids`](../../.scratch/experiments/exercism/go/exception-one-test-taskids) | версия 3, `fail` | pass, fail, error | 0 | нет | 6.7 |
| [`go/exit-one-test`](../../.scratch/experiments/exercism/go/exit-one-test) | версия 3, `fail` | pass, error | 0 | нет | 5.2 |
| [`go/exit-zero`](../../.scratch/experiments/exercism/go/exit-zero) | версия 3, `fail` | pass, fail | 0 | нет | 5.4 |
| [`go/hidden-output`](../../.scratch/experiments/exercism/go/hidden-output) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 2.8 |
| [`go/hidden-output-wrong`](../../.scratch/experiments/exercism/go/hidden-output-wrong) | версия 3, `fail` | fail, pass, pass, pass | 0 | нет | 5.2 |
| [`go/long-output`](../../.scratch/experiments/exercism/go/long-output) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 3.6 |
| [`go/low-memory`](../../.scratch/experiments/exercism/go/low-memory) | версия 3, `error` | — | 0 | да | 3.9 |
| [`go/low-memory-empty-cache`](../../.scratch/experiments/exercism/go/low-memory-empty-cache) | версия 3, `error` | — | 0 | да | 15.2 |
| [`go/memory-limit`](../../.scratch/experiments/exercism/go/memory-limit) | версия 3, `fail` | pass, error | 0 | да | 6.4 |
| [`go/missing-function`](../../.scratch/experiments/exercism/go/missing-function) | версия 3, `error` | — | 0 | нет | 4.8 |
| [`go/package-init-panic`](../../.scratch/experiments/exercism/go/package-init-panic) | версия 3, `error` | — | 0 | нет | 4.8 |
| [`go/recursion`](../../.scratch/experiments/exercism/go/recursion) | версия 3, `fail` | pass, error | 0 | да | 6.6 |
| [`go/stderr-output-wrong`](../../.scratch/experiments/exercism/go/stderr-output-wrong) | версия 3, `fail` | fail, pass, pass, pass | 0 | нет | 6.5 |
| [`go/syntax-error`](../../.scratch/experiments/exercism/go/syntax-error) | версия 3, `error` | — | 0 | нет | 2.8 |
| [`go/tests-broken`](../../.scratch/experiments/exercism/go/tests-broken) | версия 3, `error` | — | 0 | нет | 5.6 |
| [`go/tests-missing`](../../.scratch/experiments/exercism/go/tests-missing) | версия 3, `error` | — | 0 | нет | 0.4 |
| [`go/time-limit`](../../.scratch/experiments/exercism/go/time-limit) | нет файла | — | остановлена | нет | 20.2 |
| [`go/type-error`](../../.scratch/experiments/exercism/go/type-error) | версия 3, `error` | — | 0 | нет | 2.6 |
| [`go/wrong`](../../.scratch/experiments/exercism/go/wrong) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 5.4 |
| [`go/wrong-signature`](../../.scratch/experiments/exercism/go/wrong-signature) | версия 3, `error` | — | 0 | нет | 5.0 |
| [`typescript/both-files-error`](../../.scratch/experiments/exercism/typescript/both-files-error) | версия 1, `error` | — | 0 | нет | 3.5 |
| [`typescript/correct`](../../.scratch/experiments/exercism/typescript/correct) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 8.9 |
| [`typescript/deferred-output`](../../.scratch/experiments/exercism/typescript/deferred-output) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 8.6 |
| [`typescript/deferred-output-wrong`](../../.scratch/experiments/exercism/typescript/deferred-output-wrong) | версия 3, `fail` | fail, pass, pass, pass | 0 | нет | 7.4 |
| [`typescript/exception-all-tests`](../../.scratch/experiments/exercism/typescript/exception-all-tests) | версия 3, `fail` | fail, fail, fail, fail | 0 | нет | 10.7 |
| [`typescript/exception-native`](../../.scratch/experiments/exercism/typescript/exception-native) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 10.9 |
| [`typescript/exception-one-test`](../../.scratch/experiments/exercism/typescript/exception-one-test) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 10.7 |
| [`typescript/exit-one-test`](../../.scratch/experiments/exercism/typescript/exit-one-test) | не JSON, 1 байт | — | 3 | нет | 10.6 |
| [`typescript/hidden-output`](../../.scratch/experiments/exercism/typescript/hidden-output) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 12.2 |
| [`typescript/hidden-output-wrong`](../../.scratch/experiments/exercism/typescript/hidden-output-wrong) | версия 3, `fail` | fail, pass, pass, pass | 0 | нет | 9.3 |
| [`typescript/import-exception`](../../.scratch/experiments/exercism/typescript/import-exception) | версия 3, `error` | — | 0 | нет | 9.8 |
| [`typescript/long-output`](../../.scratch/experiments/exercism/typescript/long-output) | версия 3, `pass` | pass, pass, pass, pass | 0 | нет | 10.0 |
| [`typescript/low-memory`](../../.scratch/experiments/exercism/typescript/low-memory) | нет файла | — | 137 | да | 3.0 |
| [`typescript/memory-heap`](../../.scratch/experiments/exercism/typescript/memory-heap) | не JSON, 1 байт | — | 137 | да | 11.0 |
| [`typescript/memory-heap-no-option`](../../.scratch/experiments/exercism/typescript/memory-heap-no-option) | не JSON, 1 байт | — | 0 | нет | 16.7 |
| [`typescript/memory-limit`](../../.scratch/experiments/exercism/typescript/memory-limit) | не JSON, 1 байт | — | 137 | да | 14.2 |
| [`typescript/missing-function`](../../.scratch/experiments/exercism/typescript/missing-function) | версия 3, `fail` | fail, fail, fail, fail | 0 | нет | 8.1 |
| [`typescript/recursion`](../../.scratch/experiments/exercism/typescript/recursion) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 11.2 |
| [`typescript/syntax-error`](../../.scratch/experiments/exercism/typescript/syntax-error) | версия 1, `error` | — | 0 | нет | 3.6 |
| [`typescript/tests-broken`](../../.scratch/experiments/exercism/typescript/tests-broken) | версия 3, `fail` | fail, pass, pass, pass | 0 | нет | 13.3 |
| [`typescript/tests-missing`](../../.scratch/experiments/exercism/typescript/tests-missing) | версия 1, `error` | — | 0 | нет | 0.6 |
| [`typescript/time-limit`](../../.scratch/experiments/exercism/typescript/time-limit) | нет файла | — | остановлена | нет | 40.2 |
| [`typescript/type-error`](../../.scratch/experiments/exercism/typescript/type-error) | версия 1, `error` | — | 0 | нет | 3.7 |
| [`typescript/wrong`](../../.scratch/experiments/exercism/typescript/wrong) | версия 3, `fail` | pass, fail, pass, pass | 0 | нет | 8.5 |
| [`typescript/wrong-signature`](../../.scratch/experiments/exercism/typescript/wrong-signature) | версия 3, `fail` | pass, fail, fail, fail | 0 | нет | 8.8 |
