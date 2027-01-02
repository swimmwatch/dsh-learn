import type { Translate } from '../host-types.ts'

const en = {
  libraryCourseRows: 'Courses',
  libraryCourseLearningNow: 'Learning now',
  libraryCourseRecent: 'Recent courses',
  libraryContinue: 'Continue',
  libraryContinueNamed: 'Continue {title}',
  libraryCourseLessonSteps: 'Completed {done} of {total} steps in the lesson',
  libraryCourseNextLesson: 'Next lesson: {title}',
  libraryCourseMaterials: 'Materials: {progress}%',
  libraryCoursePoints: 'Points: {score} of {maximum}',
  libraryCourseSectionInProgress: 'In progress',
  libraryCourseSectionCompleted: 'Completed',
  libraryCoursePassed: 'Formally passed',
  libraryCourseBelowThreshold: 'Threshold not yet reached',
  libraryCourseThreshold: 'Threshold in points: {threshold}',
  libraryCourseDiagnosticWait: 'Waiting for diagnosis',
  libraryCourseDiagnosticInstruction:
    'To open the lessons, answer a few short questions in DSH chat. “I don’t know” is an answer too. Write to the agent: “Continue the diagnosis for the course {title}”',
  libraryCourseUnreadable: 'Unavailable courses',
  libraryCourseDamaged: 'Course cannot be read',
  libraryCourseNewer: 'Update DSH Learn',
}

const ru: Record<keyof typeof en, string> = {
  libraryCourseRows: 'Курсы',
  libraryCourseLearningNow: 'Прохожу сейчас',
  libraryCourseRecent: 'Недавние курсы',
  libraryContinue: 'Продолжить',
  libraryContinueNamed: 'Продолжить курс {title}',
  libraryCourseLessonSteps: 'Пройдено {done} из {total} шагов урока',
  libraryCourseNextLesson: 'Следующий урок: {title}',
  libraryCourseMaterials: 'Материалы: {progress}%',
  libraryCoursePoints: 'Баллы: {score} из {maximum}',
  libraryCourseSectionInProgress: 'Прохожу',
  libraryCourseSectionCompleted: 'Завершён',
  libraryCoursePassed: 'Формально пройден',
  libraryCourseBelowThreshold: 'Порог пока не достигнут',
  libraryCourseThreshold: 'Порог в баллах: {threshold}',
  libraryCourseDiagnosticWait: 'Ждёт диагностики',
  libraryCourseDiagnosticInstruction:
    'Чтобы открыть уроки, ответьте на короткие вопросы в чате DSH. „Не знаю“ — тоже ответ. Напишите агенту: „Продолжи диагностику курса {title}“',
  libraryCourseUnreadable: 'Недоступные курсы',
  libraryCourseDamaged: 'Курс не читается',
  libraryCourseNewer: 'Обновите DSH Learn',
}

/** Course row and card copy merged into the shared Client locale namespace. */
export const courseItemsDictionaries = { en, ru }

/**
 * @param t - Translate the LIB-56 copy.
 * @param title - Course title, inserted literally.
 * @returns The learner instruction for this course.
 */
export function courseDiagnosticInstruction(t: Translate, title: string): string {
  return t('libraryCourseDiagnosticInstruction').replace('{title}', () => title)
}
