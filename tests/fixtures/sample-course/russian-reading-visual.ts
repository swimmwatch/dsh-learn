import { READING_COURSE_ID_STRIDE, readingRecordId } from './russian-reading-data.ts'

interface VisualCourseFacts {
  section: 'in-progress' | 'completed'
  progressPercent: number
  score: number
  maxScore: number
  lastActivityAt: string | null
}

const boardRows = [
  ['in-progress', 16, 18, 100, '2026-02-20T12:00:00.000Z'], // Python: от основ к практике
  ['in-progress', 60, 24, 40, '2026-02-20T11:00:00.000Z'], // SQL
  ['in-progress', 30, 6, 10, null], // Композиция текста
  ['in-progress', 45, 18, 44, null], // Kubernetes и Helm
  ['in-progress', 20, 8, 50, null], // Алгоритмы
  ['in-progress', 72, 29, 40, null], // Git
  ['in-progress', 35, 14, 40, null], // Английский для IT
  ['in-progress', 50, 20, 40, null], // Статистика
  ['in-progress', 0, 0, 30, null], // REST API
  ['in-progress', 65, 26, 40, null], // Linux
  ['completed', 100, 20, 20, null], // Введение в Python
  ['completed', 100, 18, 20, null], // Командная строка
] as const

// Presentation data for the opted-in, page-local browser scenario only. Never apply this map
// during fixture publication or use it as expected evidence for the unchanged native reads.
export const russianReadingVisualByCourseId: ReadonlyMap<string, VisualCourseFacts> = new Map(
  boardRows.map(([section, progressPercent, score, maxScore, lastActivityAt], index) => [
    readingRecordId(index * READING_COURSE_ID_STRIDE),
    { section, progressPercent, score, maxScore, lastActivityAt },
  ]),
)
