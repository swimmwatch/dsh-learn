import type { CourseListPage } from '../../../packages/learn/src/host/types.ts'
import {
  pythonAsyncLessonTitle,
  readingCourseKeys,
  readingCourseSlot,
  readingLessonSlot,
  readingModuleSlot,
  readingRecordId,
  sqlGroupingLessonTitle,
} from './russian-reading-data.ts'

interface VisualCourseFacts {
  section: 'in-progress' | 'completed'
  progressPercent: number
  score: number
  maxScore: number
  lastActivityAt: string | null
  currentLesson: CourseListPage['items'][number]['currentLesson']
}

function lessonAddress(key: number, modulePosition: number, lessonPosition: number) {
  const moduleSlot = readingModuleSlot(readingCourseSlot(key), modulePosition)
  return {
    moduleId: readingRecordId(moduleSlot),
    lessonId: readingRecordId(readingLessonSlot(moduleSlot, lessonPosition)),
  }
}

const boardRows = [
  [
    readingCourseKeys.python,
    'in-progress',
    16,
    18,
    100,
    '2026-02-20T12:00:00.000Z',
    {
      lesson: {
        ...lessonAddress(readingCourseKeys.python, 2, 1),
        number: '2.1',
        title: pythonAsyncLessonTitle,
      },
      completedSteps: 2,
      totalSteps: 6,
      nextLessonTitle: null,
    },
  ],
  [
    readingCourseKeys.sql,
    'in-progress',
    60,
    24,
    40,
    '2026-02-20T11:00:00.000Z',
    {
      lesson: {
        ...lessonAddress(readingCourseKeys.sql, 1, 1),
        number: '', // The S1 board shows only the title on this card.
        title: sqlGroupingLessonTitle,
      },
      completedSteps: 1,
      totalSteps: 1,
      nextLessonTitle: 'объединение таблиц',
    },
  ],
  [readingCourseKeys.composition, 'in-progress', 30, 6, 10, null],
  [readingCourseKeys.kubernetes, 'in-progress', 45, 18, 44, null],
  [readingCourseKeys.algorithms, 'in-progress', 20, 8, 50, null],
  [readingCourseKeys.git, 'in-progress', 72, 29, 40, null],
  [readingCourseKeys.english, 'in-progress', 35, 14, 40, null],
  [readingCourseKeys.statistics, 'in-progress', 50, 20, 40, null],
  [readingCourseKeys.rest, 'in-progress', 0, 0, 30, null],
  [readingCourseKeys.linux, 'in-progress', 65, 26, 40, null],
  [readingCourseKeys.pythonIntro, 'completed', 100, 20, 20, null],
  [readingCourseKeys.commandLine, 'completed', 100, 18, 20, null],
] as const

// Presentation data for the opted-in, page-local browser scenario only. Never apply this map
// during fixture publication or use it as expected evidence for the unchanged native reads.
export const russianReadingVisualByCourseId: ReadonlyMap<string, VisualCourseFacts> = new Map(
  boardRows.map(
    ([key, section, progressPercent, score, maxScore, lastActivityAt, currentLesson = null]) => [
      readingRecordId(readingCourseSlot(key)),
      { section, progressPercent, score, maxScore, lastActivityAt, currentLesson },
    ],
  ),
)
