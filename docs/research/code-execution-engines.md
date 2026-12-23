# Движки выполнения кода для заданий с детерминированной проверкой

Дата проверки: **2026-11-11**. Исследование первичных документов и исходников; стенды не запускались.
Это исследовательская записка, не ADR и не утверждение новых требований продукта.
Термины и ограничения взяты из [глоссария](../../GLOSSARY.md).

## Краткий вывод

**Выбор для dsh-learn — небольшой runner поверх Docker Engine: готовый образ с нужным языком и зависимостями, новое временное окружение на каждый запуск проверки.** Собственная часть управляет жизненным циклом и результатом; изоляцию обеспечивает готовый контейнерный runtime, не самописная песочница.

Основание выбора — персональная практика и отсутствие подтверждённой потребности в распределённом grading-сервисе. Для начального варианта предполагается небольшая нагрузка; число пользователей, точные языки и требования публичного сервиса не заданы. Это архитектурная рекомендация, а не уже реализованная возможность.

- **INGInious backend** — ближайшая готовая альтернатива, если понадобятся распределённые агенты и его модель grading/student containers. Сейчас Python/ZeroMQ, Task-контракт и собственная модель окружений добавляют интеграцию, которую простой Docker lifecycle не требует. [I2], [I7], [I11]
- **Judge0** выбирать вместо него для преимущественно алгоритмических задач «ввод → вывод», когда важен готовый многоязычный API с очередью. **Piston** проще как execution API, но не даёт готовую проверку заданий. [J1], [P1]
- **Jobe** — отдельный кандидат для коротких шаблонных заданий с общим набором установленных языков; Moodle ему не обязателен. [B1]
- **Gradescope, PrairieLearn и Exercism** подтверждают полезность подготовленных образов, отдельных запусков и структурированных результатов. Их платформы целиком переносить не нужно. [G1], [L1], [E1], [E2]

Для недоверенного кода рекомендован отдельный Linux-узел выполнения без секретов DSH и дополнительная sandbox-граница, например gVisor. Совместимость выбранных образов с ней ещё нужно проверить; обычный `docker run --rm` не является достаточной политикой безопасности. [S1], [S7], [S8]

## Рамка сравнения

Задание с детерминированной проверкой проверяется формальными правилами или тестами, а не смысловым суждением AI-преподавателя.
AI-преподаватель объясняет результат, но не выставляет формальную оценку ученику.
Технический сбой проверки не считается израсходованной попыткой; ошибка теста и недоступность runner должны различаться.
Многофайловые проекты, unit tests и разные зависимости — **гипотеза широкой практики**, не уже утверждённые требования dsh-learn.
Под «своим runner» ниже понимается небольшой модуль управления выполнением готового задания, а не новая LMS (система управления обучением), редактор или система управления курсом.
OCI (Open Container Initiative) задаёт спецификации образов и запуска контейнеров; наличие Docker-образа само по себе не обещает воспроизводимость или достаточную изоляцию.
Сравниваются самостоятельные engines и платформы: единый список не делает их взаимозаменяемыми.

## Сравнительная таблица

| Вариант | Уровень / интеграция | Несколько файлов и тесты | Образы / зависимости | Цена адаптации и граница |
| --- | --- | --- | --- | --- |
| Узкий runner поверх Docker Engine | Выбранный подход; небольшой интеграционный модуль | Файлы + проверяющая программа (harness) под нужный тип задания | Разрешённые профили образов по digest; пакеты подготовлены заранее | Нужно реализовать lifecycle, лимиты, очистку и ошибки; своя распределённая очередь не предлагается |
| Judge0 CE | Execution engine, REST, очередь, token/callback | ZIP additional_files; специальный multi-file режим; тестовый harness свой | Глобальная compiler/worker среда, не image на каждый запрос | Хорош для API выполнения; project/test-report контракт добавляется [J1], [J2] |
| Piston | Execution engine, REST execute/runtimes | files[]; сборка зависит от runtime; harness свой | Установленные runtime packages и версии; не image на запрос | Проще API, но меньше готовой orchestration; hosted доступ ограничен [P1] |
| DOMjudge | Contest platform + judgehosts, Contest API | Несколько исходников, custom compile/run/compare | Зависимости в judgehost/chroot; не образ задания | Избыточен без конкурса, полезен как reference judging pipeline [D1], [D2] |
| CodeRunner / Jobe | Moodle question type / отдельный REST engine | Шаблоны, tests, attachments/support files; Jobe file_list | Установленные языки/пакеты, JobeInABox для deployment | Moodle необязателен для standalone Jobe; простой ограниченный кандидат [C1], [B1] |
| PrairieLearn | Assessment platform, external Docker grading | Несколько submitted/test/course files; unittest grader и custom scripts | Подготовленные public custom images; поддерживаемые registries | Гибкий grading-контракт, но не общий standalone execute API [L1], [L2] |
| Exercism tooling | Учебная платформа / независимые track runners | Solution directory + test suite → results.json | Собственный образ на track, пакеты включаются при сборке | Полезный стандарт результата; orchestration отдельно [E1], [E2] |
| INGInious backend | Отделимый backend + agents, Python/ZeroMQ | Files/archives и произвольный run/test script | Совместимые grading images с labels/API; не любой OCI image | Ближайшая готовая альтернатива при необходимости распределённой проверки [I1], [I2] |
| Gradescope | Hosted assessment platform | Свой autograder, файлы решения, структурированный результат | Образ готовится заранее; новый экземпляр на submission | Прямой аналог выбранной схемы, не готовый встраиваемый локальный engine [G1], [G2] |

## INGInious: отделимый backend, а не обязательная LMS

README разделяет backend исполнения и frontend; документация допускает новый frontend на backend-классах. [I1], [I3]
В v0.10.0 Python Client поддерживает new_job, kill_job, callback и сведения об очереди через ZeroMQ. [I2]
Следовательно, интеграция без штатного учебного интерфейса реальна; готового standalone универсального REST execute API этим не доказано.
Документированный REST с bearer token имеет маршруты courses/tasks/submissions и относится к frontend. [I4]
Входами могут быть поля, файлы и архивы; run script выполняет компиляцию, запуск и проверки, а не только сравнение stdout. [I5]
Grading/student containers разделены; результат включает grade, problems/tests и служебные данные. [I2], [I5]
**Оговорка taskless:** new_job без course/task передаёт environment_parameters={} и не берёт их произвольно из job_info. [I2]
Поэтому per-task limits/run_cmd требуют Task-контракта либо проверенного bridge; нельзя обещать raw job API с любыми параметрами.
Образ должен соответствовать container API и иметь org.inginious.grading.name; Docker agent v0.10.0 требует agent_version=4. [I6], [I7]
Агент сканирует локальные images и для одинакового имени выбирает самый новый по Created, а не принимает digest на каждое задание. [I7]
Backend допускает разные image IDs под одним alias на разных agents с предупреждением; одинаковое имя не гарантирует одинаковую среду. [I11]
Значит, воспроизводимость требует уникальных неизменяемых alias, проверенного набора образов и отдельной политики закрепления digest.
Пакеты можно включить в grading image, но примеры latest/нефиксированных package installs не являются lock-контрактом. [I6]
Полная установка включает Linux, Python, Docker/Podman и MongoDB; сам Backend хранит очередь и running jobs в памяти, не даёт здесь durable recovery. [I8], [I11]
Встроенная проверенная совместимость gVisor/runsc не установлена: наличие параметра runtime не равно поддержке конкретной песочницы; autodetect перечисляет runc/crun/nvidia. [I12]
Релиз **v0.10.0 от 2026-10-30** содержит taskless jobs, обновления environments и исправления API/hash; это конкретный признак сопровождения. [I9]
Часть latest-docs содержит исторические примеры; реализацию адаптера следует сверять с выбранным релизом, а не копировать старые install-рецепты.
README v0.10.0 прямо требует SELinux для недоверенного кода. В create_container/create_container_student нет privileged=True или mount Docker socket; есть память/swap, nofile, SELinux MCS и выбор сети. Но cap_drop, read_only, no_new_privileges и pids_limit эти вызовы не задают: наш усиленный профиль нельзя считать встроенной штатной конфигурацией INGInious. [I7], [I13]
Связка INGInious + runsc + штатные SELinux labels не подтверждена: gVisor не поддерживает установку этих labels. Отключать SELinux только ради запуска примера, игнорируя требования INGInious, не рекомендуется. [S9]

## Jobe и Moodle CodeRunner: два разных компонента

CodeRunner — тип вопроса Moodle плюс отдельный adaptive behaviour plugin; Jobe — самостоятельный сервер небольших compile-and-run jobs. [C1], [B1]
CodeRunner собирает answer + test через Twig, отправляет программу в Jobe, затем применяет equality/near-equality/regex/template grader. [C1]
Combinator template объединяет несколько тестов; TemplateGrader может выдавать JSON fraction/testresults вместо обычного stdout comparison. [C1]
Student attachments и teacher support files поддерживаются; это не обещание произвольной проектной сборки без авторского harness. [C1], [C3]
Раздел документации Running unit tests описывает тесты самого плагина, а не отдельный готовый API unit-test заданий.
Jobe можно вызвать без Moodle: POST /jobe/index.php/restapi/runs с JSON run_spec, GET languages и PUT files. [B1]
RunSpecifier содержит language_id, sourcecode, sourcefilename, input, parameters и file_list с идентификаторами cached files. [B2]
Дополнительные файлы допускаются, но валидатор принимает плоские имена, не произвольное дерево путей; сборку нескольких единиц задаёт harness. [B2]
Реализован immediate synchronous mode: результат возвращается с POST, долговременного хранения результатов нет, get_run_status возвращает 404. [B1]
Образ на каждую submission в этом контракте отсутствует; языки и пакеты устанавливаются администратором либо включаются в deployment image. [B1]
Это делает standalone Jobe простым кандидатом, если достаточно общего набора языков и коротких задач; независимое окружение каждого курса не возникает автоматически.
Изоляция: малопривилегированные пользователи и runguard с лимитами ресурсов; README прямо говорит об отсутствии syscall filtering. [B1]
Upstream рекомендует отдельный Linux-сервер и firewall входящих/исходящих соединений, в том числе при JobeInABox. [B1]
Эксплуатация включает Apache/PHP, SysV shared memory/semaphores, ACL и пул jobe users; обновление описано через maintenance/reboot/install --purge. [B1]
Файловый cache чистится при свободном месте ниже 5%, удаляя неиспользованные не менее двух дней файлы; это не durable artifact store. [B1]
Overload может вернуться с HTTP 200 и result=21; internal error=20, success=15 — нужно разбирать тело ответа. [B3], [B4]
Для production нужен свой Jobe: публичный Canterbury server предназначен для первичного тестирования, не эксплуатации. [C1]
CodeRunner version.php указывает **5.10.9**, version=2026110201; changehistory подтверждает **2026-11-02**. [C2], [C3]
README ещё показывает 5.10.6; неоднозначную строку 5.10.11 в changehistory не следует объявлять текущим релизом вместо version.php.
Jobe change log содержит **2.2.3 от 2026-09-03**, включая symlink/FIFO и межпользовательские setuid/setgid исправления; шапка README устарела. [B1]

## PrairieLearn: платформа с выразительным external grading

External grading получает /grade/student, /grade/tests, /grade/serverFilesCourse и /grade/data/data.json. [L1]
Entrypoint обязан записать /grade/results/results.json: score от 0 до 1 либо gradable:false, дополнительно tests/output/messages/images. [L1]
Upstream трактует gradable:false как invalid/not gradable без расхода попытки; это полезное разделение, но не готовая политика ошибок dsh-learn.
Несколько файлов подаются editor/upload/workspace; tests и course resources позволяют писать произвольные формальные проверки. [L1]
Штатный Python grader использует PLTestCase, наследующий unittest.TestCase, и методы test_* с именами/баллами. [L3]
Custom image и entrypoint задаются для вопроса; timeout по умолчанию 30 секунд, максимум 600, сеть по умолчанию выключена. [L1]
Custom images должны быть public без authentication в Docker Hub, GHCR, Quay, GitLab или ECR Public; произвольные registry domains/ports не поддерживаются. [L2]
Документация production images требует linux/amd64; дополнительные библиотеки включаются в собственный образ. [L2]
Автор самостоятельно пересобирает, публикует и синхронизирует custom image; обновление базового образа не обновляет производный автоматически. [L2]
Поддержка tag не равна immutable pin; допустимость digest reference в question schema отдельно не установлена.
У платформы есть очередь/pool graders и timestamps стадий; instructor REST API ограничен assessments/submissions/course sync. [L1], [L4]
Этот API не следует описывать как готовый общий POST arbitrary code execution. [L4]
Production Compose guide отдельно предупреждает, что не покрывает backups и high availability. [L5]
Сопровождение подтверждено commit c9d3905 от **2026-11-11**, а не количеством stars; старые package releases не датируют всю платформу. [L6]

## Exercism: заимствовать контракт runner, не всю платформу

Test runner принимает exercise slug, input directory с solution file(s)/exercise files и output directory для results.json. [E1]
Успешно отработавший runner обязан завершиться exit 0 независимо от прохождения тестов: процесс и учебный результат разделены. [E1]
Result v1/v2/v3 содержит pass/fail/error; v2 добавляет per-test данные, v3 — task_id; error включает compile/syntax failures, не только инфраструктуру. [E1]
Образы track tooling имеют entrypoint /opt/test-runner/bin/run.sh; документированный Docker-пример отключает сеть и удаляет контейнер после запуска. [E2]
Hosted tooling contract задаёт 20 секунд, 3 GB, лимиты stdout/stderr 1 MB и results 500 KB; overrides возможны в tools.json. [E1], [E3]
Эти числа не являются свойством любого локального запуска образа и не должны переноситься в собственный сервис без настройки.
Production Tooling Invoker README указывает runc/Linux; Docker-команда из docs не доказывает Docker-daemon orchestration в production. [E4]
Python runner можно запустить локальным CLI; его golden tests сравнивают полученный JSON с эталоном. [E5]
Custom tooling image допускает свои пакеты, но это build/deploy на track, не arbitrary image per request. [E2], [E3]
Текущий Python Dockerfile использует python:3.13-alpine3.23, requirements — диапазоны black<=25.1.0, pytest~=8.4.0, pytest-subtests~=0.14.2. [E6], [E9]
Это частичное ограничение версий, не строгая воспроизводимость: base tag и разрешение зависимостей могут меняться.
Изменение Dockerfile подтверждено commit 83c3277 от **2026-05-17**; commit 4ccf07b от **2026-09-22** — org-wide sync, не feature release. [E7], [E10]

## Judge0, Piston и DOMjudge

Judge0 CE предоставляет POST submissions → token, чтение результата, batch и callback; wait не рекомендуется. [J1]
additional_files — base64 ZIP; обычный режим компилирует один source, остальные файлы могут быть модулями/headers. [J1]
Для multi-file language_id=89 нельзя передавать source_code: root ZIP содержит run и необязательный compile bash scripts. [J1]
Unit-test harness и перевод его отчёта в тестовые результаты остаются обязанностью интеграции; Accepted без expected_output не доказывает прохождение тестов.
Нет image per submission; Dockerfile использует глобальный judge0/compilers:1.4.0. Свои зависимости требуют подготовки compiler/worker среды. [J2]
Time/wall limits измеряются в секундах, memory — KB; status=13 Internal Error и queue-full HTTP 503 нельзя превращать в неверный ответ. [J1]
Последний опубликованный релиз — **v1.13.1 от 2024-04-18**, changelog сообщает исправления трёх critical CVE версий <=1.13.0. [J3]
Docker/Compose, PostgreSQL, Redis и описанная конфигурация cgroup v1 увеличивают эксплуатационный след; старый релиз сам по себе не доказывает abandoned. [J1], [J3]
Piston предоставляет GET runtimes и POST execute с language/version/files[]; первая file — main, компиляция определяется runtime. [P1]
Версию можно задавать точно или SemVer selector; для повторяемости нужен exact runtime, не *. [P1]
Nested paths противоречивы: README запрещает paths, текущий job.js создаёт вложенные каталоги с escape validation; до smoke test их не обещаем. [P1], [P2]
Ответ содержит compile/run stdout/stderr/code/signal/status; проверки и структура per-test feedback — свой harness/parser. [P1]
Runtime packages устанавливаются отдельно, несколько версий могут сосуществовать; произвольного image field на запрос нет. [P1]
Документированные defaults compile/run CPU и wall — 10000/3000 ms, memory=-1; это не безопасная готовая политика лимитов. [P1]
Self-hosted Piston требует cgroup v2; sample запускает внешний сервис privileged и использует isolate, что требует отдельного эксплуатационного решения. [P1]
С **2026-02-15** hosted API выдаёт ключи по усмотрению для некоммерческих образовательных целей; individual/conceptual/commercial use исключены. [P1]
Commit de2b365 от **2026-07-31** обновляет README про доступ; он не доказывает свежесть runtime packages или security fixes. [P3]
DOMjudge — конкурсная платформа, domserver + judgehosts, с ICPC Contest API и расширениями; не персональная LMS и не узкий execute endpoint. [D5]
Compile script получает destination/memory/main/other sources; custom compile/run/compare executables пакуются в ZIP с build/run. [D2]
Unit-test harness возможен через custom executable, но general project/package-manager/reporting контракт этим не появляется.
Зависимости устанавливаются в judgehost/chroot; per-exercise image API не заявлен, различия CPython/PyPy существенны. [D3]
Stable **9.0.1 от 2026-06-11** и официальные Docker-образы опубликованы на странице загрузки. [D1]

## Лицензии: проверять компонент, а не название экосистемы

- INGInious: большинство файлов AGPLv3, исключения определяются file-level notices; собственные images и пакеты сохраняют свои лицензии. [I10]
- PrairieLearn: CE AGPLv3, EE-каталоги отдельно; historical UIUC/внешние portions MIT; third-party components имеют исходные лицензии. Называть весь upstream MIT неверно. [L7]
- Exercism Python track materials: MIT; **Python test runner отдельно AGPLv3**. Лицензия контента не разрешает автоматически заимствовать runner на условиях MIT. [E8], [E11]
- CodeRunner и adaptive behaviour: исходные notices указывают GPLv3-or-later; корневой LICENSE CodeRunner содержит текст GPLv2 — несогласованность следует уточнить до заимствования кода. [C2], [C4], [C5]
- Jobe application code: GPLv3-or-later; корневой MIT LICENSE относится к CodeIgniter; bundled runguard — GPLv2-or-later. Не приписывать всей сборке только MIT. [B4], [B5], [B6]
- Judge0: GPLv3; Piston: MIT; DOMjudge: GPLv2-or-later, сторонние компоненты отдельно. [J4], [P4], [D4]
- Для предлагаемого собственного runner upstream-лицензии ещё нет; runtime/base images, harness и учебный контент всё равно проверяются отдельно.
Это техническая фиксация notices, не юридическое заключение и не обещание отсутствия copyleft-обязательств при интеграции.

## Почему выбран Docker lifecycle, а не готовая LMS

Это качественная оценка соответствия задаче, не измерение стоимости разработки:

- Docker Engine уже предоставляет API создания, запуска, ожидания и получения вывода контейнера. Собственный модуль нужен для политики задания и надёжного завершения, а не для реализации виртуализации. [S10]
- Подготовленный образ позволяет закрепить язык, компилятор и зависимости для конкретной практики без общего изменяемого набора пакетов для всех курсов.
- У INGInious есть полезная готовая граница grading/student и очередь, но интеграция требует его Python/ZeroMQ и Task/environment контрактов; неизменность образов и восстановление после сбоя всё равно требуют отдельной политики. [I2], [I7], [I11]
- Judge0/Piston решают compile/execute, но авторскую проверку и представление результатов тестов всё равно придётся добавить; выбор произвольного образа задания в их API не предусмотрен. [J1], [J2], [P1]
- Пока не нужны отдельные Moodle, конкурсный сервер или вторая система курсов. Не предлагаются собственные LMS, распределённый scheduler, Kubernetes или универсальная абстракция над всеми runtime.

**Прямой аналог — Gradescope:** образ строится при подготовке задания, для новой submission запускается новый экземпляр, затем собирается результат autograder. Docker-образ можно подготовить самостоятельно. Заимствуется схема, не proprietary backend и не код его реализации. [G1], [G2]

## Предлагаемая схема выполнения

Это проектируемый контракт, не существующий API dsh-learn.

```text
Задание + версия тестов + разрешённый профиль среды
    → снимок файлов решения
    → новое изолированное окружение из закреплённого образа
    → компиляция / выполнение / детерминированные проверки
    → ограниченный отчёт + диагностика
    → сохранение результата и удаление окружения
```

1. **Образ готовится заранее**, обычно на сочетание языка, версии и набора зависимостей. Несколько заданий могут использовать один профиль. Отдельный образ задания нужен только для отличающихся зависимостей, не для каждой отправки.
2. **Контейнер создаётся заново на каждый запуск проверки.** Сохраняются кэш образов и слоёв, но не изменённый контейнер предыдущей проверки. Пакеты не скачиваются из интернета во время проверки.
3. Профиль определяет разрешённый image digest, фиксированный entrypoint, команды и бюджеты ресурсов. Пользовательское решение и импортированный пакет курса не могут напрямую задавать Docker flags, host mounts или произвольный image.
4. Исходные файлы передаются как ограниченный снимок. Проверяются пути, symlinks, число файлов и распакованный размер. Компиляция и package lifecycle scripts тоже являются выполнением недоверенного кода, не запускаются на основном хосте.
5. Для рабочего каталога используется отдельное ограниченное временное хранилище. Корень образа read-only, входные файлы read-only; если сборке нужна запись, они копируются в рабочий каталог. На каталоге с запускаемыми бинарниками нельзя без проверки выставлять noexec. tmpfs входит в memory budget и может попасть в swap хоста. [S3]
6. Доверенная проверяющая программа формирует результат: статус, результаты тестов, ограниченную диагностику, версию задания/тестов, digest образа и применённые лимиты. Код завершения процесса не заменяет результат проверки; подход разделения хорошо виден у Exercism. [E1]
7. Ошибки компиляции/решения отличаются от сбоя runner, отсутствующего образа или поломанной проверяющей программы. Технический сбой не расходует попытку. Баллы и прогресс принадлежат dsh-learn, не AI-преподавателю.

### Жизненный цикл временного контейнера

`docker run --rm` подходит для простого запуска: контейнер удаляется после выхода. Но named volumes остаются; bind-mounted файлы также живут отдельно от контейнера. Это не полная процедура очистки и не безопасное стирание данных. [G2], [S4]

Для управляемого runner предлагается `create → start/attach → wait → collect/inspect → remove` в finally. Так результат, exit status и сведения об OOM собираются до удаления. При timeout/cancel контроллер завершает **сам контейнер и его процессы**, а не только Docker CLI. После перезапуска контроллера нужен сбор оставшихся ресурсов по собственным job labels; глобальный prune чужих контейнеров недопустим. Это обязанности будущей реализации, не гарантии одного флага.

### Изоляция и защита результата — разные задачи

Docker использует namespaces/cgroups, но его документация отдельно предупреждает о рисках конфигурации и уязвимостях ядра. Управление rootful daemon даёт широкие права на узел. Поэтому нельзя выдавать браузеру, AI-преподавателю или коду задания Docker socket и произвольные параметры создания контейнера. [S1]

Рекомендуемый профиль будущего runner:

- Отдельный Linux-узел/VM выполнения, без файлов домашнего каталога, SSH-ключей и credentials DSH; доступ к Docker имеет только доверенный контроллер.
- Непривилегированный пользователь задания; без privileged, host PID/network/IPC и устройств; cap-drop ALL, no-new-privileges, применимый seccomp/LSM-профиль, read-only rootfs и ограниченные рабочие каталоги. Точный совместимый набор проверяется для каждой среды, не переносится вслепую на INGInious. [S1], [S5]
- Сеть выключена по умолчанию: network none оставляет только loopback. Внешние API и отдельные БД требуют отдельного явно разрешённого профиля, не открытия сети всем заданиям. [S6]
- Жёсткие лимиты RAM и swap, процессов/потоков, файлов, места, stdout/stderr и отчёта. CPU quota ограничивает скорость потребления CPU, **не суммарное время**: нужен внешний wall-clock watchdog. Ограничиваются и Docker logs, и собственный сбор вывода. Бюджеты Java, C++ и Python не обязаны совпадать. [S2]
- Для rootless Docker лимиты cgroup действуют только при cgroup v2/systemd и нужном делегировании контроллеров; недостаточно передать memory/cpus/pids flags. При неработающих ограничениях запуск отклоняется. Rootless снижает привилегии, но не заменяет sandbox. [S11]
- Образы одобряются и закрепляются по digest, зависимости фиксируются при подготовке; новые образы проверяются и обновляются контролируемо. Digest закрепляет содержимое, но не доказывает отсутствие вредоносного кода или уязвимостей.

**Для недоверенного кода предпочтителен дополнительный готовый runtime, например gVisor/runsc**, на выделенном узле. Docker-интеграция документирована. gVisor сокращает поверхность системных вызовов хоста, но не заменяет лимиты, сетевую политику и обновления; совместимость конкретного компилятора/библиотеки надо испытывать. I/O-нагрузка может замедляться; численных обещаний без измерения нет. [S7], [S8], [S12], [S14]

Это не обещание «просто включить runsc» для любого готового grader. В частности, SELinux-label контракт INGInious требует отдельного решения. Для microVM на Firecracker понадобятся KVM, jailer, guest kernel/rootfs и собственная обвязка; этот вариант не выбран для начальной персональной практики из-за дополнительной эксплуатации. Он также требует ресурсных и сетевых ограничений, не даёт автоматической абсолютной безопасности. [S9], [S13]

**Защита хоста не равна защите баллов.** Решение не должно иметь право писать итоговый отчёт или читать скрытые проверки. Для black-box задач доверенный grader сравнивает фактический вывод с ожидаемым вне sandbox решения. Нельзя импортировать пользовательский модуль прямо в доверенный процесс grader; нельзя доверять переданному из него passed=true. Эти рекомендации прямо формулирует Gradescope. [G3]

Unit tests внутри одного процесса с решением полезны для обучения, но сами по себе не гарантируют ни секретности тестов, ни неподделываемости отчёта. Для формального результата требуется проверенная граница доверия: внешняя проверка наблюдаемого поведения либо отдельный защищённый grader с подходящим языковым протоколом. Это ограничение надо явно сохранить, а не объявлять JSON-отчёт достаточной защитой.

## Что проверить перед реализацией и эксплуатацией

Исследование завершает выбор подхода, но не подтверждает работающую систему. Минимальная будущая проверка:

1. Несколько разных сред: например Python, JavaScript/TypeScript и C++; правильное решение, ошибка компиляции и падение теста; затем многофайловый пример с заранее установленной зависимостью.
2. Бесконечный цикл, sleep, fork/thread bomb, OOM, заполнение файловой системы и бесконечный stdout: реальное соблюдение лимитов, ограниченный результат, удаление всех процессов.
3. Отсутствие доступа к внешней сети, файлам/секретам хоста, соседней проверке и итоговому отчёту; проверка попытки подменить verdict.
4. Cancel, падение контроллера/daemon и повторная доставка результата: очистка оставшихся ресурсов и отсутствие двойного начисления баллов.
5. Повторение проверки по той же версии задания/тестов/digest без загрязнения от предыдущего запуска; фиксированный seed там, где тесты используют случайность.
6. Холодный и тёплый запуск, длительность компиляции, память и допустимая concurrency на целевом узле. Числа пока не измерены; распределённая очередь преждевременна.

Начальная область — краткоживущие Linux-программы. Windows-specific задания, GPU, произвольный Docker-in-Docker, длительные IDE-сессии и сложные много-сервисные стенды не считаются автоматически поддержанными. Они требуют отдельного обоснования.

**Когда пересмотреть выбор:** для большого пула проверок и готового разделения grading/student вернуться к INGInious; для преимущественно stdin/stdout задач с готовой очередью — к Judge0. Не внедрять оба заранее.

Следующий технический шаг — изолированная проверка жизненного цикла и границы доверия после отдельного запроса на реализацию; владелец реализации пока не определён. В рамках этого исследования контейнеры не запускались, зависимости не устанавливались, DSH не изменялся.

## Первичные источники

Все ссылки ниже открыты при исследовании; дата проверки общая — 2026-11-11. Mutable main/master не заменяют pin выбранной реализации.
Context7 использован для PrairieLearn и Judge0; для Piston найден только сторонний wrapper, поэтому его API подтверждён напрямую upstream.

[J1]: https://ce.judge0.com/
[J2]: https://github.com/judge0/judge0/blob/master/Dockerfile
[J3]: https://github.com/judge0/judge0/releases/tag/v1.13.1
[P1]: https://github.com/engineer-man/piston/blob/master/readme.md
[P2]: https://github.com/engineer-man/piston/blob/master/api/src/job.js
[P3]: https://github.com/engineer-man/piston/commit/de2b365ac759670a3a0d13ea208a0869a92c7e64
[P4]: https://github.com/engineer-man/piston/blob/master/license
[D1]: https://www.domjudge.org/download
[D2]: https://github.com/DOMjudge/domjudge/blob/9.0.1/doc/manual/config-advanced.rst
[D3]: https://github.com/DOMjudge/domjudge/blob/9.0.1/doc/manual/install-language.rst
[D4]: https://github.com/DOMjudge/domjudge/blob/main/README.md
[C1]: https://trampgeek.github.io/moodle-qtype_coderunner/
[C2]: https://github.com/trampgeek/moodle-qtype_coderunner/blob/master/version.php
[C3]: https://github.com/trampgeek/moodle-qtype_coderunner/blob/master/changehistory.md
[C4]: https://github.com/trampgeek/moodle-qtype_coderunner/blob/master/LICENSE
[B1]: https://github.com/trampgeek/jobe/blob/master/README.md
[B2]: https://github.com/trampgeek/jobe/blob/master/app/Libraries/RunSpecifier.php
[B3]: https://github.com/trampgeek/jobe/blob/master/app/Controllers/Runs.php
[B4]: https://github.com/trampgeek/jobe/blob/master/app/Libraries/LanguageTask.php
[B5]: https://github.com/trampgeek/jobe/blob/master/runguard/runguard.c
[L1]: https://docs.prairielearn.com/externalGrading/
[L2]: https://docs.prairielearn.com/dockerImages/
[L3]: https://docs.prairielearn.com/python-grader/
[L4]: https://docs.prairielearn.com/api/
[L5]: https://docs.prairielearn.com/running-in-production/docker-compose/
[L6]: https://github.com/PrairieLearn/PrairieLearn/commit/c9d390531518401345043febddcae87723c4e8f9
[L7]: https://github.com/PrairieLearn/PrairieLearn/blob/master/LICENSE
[E1]: https://github.com/exercism/docs/blob/main/building/tooling/test-runners/interface.md
[E2]: https://github.com/exercism/docs/blob/main/building/tooling/test-runners/docker.md
[E3]: https://github.com/exercism/docs/blob/main/building/tooling/docker.md
[E4]: https://github.com/exercism/tooling-invoker/blob/main/README.md
[E5]: https://github.com/exercism/python-test-runner/blob/main/README.md
[E6]: https://github.com/exercism/python-test-runner/blob/main/requirements.txt
[E7]: https://github.com/exercism/python-test-runner/commit/83c3277894f5e220997ddde89714369227b8af2b
[E8]: https://github.com/exercism/python-test-runner/blob/main/LICENSE
[I1]: https://github.com/INGInious/INGInious/blob/main/README.rst
[I2]: https://github.com/INGInious/INGInious/blob/v0.10.0/inginious/client/client.py
[I3]: https://docs.inginious.org/en/latest/dev_doc/extensions_doc/how_to_extend.html
[I4]: https://docs.inginious.org/en/latest/dev_doc/API/api_usage.html
[I5]: https://docs.inginious.org/en/latest/what_is_inginious.html
[I6]: https://docs.inginious.org/en/latest/admin_doc/install_doc/create_container.html
[I7]: https://github.com/INGInious/INGInious/blob/v0.10.0/inginious/agent/docker_agent/_docker_interface.py
[I8]: https://docs.inginious.org/en/latest/admin_doc/install_doc/installation.html
[I9]: https://github.com/INGInious/INGInious/releases/tag/v0.10.0
[I10]: https://github.com/INGInious/INGInious/blob/main/LICENSE

[J4]: https://github.com/judge0/judge0/blob/master/LICENSE
[D5]: https://www.domjudge.org/documentation
[C5]: https://github.com/trampgeek/moodle-qbehaviour_adaptive_adapted_for_coderunner/blob/master/version.php
[B6]: https://github.com/trampgeek/jobe/blob/master/LICENSE
[E9]: https://github.com/exercism/python-test-runner/blob/main/Dockerfile
[E10]: https://github.com/exercism/python-test-runner/commit/4ccf07b33c68569e59e8c421a5b9067b1be0acc1
[E11]: https://github.com/exercism/python/blob/main/LICENSE
[I11]: https://github.com/INGInious/INGInious/blob/v0.10.0/inginious/backend/backend.py
[I12]: https://github.com/INGInious/INGInious/blob/v0.10.0/inginious/agent/docker_agent/__init__.py
[I13]: https://github.com/INGInious/INGInious/blob/v0.10.0/README.rst
[G1]: https://gradescope-autograders.readthedocs.io/en/latest/tech/
[G2]: https://github.com/gradescope/autograder_samples/blob/master/docs/manual_docker.md
[G3]: https://gradescope-autograders.readthedocs.io/en/latest/best_practices/
[S1]: https://github.com/docker/docs/blob/main/content/manuals/engine/security/_index.md
[S2]: https://docs.docker.com/engine/containers/resource_constraints/
[S3]: https://docs.docker.com/engine/storage/tmpfs/
[S4]: https://docs.docker.com/engine/storage/volumes/
[S5]: https://docs.docker.com/engine/security/seccomp/
[S6]: https://docs.docker.com/engine/network/drivers/none/
[S7]: https://gvisor.dev/docs/architecture_guide/security/
[S8]: https://gvisor.dev/docs/user_guide/compatibility/
[S9]: https://gvisor.dev/docs/user_guide/faq/
[S10]: https://docs.docker.com/reference/api/engine/sdk/
[S11]: https://docs.docker.com/engine/security/rootless/tips/
[S12]: https://gvisor.dev/docs/user_guide/quick_start/docker/
[S13]: https://github.com/firecracker-microvm/firecracker/blob/main/docs/prod-host-setup.md
[S14]: https://gvisor.dev/docs/user_guide/production/
