### Step 2 Output — Patterns

#### P1 — Разная плотность навигации и чтения
- **Pattern (INF):** компактный курс слева и более крупный текст справа образуют два ритма одного учебного экрана.
- **Evidence:** sidebar240px, строки 14/22.4 с padding7/14/28; body16/25.6; повторено в Asyncio, Kubernetes и практике. [Measure 10,12](analysis-measure.md), [DOM](desktop-visual-details.json).
- **Design Goal (INF):** удерживать положение в курсе, пока внимание направлено на один шаг; длинные имена приходится обрезать.

#### P2 — Ограниченная ширина материала при изменяемом окружении
- **Pattern (INF):** desktop-контент центрируется до max-width1022px; при освобождении sidebar меняется позиция, а не ширина чтения.
- **Evidence:** pinned x321.5/w1022 → unpinned x201.5/w1022; при viewport768/375 width693/328px. [Measure 10](analysis-measure.md), [DOM](desktop-navigation-unpinned.json).
- **Design Goal (INF):** сохранять форму материала при переключении навигации; сама граница 1022px допускает длинные текстовые строки.

#### P3 — Раздельные ритмы прозы и кода
- **Pattern (INF):** проза использует Roboto16/25.6, код — JetBrains Mono14.4/18.72 и отдельную поверхность.
- **Evidence:** повторение на Asyncio и Kubernetes; code background#f3f4f6, padding7.2/14.4px; inline border#ecedf1. [Measure 2,9,17](analysis-measure.md), [DOM](desktop-visual-details.json).
- **Design Goal (INF):** отличать исполняемые фрагменты от объяснения; более плотный код экономит высоту, но не гарантирует удобство на 375px.

#### P4 — Карточка у места ответа, плоский документ у объяснения
- **Pattern (INF):** условие предшествует отдельной карточке формы; основной текст не оборачивается в каскад карточек.
- **Evidence:** text container radius0/shadow none; response card radius8px/padding24px/border1px#eaeaea/shadow1 2 12 rgba(94,94,94,.12); submit radius4px/h42px. [Measure 5,6,8,16](analysis-measure.md), [DOM](desktop-visual-details.json).
- **Design Goal (INF):** пространственно обозначить место действия; карточка требует дополнительной ширины и высоты на узком экране.

#### P5 — Цвет обозначает действие и положение
- **Pattern (INF):** основные площади белые/тёмно-серые; зелёный и синий концентрируются в управляющих элементах и ссылках.
- **Evidence:** body#fff/text#222/header#222/code#f3f4f6; submit#54ad54→hover#288b28; links#4485ed. [Measure 1,14](analysis-measure.md), [снимок](../screenshots/desktop-multiple.jpeg).
- **Design Goal (INF):** отделять действие от текста и связи от прозы; одинаковый зелёный у разных смыслов нельзя считать однозначной семантикой результата.

#### P6 — Общий контейнер при авторской вариативности
- **Pattern (INF):** общий shell и body16/25.6 повторяются, но заголовки и иллюстрации следуют конкретному материалу.
- **Evidence:** Asyncio h1=32px/center; Kubernetes h2=24px/start, отдельные завершающие h2=center; изображения имеют разные пропорции 3.51:1 и 4.70:1. [Measure 3,7,13](analysis-measure.md), [DOM](desktop-visual-details.json).
- **Design Goal (INF):** поддерживать различный учебный контент без единого шаблона для каждой лекции; визуальная последовательность зависит также от автора.

#### P7 — На узком экране приоритет у одного шага
- **Pattern (INF):** при 768 и 375px материал занимает доступную ширину, desktop-дерево и strip ссылок не присутствуют в текущем DOM.
- **Evidence:** text width693/328px, x30/16px; mobile exposes step number and two unnamed controls; исследованное Menu открывает глобальную навигацию. [Measure 10,20](analysis-measure.md), [DOM](mobile-text-375.json).
- **Design Goal (INF):** освободить площадь для чтения; цена — менее заметный путь к структуре курса. Альтернативный вход в этой выборке не найден, отсутствие на платформе не доказано.
