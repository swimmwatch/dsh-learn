import {
  Button,
  IconCheckOutlineMedium,
  IconPlayOutlineMedium,
  IconQuestionOutlineMedium,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ProgramView, StepKind, StepView } from 'dsh-learn/types'
import { type ReactNode, useCallback, useId, useLayoutEffect, useRef, useState } from 'react'

import type { Translate } from '../host-types.ts'
import type { ProgramRoute } from './index.ts'
import { lessonStyles } from './lesson-styles.ts'
import { Outline } from './outline.tsx'

type OutlineLayout = 'beside' | 'overlay'
interface LessonFrameProps {
  t: Translate
  program: ProgramView | undefined
  target: ProgramRoute['target']
  courseTitle: string
  heading: Pick<NonNullable<StepView['lesson']>, 'title' | 'number'>
  stepId: string | undefined
  outline: Readonly<Record<OutlineLayout, boolean>>
  outlineRead: NonNullable<ProgramRoute['refreshFailure']>['kind'] | undefined
  pending: boolean
  notice: ReactNode
  material: (materialVisible: boolean) => ReactNode
  onMaterialVisibility: (materialVisible: boolean) => void
  onOutline: (layout: OutlineLayout, open: boolean) => void
  onOutlinePaint: ((region: HTMLElement, pane: HTMLElement) => (() => void) | undefined) | undefined
  onLesson: (moduleId: string, lessonId: string) => void
  onStep: (stepId: string) => void
  onReturn: () => void
  onRetry: () => void
}

const kindNames: Record<StepKind, string> = {
  text: 'lessonMarkerText',
  video: 'lessonMarkerVideo',
  exercise: 'lessonMarkerExercise',
}

// Leave space for a 240px outline and at least 592px of reading area.
const BESIDE_MIN_WIDTH = 832

/**
 * @param previousLayout The layout before this commit, to leave resize to its existing fallback.
 * @param layout The current layout in this copy.
 * @param open Whether the active outline is still present.
 * @param detached The focused element captured at outline detachment, if this copy owned it.
 * @returns Whether focus fell back to the document rather than another live control.
 */
function lostBesideOutlineFocus(
  previousLayout: OutlineLayout,
  layout: OutlineLayout,
  open: boolean,
  detached: Element | null,
): boolean {
  if (previousLayout !== 'beside' || layout !== 'beside' || open || !detached) return false
  const owner = detached.ownerDocument
  return owner.activeElement === owner.body
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path
        d="M3 5h18 M3 12h18 M3 19h18"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function TextIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3 2h7l3 3v9H3z M6 7h4 M6 10h4" stroke="currentColor" strokeLinejoin="round" />
    </svg>
  )
}

const kindIcons = {
  text: TextIcon,
  video: IconPlayOutlineMedium,
  exercise: IconQuestionOutlineMedium,
}

/**
 * Keep the step kind in the accessible name when a completed marker replaces the kind icon
 * with a check mark, so completion never makes the type of material undiscoverable.
 * @param props - The selected lesson's marker controls.
 * @param props.t - Labels for step kind, position and status.
 * @param props.target - The displayed lesson and step selection.
 * @param props.onStep - Select the addressed step in this lesson.
 * @returns Keyboard controls in the lesson's published step order.
 */
function LessonMarkers({ t, target, onStep }: Pick<LessonFrameProps, 't' | 'onStep' | 'target'>) {
  if (!target) return null
  const { lesson, stepId } = target
  return (
    <div role="group" aria-label={t('lessonSteps')} className="dsh-learn-markers">
      {lesson.steps.map((step) => {
        const current = stepId === step.stepId
        const ordinal = t('lessonMarker')
          .replace('{position}', String(step.position))
          .replace('{total}', String(lesson.totalSteps))
        const labels = [ordinal, t(kindNames[step.kind])]
        if (current) labels.push(t('lessonMarkerCurrent'))
        labels.push(t(step.completed ? 'lessonMarkerCompleted' : 'lessonMarkerIncomplete'))
        const Icon = step.completed ? IconCheckOutlineMedium : kindIcons[step.kind]
        return (
          <Button
            key={step.stepId}
            variant={current ? 'primary' : 'toolbar'}
            aria-current={current ? 'step' : undefined}
            aria-label={labels.join(', ')}
            onClick={() => {
              onStep(step.stepId)
            }}
          >
            <Icon aria-hidden="true" />
          </Button>
        )
      })}
    </div>
  )
}

/**
 * @param props - The current material header and any stronger outline evidence.
 * @param props.t - Formats confirmed figures without creating placeholders.
 * @param props.target - The full published lesson when outline is available.
 * @param props.heading - The lesson proved by the outline or material before opening this frame.
 * @returns The same reading heading, omitting figures until they are confirmed.
 */
function LessonHeading({ t, target, heading }: Pick<LessonFrameProps, 't' | 'target' | 'heading'>) {
  const lesson = target?.lesson
  const counts = lesson
    ? t('lessonStepsCompleted')
        .replace('{done}', String(lesson.completedSteps))
        .replace('{total}', String(lesson.totalSteps))
    : undefined
  const points = lesson
    ? t('lessonPointsEarned')
        .replace('{score}', String(lesson.score))
        .replace('{max}', String(lesson.maxPoints))
    : undefined
  return (
    <header className="dsh-learn-lesson-summary">
      <h2 tabIndex={-1}>
        <span aria-hidden="true">{heading.number} </span>
        {heading.title}
      </h2>
      {counts && <span>{counts}</span>}
      {points && <span>{points}</span>}
    </header>
  )
}

/**
 * @param props - Selected lesson and the window's read-only navigation intents.
 * @returns The reading frame with separate lesson material and outline areas.
 */
export function LessonFrame(props: LessonFrameProps) {
  const {
    t,
    program,
    target,
    courseTitle,
    heading,
    stepId,
    outline,
    outlineRead,
    pending,
    notice,
    material,
    onMaterialVisibility,
    onOutline,
    onOutlinePaint,
    onLesson,
    onStep,
    onReturn,
    onRetry,
  } = props
  const [layout, setLayout] = useState<OutlineLayout>('overlay')
  const menu = useRef<HTMLButtonElement>(null)
  const outlineRef = useRef<HTMLElement>(null)
  const focusOnOpen = useRef(false)
  const resizeFocus = useRef<Element | null>(null)
  const detachedFocus = useRef<Element | null>(null)
  const outlineId = useId()
  const open = outline[layout]
  const overlay = open && layout === 'overlay'
  const paintSurface = onOutlinePaint ? `${layout}:${String(stepId)}` : undefined
  const previousOutline = useRef({ layout, paintSurface, open, outlineRead })
  const setOutlineRef = useCallback((node: HTMLElement | null) => {
    const previous = outlineRef.current
    if (!node && previous) {
      // Capture ownership before React removes the focused control from this copy.
      const active = previous.ownerDocument.activeElement
      if (previous.contains(active)) detachedFocus.current = active
    }
    outlineRef.current = node
  }, [])
  useLayoutEffect(() => {
    onMaterialVisibility(!overlay)
    return () => {
      onMaterialVisibility(false)
    }
  }, [onMaterialVisibility, overlay])
  const observeWidth = useCallback((frame: HTMLDivElement | null) => {
    if (!frame) return
    let measured: OutlineLayout | undefined
    const measure = () => {
      const next = frame.clientWidth >= BESIDE_MIN_WIDTH ? 'beside' : 'overlay'
      if (next === measured) return
      measured = next
      const active = frame.ownerDocument.activeElement
      if (frame.contains(active)) resizeFocus.current = active
      setLayout(next)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    return () => {
      observer.disconnect()
    }
  }, [])
  useLayoutEffect(() => {
    const previous = resizeFocus.current
    resizeFocus.current = null
    const detached = detachedFocus.current
    detachedFocus.current = null
    const lostOutlineFocus = lostBesideOutlineFocus(
      previousOutline.current.layout,
      layout,
      open,
      detached,
    )
    // Keep live controls in place; only a control hidden by the new layout needs a fallback.
    const lostResizeFocus = previous && (!previous.isConnected || previous.closest('[hidden]'))
    if (lostOutlineFocus || lostResizeFocus) {
      menu.current?.focus({ preventScroll: true })
    }
  }, [layout, open])
  useLayoutEffect(() => {
    if (open && focusOnOpen.current) {
      focusOnOpen.current = false
      const nav = outlineRef.current
      const current = nav?.querySelector<HTMLElement>('[aria-current="page"]')
      const destination = current ?? nav
      destination?.focus()
    }
  }, [layout, open])
  // A new read or destination can retire paint without changing the open outline's shape.
  useLayoutEffect(() => {
    const previous = previousOutline.current
    previousOutline.current = { layout, paintSurface, open, outlineRead }
    // Keep observing while hidden, but acknowledge only changes on the same visible surface.
    const nav = outlineRef.current
    if (!nav || !onOutlinePaint || previous.paintSurface !== paintSurface) return
    if (previous.open && previous.outlineRead === outlineRead) return
    // An open acknowledges the whole outline once; a settled read changes only its body.
    const region = previous.open
      ? nav.querySelector<HTMLElement>('.dsh-learn-outline-failure, .dsh-learn-outline-modules')
      : nav
    const scrollport = nav.closest<HTMLElement>('[data-dsh-learn-panel]')
    if (region && scrollport) return onOutlinePaint(region, scrollport)
  }, [layout, onOutlinePaint, open, outlineRead, paintSurface, pending, program])
  function closeOutline(): void {
    menu.current?.focus()
    onOutline(layout, false)
  }
  function toggleOutline(): void {
    if (open) closeOutline()
    else {
      focusOnOpen.current = true
      onOutline(layout, true)
    }
  }
  function chooseLesson(moduleId: string, lessonId: string): void {
    if (overlay) menu.current?.focus()
    onLesson(moduleId, lessonId)
  }
  return (
    <div
      ref={observeWidth}
      className="dsh-learn-reading"
      data-beside={open && layout === 'beside' ? '' : undefined}
      onKeyDown={(event) => {
        if (!overlay || event.key !== 'Escape') return
        event.stopPropagation()
        closeOutline()
      }}
    >
      <style>{lessonStyles}</style>
      <div className="dsh-learn-reading-bar">
        <Button
          ref={menu}
          className="dsh-learn-outline-menu"
          variant={open ? 'primary' : 'toolbar'}
          aria-label={t('outlineTitle')}
          aria-expanded={open}
          aria-controls={outlineId}
          onClick={toggleOutline}
        >
          <MenuIcon />
        </Button>
        <Button
          type="button"
          className="dsh-learn-reading-return"
          onClick={onReturn}
          icon={
            // Match ProgramPage's return arrow without changing the standalone program.
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M13 8H3m0 0 4 4M3 8l4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          }
        >
          {t('libraryMyLearning')}
        </Button>
        <div hidden={overlay} className="dsh-learn-marker-row">
          <LessonMarkers t={t} target={target} onStep={onStep} />
        </div>
      </div>
      {notice}
      <div className="dsh-learn-reading-layout">
        <div hidden={overlay} className="dsh-learn-lesson-pane">
          <LessonHeading t={t} target={target} heading={heading} />
          {material(!overlay)}
        </div>
        <div id={outlineId} hidden={!open} className="dsh-learn-outline-pane">
          {open && (
            <Outline
              t={t}
              onOutlineRef={setOutlineRef}
              program={program}
              title={courseTitle}
              target={target}
              failure={outlineRead}
              pending={pending}
              onUnpin={layout === 'beside' ? closeOutline : undefined}
              onLesson={chooseLesson}
              onRetry={onRetry}
            />
          )}
        </div>
      </div>
    </div>
  )
}
