import type { CourseView } from 'dsh-learn/types'

const en = {
  libraryAbout: 'About the Course',
  libraryAboutNamed: 'About the Course: {title}',
  libraryAboutBack: 'Back to Courses',
  libraryAboutContent: 'Content',
  libraryAboutCourseContent: 'Course Content',
  libraryAboutDetailedProgram: 'Detailed Program',
  libraryAboutIncludes: 'The course includes',
  libraryAboutLocale: 'en',
  libraryAboutModulesOne: '{count} module',
  libraryAboutModulesFew: '{count} modules',
  libraryAboutModulesOther: '{count} modules',
  libraryAboutLessonsOne: '{count} prepared lesson',
  libraryAboutLessonsFew: '{count} prepared lessons',
  libraryAboutLessonsOther: '{count} prepared lessons',
  libraryAboutStepsOne: '{count} prepared step',
  libraryAboutStepsFew: '{count} prepared steps',
  libraryAboutStepsOther: '{count} prepared steps',
  libraryAboutPrepared: 'Prepared {prepared} of {total} modules',
  libraryAboutThreshold: 'Passing threshold: {threshold} / {maximum} points',
  libraryAboutUnreachable:
    'Passing is not yet possible: prepared modules offer {prepared} points, threshold {threshold}',
  libraryAboutNoDescription: 'No description has been added yet',
  libraryAboutTopics: 'Course Topics',
  libraryAboutTopicNotPrepared: 'Not prepared',
  libraryAboutTopicPreparing: 'Preparing',
  libraryAboutTopicStopped: 'Preparation stopped',
  libraryAboutTopicFailed: 'Preparation failed',
  libraryAboutOutcomes: 'What You Will Learn',
  libraryAboutAudience: 'Who This Course Is For',
  libraryAboutPrerequisites: 'Prerequisites',
  libraryAboutLearningFlow: 'How Learning Works',
  libraryAboutCopyCode: 'Copy code',
  libraryAboutCopiedCode: 'Copied',
  libraryAboutFootnotes: 'Footnotes',
}

const ru: Record<keyof typeof en, string> = {
  libraryAbout: 'О курсе',
  libraryAboutNamed: 'О курсе: {title}',
  libraryAboutBack: 'К курсам',
  libraryAboutContent: 'Содержание',
  libraryAboutCourseContent: 'Содержание курса',
  libraryAboutDetailedProgram: 'Подробная программа',
  libraryAboutIncludes: 'В курс входят',
  libraryAboutLocale: 'ru',
  libraryAboutModulesOne: '{count} модуль',
  libraryAboutModulesFew: '{count} модуля',
  libraryAboutModulesOther: '{count} модулей',
  libraryAboutLessonsOne: '{count} подготовленный урок',
  libraryAboutLessonsFew: '{count} подготовленных урока',
  libraryAboutLessonsOther: '{count} подготовленных уроков',
  libraryAboutStepsOne: '{count} подготовленный шаг',
  libraryAboutStepsFew: '{count} подготовленных шага',
  libraryAboutStepsOther: '{count} подготовленных шагов',
  libraryAboutPrepared: 'Подготовлено {prepared} из {total} модулей',
  libraryAboutThreshold: 'Порог зачёта: {threshold} / {maximum} баллов',
  libraryAboutUnreachable:
    'Прохождение пока недостижимо: в подготовленных модулях {prepared} баллов, порог {threshold}',
  libraryAboutNoDescription: 'Описание пока не добавлено',
  libraryAboutTopics: 'Темы курса',
  libraryAboutTopicNotPrepared: 'Не подготовлен',
  libraryAboutTopicPreparing: 'Подготовка',
  libraryAboutTopicStopped: 'Подготовка остановлена',
  libraryAboutTopicFailed: 'Ошибка подготовки',
  libraryAboutOutcomes: 'Чему вы научитесь',
  libraryAboutAudience: 'Для кого этот курс',
  libraryAboutPrerequisites: 'Начальные требования',
  libraryAboutLearningFlow: 'Как устроено обучение',
  libraryAboutCopyCode: 'Копировать код',
  libraryAboutCopiedCode: 'Скопировано',
  libraryAboutFootnotes: 'Сноски',
}

/** About copy merged into the shared Client locale namespace. */
export const aboutDictionaries = { en, ru }

/** Heading order for the five stored fields, separate from the plan topics. */
export const aboutDescriptionSections = [
  ['about', 'libraryAbout'],
  ['outcomes', 'libraryAboutOutcomes'],
  ['audience', 'libraryAboutAudience'],
  ['prerequisites', 'libraryAboutPrerequisites'],
  ['learningFlow', 'libraryAboutLearningFlow'],
] as const satisfies readonly [keyof NonNullable<CourseView['description']>, keyof typeof en][]

/** Localized captions for topic states that have a caption. */
export const aboutTopicCaptions = {
  'not-prepared': 'libraryAboutTopicNotPrepared',
  preparing: 'libraryAboutTopicPreparing',
  'preparation-stopped': 'libraryAboutTopicStopped',
  'preparation-failed': 'libraryAboutTopicFailed',
} as const satisfies Record<
  Exclude<CourseView['topics'][number]['caption'], 'none'>,
  keyof typeof en
>

/** Localized count messages for the facts in the About summary. */
export const aboutCountMessages = {
  modules: {
    one: 'libraryAboutModulesOne',
    few: 'libraryAboutModulesFew',
    other: 'libraryAboutModulesOther',
  },
  preparedLessons: {
    one: 'libraryAboutLessonsOne',
    few: 'libraryAboutLessonsFew',
    other: 'libraryAboutLessonsOther',
  },
  preparedSteps: {
    one: 'libraryAboutStepsOne',
    few: 'libraryAboutStepsFew',
    other: 'libraryAboutStepsOther',
  },
} as const satisfies Record<string, Record<'one' | 'few' | 'other', keyof typeof en>>
