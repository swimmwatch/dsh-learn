# Stepik: визуальная система учебного шага — Terra

Дата: 8 ноября 2026. Это карта наблюдений ограниченной выборки, а не спецификация всей платформы или готовая дизайн-система DSH. Исследованы текстовые и видеошаги и несколько типов заданий в авторизованной сессии. Размеры — CSS px, измеренные в DOM; снимки экрана получены при реальных установленных viewport. Личные данные, сохранённый код, ответы и обсуждения замаскированы. Серые маски на снимках не являются элементами дизайна. Примеры не воспроизводят полный учебный материал.

Источники: [текст Asyncio](evidence/desktop-text-async.json), [Kubernetes, шаг 1](evidence/desktop-text-kubernetes-1.json), [шаг 2](evidence/desktop-text-kubernetes-2.json), [видео до запуска](evidence/desktop-video-initial.json) и [после паузы](evidence/desktop-video-controls.json), [текст 768](evidence/tablet-text-768.json), [текст 375](evidence/mobile-text-375.json). В JSON селекторы находятся в `detail.samples`, геометрия — в `rect`, computed CSS — в `style`. Скриншоты — визуальное подтверждение, DOM — источник конкретных величин. Сборщик автоматически выбрал для `dom.typography.body` текст боковой панели; для лекции ниже используется `.step-inner p`.

## Композиция и адаптация

При viewport 1440 × 900 шапка `header` имеет высоту 50 и тёмный фон `#222222`; закреплённая `.lesson-sidebar` шириной 240 расположена слева, а материал — справа. В образце `.step-wrapper` шириной 1177 имеет горизонтальный padding 26, `.step-inner` ограничен `max-width: 1022px` и центрирован; его измеренная ширина 1022. [DOM](evidence/desktop-text-kubernetes-2.json), [снимок](screenshots/desktop-text-kubernetes-2.jpeg). Это измерение одной конфигурации, а не доказанная универсальная сетка.

| Viewport | Контейнер текста `.step-inner` | Горизонтальный padding `.step-wrapper` | Доказательство |
| --- | --- | --- | --- |
| 1440 × 900 | 1022, начало x=321,5 | 26 | [desktop](evidence/desktop-text-kubernetes-2.json) |
| 768 × 900 | 693, начало x=30 | 20 | [tablet](evidence/tablet-text-768.json) |
| 375 × 900 | 328, начало x=16 | 6 | [mobile](evidence/mobile-text-375.json) |

На 768 и 375 в исследованном экране `.lesson-sidebar` и desktop-ссылки шагов отсутствовали в DOM. На узком экране видны номер шага и две кнопки навигации без имён; кнопка Menu открывала глобальное меню, а иной вход в дерево курса в этой выборке не найден. Это не доказывает отсутствия дерева на всей платформе. См. [mobile evidence](evidence/mobile-text-375.json) и [снимок](screenshots/mobile-text-375.jpeg). Границы переключения, сенсорная клавиатура и реальный мобильный браузер не проверены.

## Типографика и ритм

| Роль и селектор | Наблюдаемое значение | Доказательство |
| --- | --- | --- |
| Абзац `.step-inner p` | Roboto, 16/25,6, вес 400, `#222222`, margin 16 по вертикали | [Kubernetes](evidence/desktop-text-kubernetes-2.json) |
| Заголовок `.step-inner h1` | Roboto, 32/51,2, 700, вертикальный margin 21,44 | [Asyncio](evidence/desktop-text-async.json) |
| Заголовок `.step-inner h2` | Roboto, 24/38,4, 700, вертикальный margin 19,92 | [Kubernetes](evidence/desktop-text-kubernetes-2.json) |
| Заголовок `.step-inner h3` | Roboto, 18,72/29,952, 700, вертикальный margin 18,72 | [Kubernetes](evidence/desktop-text-kubernetes-2.json) |
| Список `.step-inner ul` | 16/25,6, отступ слева 40, вертикальный margin 16 | [Kubernetes](evidence/desktop-text-kubernetes-2.json) |
| Навигация `.lesson-sidebar__lesson` | Roboto, 14/22,4, 400, padding 7 14 7 28; заголовок модуля `.lesson-sidebar__module-header` — 700 и padding 14 | [desktop](evidence/desktop-multiple.json) |

Снимок Asyncio показывает центрированные заголовки и левое выравнивание основного текста, при этом содержимое определяется автором урока: это не следует обобщать на все лекции. [Снимок](screenshots/desktop-text-async.jpeg). В наблюдаемых стилях встречаются как margin, так и padding; вывод о единой математической шкале или глобальных токенах не установлен.

## Цвет и содержимое

Основной текст `.step-inner p` — `#222222`, ссылка `.step-inner a` — `#4485ed`, а `header` — `#222222`. Активная строка `.lesson-sidebar__lesson` использует `rgba(102, 204, 102, 0.5)` поверх окружения; альфа-цвет не следует принимать за непрозрачный итоговый пиксель. [Текст](evidence/desktop-text-kubernetes-2.json), [навигация](evidence/desktop-multiple.json). В снимках преобладают светлая область чтения и тёмная навигация с зелёным выделением; проценты суммарных площадей extractor могут включать вложенные элементы и не являются точной долей видимых пикселей. [Снимок](screenshots/desktop-text-async.jpeg).

Блочный код `.step-inner code` внутри образца `pre` — JetBrains Mono, 14,4/18,72, фон `#f3f4f6`, padding 7,2 14,4; сам `pre` имеет вертикальный margin 16. [Kubernetes](evidence/desktop-text-kubernetes-2.json). Встроенный код в другом образце имеет фон `#f3f4f6`, рамку `1px solid #ecedf1`, радиус 3 и padding 2 5. [Кодовое задание](evidence/desktop-code.json), `.step-inner code`. Синтаксическая подсветка видна на [снимке Asyncio](screenshots/desktop-text-async.jpeg); копирование не проверено.

У `.step-inner table` в одном образце рамка `1px solid #dddddd` и ширина 1022 на desktop. [DOM](evidence/desktop-text-async.json), [снимок после прокрутки](screenshots/desktop-text-async-scroll.jpeg). Изображение `.step-inner img` в Kubernetes имеет `max-width: 100%`: измерено 736 × 209,95 на desktop и 328 × 93,56 на mobile; это один и тот же пример, а не обязательное соотношение сторон всех изображений. [Desktop](evidence/desktop-text-kubernetes-2.json), [mobile](evidence/mobile-text-375.json).

## Видео и практика

Видеоповерхность `video` в desktop-образце — 1022 × 574,875 (16:9), на mobile — 350 × 196,875 (16:9), `max-width: 100%`. [Desktop](evidence/desktop-video-initial.json), [mobile](evidence/mobile-video-375.json). В исходном состоянии показана кнопка воспроизведения; после запуска зафиксированы `paused=false`, `readyState=4`, `error=null`, затем видео остановлено на паузе. Видны play/pause, звук, шкала, скорость, меню субтитров/аудио, PiP и полноэкранный режим. Наличие меню не подтверждает наличие дорожек; действие настроек и управление клавиатурой не проверялись. [Наблюдение](evidence/desktop-video-controls.json), [снимок](screenshots/desktop-video-controls.jpeg).

Практика использует отдельные формы: числовое поле, один вариант, несколько вариантов, сопоставление и редактор программы. В выбранных пустых состояниях numeric и single отправка отключена, multiple — доступна при трёх неотмеченных чекбоксах; это наблюдения конкретных задач, не общее правило валидации. [Numeric](evidence/desktop-numeric.json), [single](evidence/desktop-single.json), [multiple](evidence/desktop-multiple.json), [matching](evidence/desktop-matching.json), [code](evidence/desktop-code.json). Например, numeric `input` имеет высоту 42, padding 8, рамку `1px solid #767676` и радиус 2. В multiple `.attempt-wrapper__content` измерена 1022 × 244,78, с padding 24, радиусом 8, рамкой `1px solid #eaeaea` и тенью `1px 2px 12px 0 rgba(94,94,94,0.12)`; вложенная `.attempt-wrapper-button` — 232,65 × 42, радиус 4. Это размеры конкретного содержимого. [DOM](evidence/desktop-visual-details.json). Снимок программирования показывает белую карточку с подсказкой и кнопкой отправки; редактор и его панель замаскированы. [Снимок](screenshots/desktop-code.jpeg). Отправка, проверка, результат, сохранение и перестановка не проверялись.

## Фокус и наведение

В одном задании переход Tab с последнего checkbox на кнопку отправки дал `focused=true` и `:focus-visible=true`. Сразу измеренные outline и box-shadow были нулевыми или прозрачными; в следующей выборке `components` записана зелёная тень 4px rgba(51,204,51,0.3), а после hover и команды перемещения указателя — none. Установившийся визуальный индикатор не подтверждён; нельзя делать вывод, что фокус всегда невидим или что кольцо сохраняется постоянно. [Фокус](evidence/desktop-practice-focus.json). Наведение на эту кнопку подтверждено: фон изменился с `#54ad54` на `#288b28`; computed transition включает `background-color 0.2s` и `box-shadow 0.15s ease-in-out`. [Наведение](evidence/desktop-practice-hover.json). Кнопку не активировали. Эти наблюдения относятся к конкретной кнопке, а не ко всем интерактивным элементам.

## Паттерны и ограничения

Наблюдаемый принцип — постоянная ориентация в курсе рядом с просторной областью материала, различимые форматы содержимого и отдельное место для действия. Это интерпретация выборки, а не заявленная философия Stepik. Для DSH эти наблюдения могут служить материалом для проектирования, не требованием копировать интерфейс или автоматизировать прохождение.

Не установлены формулы, вложения, все варианты карточек, точные breakpoint, поведение ошибок и результатов проверки, состояния hover/focus для всех компонентов, доступность с клавиатуры, reduced motion, длительности реальных анимаций и доступность видео дорожек. `focusVisible: false` и `reducedMotion: false` в автоматической выборке сами по себе не доказывают отсутствие поддержки. Часть компонентов и текста скрыта масками; не следует выводить их внешний вид по серым прямоугольникам.
