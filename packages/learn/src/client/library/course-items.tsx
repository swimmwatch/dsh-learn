import { Button, Tag } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { CourseListPage } from 'dsh-learn/types'
import type { ReactElement } from 'react'

import type { Translate } from '../host-types.ts'
import { courseDiagnosticInstruction } from './course-items-copy.ts'
import { courseItemStyles } from './course-items-style.ts'

type Item = CourseListPage['items'][number]

interface CourseItemsProps {
  items: readonly Item[]
  unreadable: readonly CourseListPage['unreadable'][number][]
  /** Omit outside My Learning; otherwise pass its up to two canonical recent items. */
  recentItems?: readonly Item[]
  beforeRows?: ReactElement | null
  t: Translate
  onOpenAbout: (item: Item, source: HTMLButtonElement, rowId: string) => void
  onContinue?: ((item: Item) => void) | undefined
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

/**
 * @param props - Icon metadata.
 * @param props.icon - Supplied course cover, or null for the shared glyph.
 * @returns The decorative course icon.
 */
export function CourseIcon({ icon }: { icon: Item['icon'] }) {
  return (
    <span className="dsh-learn-course-icon">
      {icon ? <img src={icon.url} alt="" /> : <LibraryBookIcon />}
    </span>
  )
}

/**
 * Distinguish finishing the material from passing the course. A diagnostic can still block
 * continuation independently of either progress or score, so its guidance remains separate.
 * @param props - Facts and translations supplied by the library surface.
 * @param props.item - Course metrics and diagnostic status from the same projection.
 * @param props.t - Course status labels in the current locale.
 * @param props.showSection - Show the supplied section on list rows, not recent cards.
 * @returns Textual facts shared by list and recent-course presentations.
 */
function CourseFacts({
  item,
  t,
  showSection = false,
}: {
  item: Item
  t: Translate
  showSection?: boolean
}) {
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
        <span className={showSection ? 'dsh-learn-course-materials' : undefined}>
          {t('libraryCourseMaterials').replace('{progress}', String(progressPercent))}
        </span>
        <span>
          {t('libraryCoursePoints')
            .replace('{score}', String(score))
            .replace('{maximum}', String(maxScore))}
        </span>
        {showSection && (
          <span>
            {t(
              item.section === 'completed'
                ? 'libraryCourseSectionCompleted'
                : 'libraryCourseSectionInProgress',
            )}
          </span>
        )}
        {passed ? (
          <Tag tone="success" className="dsh-learn-course-passed">
            {t('libraryCoursePassed')}
          </Tag>
        ) : (
          progressPercent === 100 && belowThreshold()
        )}
        {item.awaitingDiagnostic && <Tag tone="warning">{t('libraryCourseDiagnosticWait')}</Tag>}
      </div>
      {item.awaitingDiagnostic && diagnosticInstruction()}
    </>
  )
}

type EntryProps = Pick<CourseItemsProps, 't' | 'onOpenAbout' | 'onContinue'> & { item: Item }

/**
 * Distinguish both controls in both lists even when the same course appears twice.
 * @param props - The course entry, action and precise variant to restore.
 * @param props.item - The addressed course.
 * @param props.t - Translator for the action label.
 * @param props.onOpenAbout - Receives the opener and its stable identity.
 * @param props.title - Whether this control is the course title rather than the About action.
 * @param props.recent - Whether this control belongs to the recent list.
 * @returns The About entry control with a stable return identity.
 */
function AboutButton({
  item,
  t,
  onOpenAbout,
  title = false,
  recent = false,
}: EntryProps & { title?: boolean; recent?: boolean }) {
  const rowId = JSON.stringify([item.courseId, recent, title])
  const isRowAboutAction = !title && !recent
  return (
    <Button
      type="button"
      variant={isRowAboutAction ? 'outline' : 'ghost'}
      size={isRowAboutAction ? 'md' : 'sm'}
      className={title ? 'dsh-learn-course-title-action' : 'dsh-learn-course-about-action'}
      aria-label={title ? undefined : t('libraryAboutNamed').replace('{title}', () => item.title)}
      data-dsh-learn-return-row={rowId}
      onClick={(event) => {
        onOpenAbout(item, event.currentTarget, rowId)
      }}
    >
      {title ? item.title : t('libraryAbout')}
    </Button>
  )
}

/**
 * Keep the compact arrow in the visible label's text run, not as a separate glyph node.
 * @param props - The confirmed entry, translator and navigation action.
 * @param props.item - The addressed course.
 * @param props.t - Translator for the action label and explicit accessible name.
 * @param props.onContinue - Open the confirmed destination from this copy.
 * @param props.compact - Whether the button belongs to a compact library row.
 * @returns The native Continue button when the entry is eligible.
 */
function ContinueButton({
  item,
  t,
  onContinue,
  compact = false,
}: Pick<EntryProps, 'item' | 't' | 'onContinue'> & { compact?: boolean }) {
  if (!item.canContinue || !onContinue) return null
  const label = t('libraryContinue')
  return (
    <Button
      type="button"
      variant={compact ? 'ghost' : 'primary'}
      size={compact ? 'sm' : 'md'}
      className="dsh-learn-course-continue"
      aria-label={t('libraryContinueNamed').replace('{title}', () => item.title)}
      onClick={() => {
        onContinue(item)
      }}
    >
      {compact ? `${label} →` : label}
    </Button>
  )
}

/**
 * Keep the existing cover, title and details; add Continue only within the row's action area.
 * @param props - Confirmed row and the window's navigation actions.
 * @param props.item - The listed course and its eligibility.
 * @param props.compact - Whether the row belongs to My Learning.
 * @param props.t - Locale for row actions and course facts.
 * @param props.onOpenAbout - Open the course description from this copy.
 * @param props.onContinue - Open the confirmed destination from this copy.
 * @returns One row of the current list.
 */
function CourseRow({
  item,
  compact,
  t,
  onOpenAbout,
  onContinue,
}: EntryProps & { compact: boolean }) {
  const Title = compact ? 'h4' : 'h3'
  return (
    <li className={`dsh-learn-course-row dsh-learn-course-row--${compact ? 'compact' : 'full'}`}>
      <CourseIcon icon={item.icon} />
      <Title className="dsh-learn-course-title">
        <AboutButton item={item} t={t} onOpenAbout={onOpenAbout} title />
      </Title>
      <div className="dsh-learn-course-row-details">
        <CourseFacts item={item} t={t} showSection />
        {!compact && (
          <div className="dsh-learn-course-progress" aria-hidden="true">
            <span style={{ inlineSize: `${String(item.metrics.progressPercent)}%` }} />
          </div>
        )}
      </div>
      <div className="dsh-learn-course-actions">
        <ContinueButton item={item} t={t} onContinue={onContinue} compact={compact} />
        {(!compact || !item.canContinue || !onContinue) && (
          <AboutButton item={item} t={t} onOpenAbout={onOpenAbout} />
        )}
      </div>
    </li>
  )
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Renders an already selected lesson with supplied next title or step counts.
function RecentCard({ item, t, onOpenAbout, onContinue }: EntryProps) {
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
          <AboutButton item={item} t={t} onOpenAbout={onOpenAbout} recent title />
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
      {item.canContinue && onContinue ? (
        <ContinueButton item={item} t={t} onContinue={onContinue} />
      ) : (
        <AboutButton item={item} t={t} onOpenAbout={onOpenAbout} recent />
      )}
    </li>
  )
}

/**
 * Render the successful library page without deriving course results.
 * @param props - Read-only library data and copy.
 * @param props.items - Healthy items from the current successful page, in order.
 * @param props.unreadable - Unreadable course summaries, separate from the page items.
 * @param props.recentItems - My Learning cards, up to two, omitted for other views.
 * @param props.beforeRows - Page controls after the heading and before the entries.
 * @param props.t - Translator bound to the shared Client locale namespace.
 * @param props.onOpenAbout - Open the selected item from this copy's control.
 * @param props.onContinue - Continue the eligible row or recent card from this copy.
 * @returns The read-only course entries.
 */
export function CourseItems({
  items,
  unreadable,
  recentItems,
  beforeRows = null,
  t,
  onOpenAbout,
  onContinue,
}: CourseItemsProps) {
  const learning = recentItems !== undefined
  const hasRows = items.length > 0
  const showHeading = learning && (hasRows || beforeRows !== null)
  const rowsLabel = t(learning ? 'libraryCourseLearningNow' : 'libraryCourseRows')
  return (
    <>
      <style>{courseItemStyles}</style>
      {recentItems && (
        <div className="dsh-learn-recent-area">
          {recentItems.length > 0 && (
            <ul
              className="dsh-learn-course-cards"
              role="list"
              aria-label={t('libraryCourseRecent')}
            >
              {recentItems.map((item) => (
                <RecentCard
                  key={item.courseId}
                  item={item}
                  t={t}
                  onOpenAbout={onOpenAbout}
                  onContinue={onContinue}
                />
              ))}
            </ul>
          )}
        </div>
      )}
      {showHeading && <h3 className="dsh-learn-course-list-heading">{rowsLabel}</h3>}
      {beforeRows}
      {hasRows && (
        <ul className="dsh-learn-course-rows" role="list" aria-label={rowsLabel}>
          {items.map((item) => (
            <CourseRow
              key={item.courseId}
              item={item}
              compact={learning}
              t={t}
              onOpenAbout={onOpenAbout}
              onContinue={onContinue}
            />
          ))}
        </ul>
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
