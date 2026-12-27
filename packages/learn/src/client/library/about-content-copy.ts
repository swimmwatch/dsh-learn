const en = {
  libraryAbout: 'About the Course',
  libraryAboutNamed: 'About the Course: {title}',
  libraryAboutBack: 'Back to Courses',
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
}

const ru: Record<keyof typeof en, string> = {
  libraryAbout: 'О курсе',
  libraryAboutNamed: 'О курсе: {title}',
  libraryAboutBack: 'К курсам',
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
}

/** About copy merged into the shared Client locale namespace. */
export const aboutDictionaries = { en, ru }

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
