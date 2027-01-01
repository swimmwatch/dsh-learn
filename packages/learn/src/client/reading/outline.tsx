import {
  Button,
  DisclosureRow,
  IconChevronDownOutlineRegular,
  IconPinFillMedium,
  IconWarningOutlineMedium,
  StateDot,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ModuleView, ProgramView } from 'dsh-learn/types'
import { type RefCallback, useCallback, useLayoutEffect, useRef, useState } from 'react'

import type { Translate } from '../host-types.ts'
import type { ProgramRoute } from './index.ts'

type OutlineRead = NonNullable<ProgramRoute['refreshFailure']>['kind']

interface OutlineProps {
  t: Translate
  program: ProgramView | undefined
  title: string
  target: ProgramRoute['target']
  onOutlineRef: RefCallback<HTMLElement>
  onUnpin: (() => void) | undefined
  onLesson: (moduleId: string, lessonId: string) => void
  failure: OutlineRead | undefined
  pending: boolean
  onRetry: () => void
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Projects the supplied failure and pending flag; it owns no retry or outline state.
function FailedOutline({
  t,
  failure,
  overlay,
  pending,
  onRetry,
}: Pick<OutlineProps, 't' | 'pending' | 'onRetry'> & { failure: OutlineRead; overlay: boolean }) {
  const unreadable = failure === 'unreadable'
  const title = t(unreadable ? 'outlineUnreadable' : 'outlineLoadFailed')
  return (
    <div className="dsh-learn-outline-failure">
      <div role="alert">
        <h3>
          {overlay ? (
            <>
              <IconWarningOutlineMedium size={20} aria-hidden="true" />
              <span>{title}</span>
            </>
          ) : (
            <>
              <StateDot state="error" /> {title}
            </>
          )}
        </h3>
        <p>
          {t('outlineFailureHint')}
          {overlay && ` ${t('outlineCloseMenuHint')}`}
        </p>
        {unreadable && <p>{t('outlineUnreadableHint')}</p>}
      </div>
      {failure === 'retryable' && (
        <Button variant="primary" disabled={pending} onClick={onRetry}>
          {t('libraryRetry')}
        </Button>
      )}
    </div>
  )
}

/**
 * Preserve the current module indicator when its lesson list is folded; folding is local
 * presentation and must not clear the selected lesson in the window.
 * @param props - Outline projection and window-owned navigation.
 * @param props.t - Outline labels for the current locale.
 * @param props.module - Published module and the lessons it can expose.
 * @param props.target - Current reading target, independent of expansion.
 * @param props.onLesson - Select a lesson by its module and lesson identity.
 * @returns The module row, including a disclosure only when there are prepared lessons.
 */
function OutlineModule({
  t,
  module,
  target,
  onLesson,
}: Pick<OutlineProps, 't' | 'onLesson'> & {
  module: ModuleView
  target: OutlineProps['target']
}) {
  const [expanded, setExpanded] = useState(true)
  const title = `${module.number}. ${module.title}`
  const prepared = module.readiness === 'prepared'
  const expandable = prepared && module.lessons.length > 0
  const foldedCurrent = !expanded && target?.moduleId === module.moduleId
  return (
    <li className="dsh-learn-outline-module">
      <span
        className="dsh-learn-module-progress"
        role="meter"
        aria-label={t('outlineModuleProgress').replace('{module}', () => title)}
        aria-valuenow={module.progressPercent}
      >
        <span aria-hidden="true" style={{ blockSize: `${String(module.progressPercent)}%` }} />
      </span>
      <DisclosureRow
        title={title}
        icon={expandable ? <IconChevronDownOutlineRegular aria-hidden="true" /> : undefined}
        open={expanded}
        expandable={expandable}
        expandOnRowClick
        previewChevron={false}
        rowClassName="dsh-learn-module-toggle"
        leadingClassName="dsh-learn-module-chevron"
        contentLayoutClassName="dsh-learn-module-layout"
        titleClassName="dsh-learn-module-title"
        collapsedContent={foldedCurrent ? <span>{t('outlineCurrentModule')}</span> : undefined}
        onToggle={() => {
          setExpanded(!expanded)
        }}
      >
        {expandable && (
          <ol role="list" className="dsh-learn-outline-lessons">
            {module.lessons.map((lesson) => {
              const current = lesson.lessonId === target?.lesson.lessonId
              return (
                <li key={lesson.lessonId}>
                  <Button
                    className="dsh-learn-outline-lesson"
                    variant={current ? 'primary' : 'ghost'}
                    aria-current={current ? 'page' : undefined}
                    onClick={() => {
                      onLesson(module.moduleId, lesson.lessonId)
                    }}
                  >
                    {lesson.number} {lesson.title}
                  </Button>
                </li>
              )
            })}
          </ol>
        )}
      </DisclosureRow>
      {!prepared && <p className="dsh-learn-outline-caption">{t('outlineNotPrepared')}</p>}
    </li>
  )
}

/**
 * @param props - The current program, target and surrounding frame's controls.
 * @returns The same course outline in either layout.
 */
export function Outline(props: OutlineProps) {
  const { t, program, title, target, onOutlineRef, onUnpin, onLesson, failure, pending, onRetry } =
    props
  const outlineRef = useRef<HTMLElement>(null)
  const setOutlineRef = useCallback(
    (node: HTMLElement | null) => {
      outlineRef.current = node
      onOutlineRef(node)
    },
    [onOutlineRef],
  )
  const modules = program?.modules
  const overlay = !onUnpin
  // In the failed overlay the alert, not the retained course label, leads the hierarchy.
  const CourseTitle = failure && overlay ? 'strong' : 'h2'
  const lastFocus = useRef<EventTarget | null>(null)
  useLayoutEffect(() => {
    const former = lastFocus.current
    if (!(former instanceof HTMLElement) || former.isConnected) return
    lastFocus.current = null
    const owner = former.ownerDocument
    if (owner.activeElement === owner.body) outlineRef.current?.focus()
  }, [failure, modules])
  function retry(): void {
    outlineRef.current?.focus()
    onRetry()
  }
  return (
    <nav
      ref={setOutlineRef}
      aria-label={t('outlineTitle')}
      className="dsh-learn-outline"
      tabIndex={-1}
      onFocusCapture={(event) => {
        lastFocus.current = event.target
      }}
      onBlurCapture={(event) => {
        const next = event.relatedTarget
        if (next && !event.currentTarget.contains(next)) lastFocus.current = null
      }}
    >
      <div className="dsh-learn-outline-heading">
        <CourseTitle>{title}</CourseTitle>
        {onUnpin ? (
          <Button size="sm" aria-label={t('outlineUnpin')} onClick={onUnpin}>
            <IconPinFillMedium aria-hidden="true" />
          </Button>
        ) : (
          <IconPinFillMedium aria-hidden="true" />
        )}
      </div>
      <OutlineProgress t={t} program={program} />
      {failure ? (
        <FailedOutline
          t={t}
          failure={failure}
          overlay={overlay}
          pending={pending}
          onRetry={retry}
        />
      ) : (
        modules && (
          <ol role="list" className="dsh-learn-outline-modules">
            {modules.map((module) => (
              <OutlineModule
                key={module.moduleId}
                t={t}
                module={module}
                target={target}
                onLesson={onLesson}
              />
            ))}
          </ol>
        )
      )}
    </nav>
  )
}

/**
 * @param props - Confirmed outline and progress labels.
 * @param props.t - Formats the current progress.
 * @param props.program - An accepted outline, never estimated from the selected step.
 * @returns The existing progress strip only when its metrics are available.
 */
function OutlineProgress({ t, program }: Pick<OutlineProps, 't' | 'program'>) {
  if (!program) return null
  const { progressPercent } = program.metrics
  return (
    <>
      <p className="dsh-learn-outline-progress-copy">
        {t('outlineCourseProgress').replace('{progress}', String(progressPercent))}
      </p>
      <div
        className="dsh-learn-outline-progress"
        role="meter"
        aria-label={t('outlineProgress')}
        aria-valuenow={progressPercent}
      >
        {program.modules.map((module) => (
          <span key={module.moduleId} aria-hidden="true" style={{ flexGrow: module.weightPercent }}>
            <span style={{ inlineSize: `${String(module.progressPercent)}%` }} />
          </span>
        ))}
      </div>
    </>
  )
}
