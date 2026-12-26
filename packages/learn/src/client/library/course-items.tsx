import { Button, Tag } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { CourseListPage } from 'dsh-learn/types'

import type { Translate } from '../host-types.ts'
import { courseDiagnosticInstruction } from './course-items-copy.ts'
import { courseItemStyles } from './course-items-style.ts'

type Item = CourseListPage['items'][number]

interface CourseItemsProps {
  items: readonly Item[]
  unreadable: readonly CourseListPage['unreadable'][number][]
  /** Omit outside My Learning; otherwise pass its up to two canonical recent items. */
  recentItems?: readonly Item[]
  onOpen: (item: Item) => void
  t: Translate
}

/** @returns The decorative shared book glyph for navigation and courses without a cover. */
export function LibraryBookIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M1 3a6 6 0 0 1 6.5 0v11A6 6 0 0 0 1 14zm14 0a6 6 0 0 0-6.5 0v11a6 6 0 0 1 6.5 0z"
      />
    </svg>
  )
}

function CourseIcon({ icon }: { icon: Item['icon'] }) {
  return (
    <span className="dsh-learn-course-icon">
      {icon ? <img src={icon.url} alt="" /> : <LibraryBookIcon />}
    </span>
  )
}

function CourseFacts({ item, t }: { item: Item; t: Translate }) {
  const { progressPercent, score, maxScore, passed, passThreshold } = item.metrics
  const belowThreshold = () => (
    <>
      <Tag tone="warning">{t('libraryCourseBelowThreshold')}</Tag>
      <span>{t('libraryCourseThreshold').replace('{threshold}', String(passThreshold))}</span>
    </>
  )
  const diagnosticInstruction = () => (
    <p className="dsh-learn-course-note">{courseDiagnosticInstruction(t, item.title)}</p>
  )
  return (
    <>
      <div className="dsh-learn-course-facts">
        <span>{t('libraryCourseMaterials').replace('{progress}', String(progressPercent))}</span>
        <span>
          {t('libraryCoursePoints')
            .replace('{score}', String(score))
            .replace('{maximum}', String(maxScore))}
        </span>
        {passed ? (
          <Tag tone="success">{t('libraryCoursePassed')}</Tag>
        ) : (
          progressPercent === 100 && belowThreshold()
        )}
        {item.awaitingDiagnostic && <Tag tone="warning">{t('libraryCourseDiagnosticWait')}</Tag>}
      </div>
      {item.awaitingDiagnostic && diagnosticInstruction()}
    </>
  )
}

type CourseEntryProps = Pick<CourseItemsProps, 'onOpen' | 't'> & { item: Item }

function CourseTitleButton({ item, onOpen }: Omit<CourseEntryProps, 't'>) {
  return (
    <Button
      className="dsh-learn-course-title-button"
      type="button"
      onClick={() => {
        onOpen(item)
      }}
    >
      {item.title}
    </Button>
  )
}

function CourseRow({ item, compact, t, onOpen }: CourseEntryProps & { compact: boolean }) {
  const Title = compact ? 'h4' : 'h3'
  return (
    <li
      className={
        compact ? 'dsh-learn-course-row dsh-learn-course-row--compact' : 'dsh-learn-course-row'
      }
    >
      <div className="dsh-learn-course-item-heading">
        <CourseIcon icon={item.icon} />
        <Title className="dsh-learn-course-title">
          <CourseTitleButton item={item} onOpen={onOpen} />
        </Title>
      </div>
      <CourseFacts item={item} t={t} />
      {!compact && (
        <div className="dsh-learn-course-progress" aria-hidden="true">
          <span style={{ inlineSize: `${String(item.metrics.progressPercent)}%` }} />
        </div>
      )}
    </li>
  )
}

function RecentCard({ item, t, onOpen }: CourseEntryProps) {
  const current = item.currentLesson
  const nextLessonTitle = current?.nextLessonTitle
  const lessonNote = (lesson: NonNullable<typeof current>) => (
    <p className="dsh-learn-course-note">
      {nextLessonTitle
        ? t('libraryCourseNextLesson').replace('{title}', () => nextLessonTitle)
        : t('libraryCourseLessonSteps')
            .replace('{done}', String(lesson.completedSteps))
            .replace('{total}', String(lesson.totalSteps))}
    </p>
  )
  return (
    <li className="dsh-learn-course-card">
      <div className="dsh-learn-course-item-heading">
        <h3 className="dsh-learn-course-title">
          <CourseTitleButton item={item} onOpen={onOpen} />
        </h3>
        <CourseIcon icon={item.icon} />
      </div>
      {current && (
        <p className="dsh-learn-course-lesson">
          {current.lesson.number} {current.lesson.title}
        </p>
      )}
      <CourseFacts item={item} t={t} />
      {current && lessonNote(current)}
    </li>
  )
}

/**
 * Render the successful library page without adding navigation or deriving results.
 * @param props - Read-only library data and copy.
 * @param props.items - Healthy items from the current successful page, in order.
 * @param props.unreadable - Unreadable course summaries, separate from the page items.
 * @param props.recentItems - My Learning cards, up to two, omitted for other views.
 * @param props.t - Translator bound to the shared Client locale namespace.
 * @param props.onOpen - Open the course by its title.
 * @returns The course entries.
 */
export function CourseItems({ items, unreadable, recentItems, onOpen, t }: CourseItemsProps) {
  const learning = recentItems !== undefined
  const rowsLabel = t(learning ? 'libraryCourseLearningNow' : 'libraryCourseRows')
  return (
    <>
      <style>{courseItemStyles}</style>
      {recentItems && recentItems.length > 0 && (
        <ul className="dsh-learn-course-cards" role="list" aria-label={t('libraryCourseRecent')}>
          {recentItems.map((item) => (
            <RecentCard key={item.courseId} item={item} onOpen={onOpen} t={t} />
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <>
          {learning && <h3 className="dsh-learn-course-list-heading">{rowsLabel}</h3>}
          <ul className="dsh-learn-course-rows" role="list" aria-label={rowsLabel}>
            {items.map((item) => (
              <CourseRow key={item.courseId} item={item} compact={learning} onOpen={onOpen} t={t} />
            ))}
          </ul>
        </>
      )}
      {unreadable.length > 0 && (
        <ul
          className="dsh-learn-course-rows dsh-learn-course-unreadable"
          role="list"
          aria-label={t('libraryCourseUnreadable')}
        >
          {unreadable.map(({ courseId, title, problem }) => (
            <li key={courseId} className="dsh-learn-course-row">
              {title !== null && <h3 className="dsh-learn-course-title">{title}</h3>}
              {problem === 'newer-version' ? (
                <Tag tone="warning">{t('libraryCourseNewer')}</Tag>
              ) : (
                <Tag tone="danger">{t('libraryCourseDamaged')}</Tag>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
