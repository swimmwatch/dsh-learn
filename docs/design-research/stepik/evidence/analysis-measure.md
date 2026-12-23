### Step 1 Output — Measurements

OBS, 8 ноября 2026. Основная выборка: 12 различных экранов/шагов с изображениями; 26 viewport-снимков. Значения относятся к сохранённым состояниям. Полные страницы не снимались, чтобы не копировать лекции и обсуждения. Ссылки ниже ведут к DOM; одноимённые снимки находятся в `../screenshots/` и реестре `manifest.json`. Серые маски — обработка приватности, не стили Stepik.

#### 1. Color Palette
- Основные поверхности: `#ffffff`; header `#222222`; текст `.step-inner p` `#222222`. [DOM](desktop-visual-details.json).
- Код: `#f3f4f6`; inline border `#ecedf1`; карточка border `#eaeaea`. [DOM](desktop-visual-details.json).
- Функциональные акценты малой площади: ссылки `#4485ed`; submit `#54ad54`; hover `#288b28`. Это не подтверждённые брендовые токены. [DOM](desktop-practice-hover.json).

#### 2. Font Families
- `.step-inner p`, header и навигация: `Roboto, sans-serif`. [DOM](desktop-visual-details.json).
- Блочный и inline code: `"JetBrains Mono", monospace`. [DOM](desktop-visual-details.json).

#### 3. Font Size Scale
- В основных учебных ролях: 32, 24, 18.72, 16, 14.4, 14 px; inline code в h1 — 28.8 px. [DOM](desktop-visual-details.json).
- `dom.typography.sizeDistribution` дополнительно содержит 10, 12, 12.6, 13 px; выборка частот ограничена extractor и не является полным каталогом сайта. [DOM](desktop-text-async.json).

#### 4. Font Weights
- Абзац и кнопка: 400; h1/h2/h3: 700; в агрегате встречается 500. [DOM](desktop-visual-details.json), [distribution](desktop-text-async.json).

#### 5. Border Radius
- Inline code: 3 px; submit: 4 px; `.attempt-wrapper__content`: 8 px. [DOM](desktop-visual-details.json).
- Numeric input: 2 px; рамка `1px solid #767676`. [DOM](desktop-numeric.json).

#### 6. Shadow Types
- Карточка ответа: один слой `1px 2px 12px 0 rgba(94,94,94,0.12)`. [DOM](desktop-visual-details.json), [снимок](../screenshots/desktop-multiple.jpeg).
- Header и текстовый контейнер: `none`; белые 1px слои из агрегата не считаются самостоятельным визуальным приёмом. [DOM](desktop-visual-details.json).

#### 7. Image Aspect Ratios
- Видео: 1022×574.875 px = 16:9; mobile 350×196.875 px = 16:9. [Desktop](desktop-video-initial.json), [mobile](mobile-video-375.json).
- Иллюстрация в тексте: natural 957×273, 3.51:1; rendered 736×209.95 px на desktop, 328×93.56 px на mobile. [Desktop](desktop-text-kubernetes-2.json), [mobile](mobile-text-375.json).
- Иллюстрации курса не классифицируются как hero/брендовые изображения по эвристическому `role` extractor.

#### 8. Card Aspect Ratios
- Карточка multiple `.attempt-wrapper__content`: 1022×244.78125 px, 4.18:1; padding 24 px. [DOM](desktop-visual-details.json).
- Featured course: 455×246 px, 1.85:1 в библиотеке. [DOM](desktop-library.json).
- Размеры зависят от текста, не являются фиксированными требованиями к карточкам.

#### 9. Spacing Scale
- Абзац и pre: margin `16px 0`; h1: `21.44px 0`; h2: `19.92px 0`; h3: `18.72px 0`. [DOM](desktop-visual-details.json).
- Code: padding `7.2px 14.4px`; inline `2px 5px`; submit `12px 24px`; card `24px`. [DOM](desktop-visual-details.json).
- Sidebar lesson padding `7px 14px 7px 28px`; wrapper desktop/tablet/mobile 26/20/6 px. [Desktop](desktop-multiple.json), [tablet](tablet-text-768.json), [mobile](mobile-text-375.json).

#### 10. Layout Grid
- Desktop viewport 1440×900: header h50 px, sidebar w240 px, `.step-inner` max-width/width1022 px, x321.5 px при scrollable document width1425 px. [DOM](desktop-text-async.json).
- После Unpin: sidebar w0, `.step-inner` w1022, x201.5 px. [DOM](desktop-navigation-unpinned.json).
- Text viewport768/375: width693/328 px, x30/16 px. [Tablet](tablet-text-768.json), [mobile](mobile-text-375.json).
- Library: общий контейнер 1400 px, nav304 px, content936 px. [DOM](desktop-library.json).

#### 11. Section Spacing
- Kubernetes h2 bottom192.3125 → paragraph top212.2265625: gap19.9140625 px в первом desktop шаге. [DOM](desktop-text-kubernetes-1.json).
- Multiple `.attempt-wrapper` margin-top16 px; внутри card padding24 px. [DOM](desktop-visual-details.json).
- Разделы лекции определяются author HTML, не общей сеткой модулей. [DOM](desktop-text-kubernetes-2.json).

#### 12. Component Reuse
- Header h50 и sidebar w240 повторяются в текстовых шагах двух курсов и практике. [Text](desktop-text-async.json), [Kubernetes](desktop-text-kubernetes-2.json), [practice](desktop-multiple.json).
- `.step-inner p`16/25.6 повторяется в этих трёх поверхностях. [DOM](desktop-visual-details.json).
- Ссылки шагов, next button, форма ответа и discussion tabs повторяются в сохранённых снимках; submissions не активировались.

#### 13. Text Alignment
- `.step-inner`: start; параграфы start; h1 Asyncio center; h2 Kubernetes преимущественно start, заключительные author sections также center. [DOM](desktop-visual-details.json).
- Card left; submit center. [DOM](desktop-visual-details.json).

#### 14. Neutral Color Tinting
- `#222222`, `#eaeaea`, `#ffffff`: равные RGB-каналы, нейтральные серые. [DOM](desktop-visual-details.json).
- Code `#f3f4f6` и inline border `#ecedf1`: с небольшим перевесом синего канала. [DOM](desktop-visual-details.json).

#### 15. Shadow Construction
- Card: один нейтральный серый слой rgba(94,94,94,0.12), offset1/2, blur12, spread0 px. [DOM](desktop-visual-details.json).
- Текстовая область без shadow; эффекты вне viewport не переносятся в карту видимых решений.

#### 16. Nested Radius
- Card8 px → находящаяся внутри submit4 px; промежуточные wrapper0 px. [DOM](desktop-visual-details.json).
- Inline code3 px находится в текстовом контейнере radius0 px. [DOM](desktop-visual-details.json).

#### 17. Typography System
- Body16/25.6 = line-height1.6; block code14.4/18.72 =1.3. [DOM](desktop-visual-details.json).
- 32/24=1.333; 24/18.72≈1.282; единого геометрического коэффициента не установлено.
- Измеренный max-width1022px; ограничений в `ch` в выбранных элементах не найдено. Это не поиск по всему CSS сайта.

#### 18. Spacing Method
- В выбранных элементах margin/padding; `gap: normal`. [DOM](desktop-visual-details.json).
- Глобальная spacing-система и её базовая единица UNV; частоты `dom.spacingDistribution` включают вложенные элементы и авторские значения.

#### 19. Motion Properties
- Header CSS transition: `box-shadow 0.2s ease-out, transform 0.2s`. [DOM](desktop-visual-details.json).
- Submit: `background-color 0.2s, box-shadow 0.15s ease-in-out`; hover bg `#288b28`. [DOM](desktop-practice-hover.json).
- Факт реального проигрывания всех перечисленных анимаций не проверен; reduced motion UNV.

#### 20. Interaction Details
- Submit после Tab: focused=true, `:focus-visible`=true; outline `none 0px`; box-shadow в разных фазах менялся от прозрачного 0px до rgba(51,204,51,.3)4px и none. Установившийся визуальный индикатор UNV. [DOM](desktop-practice-focus.json).
- `dom.focusVisible=false` означает лишь неудачное обнаружение CSS-правила сборщиком; не опровергает живую проверку. `touch-action:auto` у кнопки. [DOM](desktop-visual-details.json).
- URL содержит lesson/step и `unit`; наблюдались discussion-tab ссылки `thread=solutions`, но они не открывались. [Историческое наблюдение](practice-lesson-snapshots.md).
- Numeric/single empty→disabled наблюдались совместно; multiple unchecked→enabled. Причинное правило включения и post-submit состояния UNV.
