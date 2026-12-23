# Design Map

## Spacing Scale
- OBS: 2, 5, 6, 7, 7.2, 12, 14, 14.4, 16, 18.72, 19.92, 20, 21.44, 24, 26, 28 px; base_unit=null (UNV). [Desktop DOM](evidence/desktop-visual-details.json), [tablet wrapper](evidence/tablet-text-768.json), [mobile wrapper](evidence/mobile-text-375.json).
- Body/pre margin16px 0; answer padding24px; submit12px 24px; sidebar lesson7px 14px 7px 28px. [DOM](evidence/desktop-multiple.json).

## Font Hierarchy
- OBS: локальные авторские заголовки Roboto: h1 32/51.2 700; h2 24/38.4 700; h3 18.72/29.952 700; body16/25.6 400; navigation14/22.4 400. [DOM](evidence/desktop-visual-details.json).
- OBS: JetBrains Mono block14.4/18.72 400; inline14.4/23.04 400; editor14/21 400. [Text](evidence/desktop-visual-details.json), [editor](evidence/desktop-code.json).

## Color Palette
- OBS: background#ffffff; text/header#222222; code#f3f4f6; inline-border#ecedf1; card-border#eaeaea. [DOM](evidence/desktop-visual-details.json).
- OBS: functional-link#4485ed; functional-submit#54ad54; hover#288b28. [Hover](evidence/desktop-practice-hover.json).
- UNV: official Stepik tokens=null; brand-palette attribution=null.

## Image Ratios
- OBS: video1022×574.875px and350×196.875px, 16:9. [Desktop](evidence/desktop-video-initial.json), [mobile](evidence/mobile-video-375.json).
- OBS: local course illustration natural957×273, 3.51:1; desktop736×209.95px, mobile328×93.56px. [Desktop](evidence/desktop-text-kubernetes-2.json), [mobile](evidence/mobile-text-375.json).

## Component Tokens
- OBS: header50px; sidebar240px; text max-width1022px; pinned x321.5px, unpinned x201.5px. [Desktop](evidence/desktop-navigation.json), [unpinned](evidence/desktop-navigation-unpinned.json).
- OBS: text width693px at768px viewport; 328px at375px viewport. [Tablet](evidence/tablet-text-768.json), [mobile](evidence/mobile-text-375.json).
- OBS: card1022×244.78125px, radius8px, border1px#eaeaea, padding24px, shadow1px 2px 12px 0 rgba(94,94,94,.12); submit232.6484375×42px/radius4px. [DOM](evidence/desktop-visual-details.json).
- UNV: shared CSS column count=null; universal gutter=null; exact breakpoint=null.

---

# Taste DNA

Все Trigger/Decision/Reason ниже — INF: интерпретация ограниченной выборки, не документированное намерение команды Stepik. Evidence — OBS. CSS-значения в JSON-поле `tokens` являются наблюдениями; применять их как внутренние токены Stepik или DSH нельзя. Анализ охватывает 12 различных поверхностей с изображениями; полные лекции не экспортировались.

### Постоянный контекст требует площади

- **Trigger**: ученик читает шаг внутри многоуровневой программы и может сменить тему.
- **Decision**: desktop держит дерево240px рядом с материалом, принимая сокращение доступного поля; допустимая альтернатива — дерево по запросу и более свободная рабочая область.
- **Reason**: взгляд на соседние уроки позволяет сохранять положение без отдельного перехода; длинные названия в240px приходится обрезать. На узких экранах этот компромисс меняется.
- **Evidence**: sidebar240px/строки14px; Unpin→width0, x контента321.5→201.5 при w1022; mobile дерево не присутствует в проверенном DOM. [P1/P2/P7](evidence/analysis-pattern.md), [DOM](evidence/desktop-navigation-unpinned.json), [mobile](evidence/mobile-text-375.json).

### Лекция остаётся документом (Restraint)

- **Trigger**: нужно отделить объяснение от места, где ученик вводит ответ.
- **Decision**: наблюдаемая лекция группируется заголовками, абзацами и пробелами; карточка появляется у формы. Альтернатива — самостоятельная карточка для каждого смыслового фрагмента.
- **Reason**: плоский документ сохраняет непрерывность чтения и не добавляет повторяющиеся рамки; цена — автор должен сам ясно разделить части длинного текста.
- **Evidence**: text radius0/shadow none, p16/25.6 и margin16px; answer card8px, border1px#eaeaea, padding24px и один shadow1 2 12 rgba(94,94,94,.12). [P3/P4](evidence/analysis-pattern.md), [DOM](evidence/desktop-visual-details.json), [снимок](screenshots/desktop-multiple.jpeg).

### Одна широкая поверхность для разных материалов

- **Trigger**: в одном курсе чередуются текст, длинные команды, таблицы, изображения и видео.
- **Decision**: сохранена общая максимальная ширина1022px вместо отдельной более узкой колонки для прозы. На768/375px ширина уменьшается до693/328px.
- **Reason**: таблица и код получают место, а переход между форматами меньше меняет композицию; цена — длинные строки абзацев на desktop и локальный горизонтальный скролл кода на узком экране.
- **Evidence**: .step-inner max-width1022px на двух текстовых курсах и условии; video1022×574.875; table1022px; body16/25.6. [P2/P3/P6](evidence/analysis-pattern.md), [DOM](evidence/desktop-visual-details.json), [video](evidence/desktop-video-initial.json), [mobile](evidence/mobile-text-375.json).

### Кнопка имеет меньший контур, чем её задача

- **Trigger**: внутри карточки есть несколько полей и одно действие проверки.
- **Decision**: card radius8px/padding24px и submit radius4px/h42px дают вложенную иерархию; допустимая альтернатива — одинаковый радиус всех контейнеров и более плоское действие.
- **Reason**: карточка объединяет ответ, а меньшая залитая кнопка обозначает конкретное действие; цена — форма теряет48px ширины на внутренних отступах, что заметно на375px.
- **Evidence**: .attempt-wrapper__content1022×244.78, radius8px; .attempt-wrapper-button232.65×42, radius4px, padding12/24px, bg#54ad54 и hover#288b28. [P4/P5](evidence/analysis-pattern.md), [DOM](evidence/desktop-visual-details.json), [mobile](evidence/mobile-multiple-375.json).

