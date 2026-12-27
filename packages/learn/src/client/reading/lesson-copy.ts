import type { ProgramNotice } from './index.ts'

export const programNoticeCopy: Record<ProgramNotice, string> = {
  missing: 'programCourseMissing',
  deleting: 'programCourseDeleting',
  'target-unavailable': 'lessonTargetUnavailable',
}

export const lessonDictionaries = {
  en: {
    lessonSteps: 'Lesson steps',
    lessonStepsCompleted: '{done} of {total} steps completed',
    lessonPointsEarned: '{score} of {max} points earned',
    lessonMarker: 'Step {position} of {total}',
    lessonMarkerText: 'text',
    lessonMarkerVideo: 'video',
    lessonMarkerExercise: 'exercise',
    lessonMarkerCurrent: 'current',
    lessonMarkerCompleted: 'completed',
    lessonMarkerIncomplete: 'not completed',
    outlineTitle: 'Course outline',
    outlineUnpin: 'Unpin course outline',
    outlineProgress: 'Course progress',
    outlineCourseProgress: 'Course progress: {progress}%',
    outlineModuleProgress: 'Module progress: {module}',
    outlineCurrentModule: 'Contains the current lesson',
    outlineNotPrepared: 'Module not prepared',
    outlineLoading: 'Loading lessons…',
    outlineLoadFailed: 'Could not load lessons',
    outlineUnreadable: 'Course outline unavailable',
    outlineFailureHint:
      'The course outline is unavailable. Your current lesson and results have not changed.',
    outlineUnreadableHint:
      'Open the course again after the data is recovered or after updating DSH Learn.',
    lessonTargetUnavailable: 'That lesson or step is no longer available.',
  },
  ru: {
    lessonSteps: 'Шаги урока',
    lessonStepsCompleted: 'Пройдено шагов: {done} из {total}',
    lessonPointsEarned: 'Получено баллов: {score} из {max}',
    lessonMarker: 'Шаг {position} из {total}',
    lessonMarkerText: 'текст',
    lessonMarkerVideo: 'видео',
    lessonMarkerExercise: 'задание',
    lessonMarkerCurrent: 'текущий',
    lessonMarkerCompleted: 'пройден',
    lessonMarkerIncomplete: 'не пройден',
    outlineTitle: 'Оглавление курса',
    outlineUnpin: 'Открепить оглавление курса',
    outlineProgress: 'Прогресс по курсу',
    outlineCourseProgress: 'Прогресс по курсу: {progress}%',
    outlineModuleProgress: 'Прогресс по модулю: {module}',
    outlineCurrentModule: 'Содержит текущий урок',
    outlineNotPrepared: 'Модуль не подготовлен',
    outlineLoading: 'Загрузка уроков…',
    outlineLoadFailed: 'Не удалось загрузить уроки',
    outlineUnreadable: 'Оглавление курса недоступно',
    outlineFailureHint:
      'Оглавление курса пока недоступно. Текущий урок и прежние результаты не изменились.',
    outlineUnreadableHint:
      'Откройте курс снова после восстановления данных или обновления DSH Learn.',
    lessonTargetUnavailable: 'Этот урок или шаг больше недоступен.',
  },
}
