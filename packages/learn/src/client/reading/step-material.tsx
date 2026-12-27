import {
  Button,
  IconChevronRightOutlineMedium,
  StateDot,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { NextTarget, StepView } from 'dsh-learn/types'
import {
  type ReactNode,
  type RefCallback,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react'

import type { Translate } from '../host-types.ts'
import { courseDiagnosticInstruction } from '../library/index.ts'
import { SafeMarkdown } from './safe-markdown.tsx'
import type { StepReadState } from './step-read.ts'

type Props = {
  t: Translate
  step: StepReadState | null
  removedFromProgram: boolean
  courseTitle: string
  loading: ReactNode
  onRetry: () => void
  onProgram: () => void
  onNext: () => void
  onReplace: () => void
  onFocusHeading: (() => void) | undefined
}

function FailedStep({
  t,
  courseTitle,
  diagnostic,
  onRetry,
  onProgram,
}: Pick<Props, 't' | 'courseTitle' | 'onRetry' | 'onProgram'> & { diagnostic: boolean }) {
  return (
    <div className="dsh-learn-step-failure">
      <div role="alert">
        <h3>
          <StateDot state="error" />{' '}
          {t(diagnostic ? 'libraryCourseDiagnosticWait' : 'lessonStepLoadFailed')}
        </h3>
        <p>
          {diagnostic ? courseDiagnosticInstruction(t, courseTitle) : t('lessonStepLoadFailedHint')}
        </p>
      </div>
      <div className="dsh-learn-step-recovery">
        {!diagnostic && (
          <Button type="button" variant="outline" onClick={onRetry}>
            {t('libraryRetry')}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={onProgram}>
          {t('lessonBackToProgram')}
        </Button>
      </div>
    </div>
  )
}

function NextStep({
  t,
  next,
  onNext,
  actionRef,
}: Pick<Props, 't' | 'onNext'> & { next: NextTarget; actionRef: RefCallback<HTMLButtonElement> }) {
  const descriptionId = useId()
  const skipped = next.kind === 'step' ? next.skippedModuleTitles.join(', ') : ''
  return (
    <div className="dsh-learn-step-next">
      <Button
        ref={actionRef}
        type="button"
        variant="primary"
        aria-describedby={skipped ? descriptionId : undefined}
        onClick={onNext}
      >
        {t('lessonNextStep')} <IconChevronRightOutlineMedium aria-hidden="true" />
      </Button>
      {skipped ? (
        <p id={descriptionId} className="dsh-learn-step-skip">
          {t('lessonSkippedModules').replace('{titles}', () => skipped)}
        </p>
      ) : null}
    </div>
  )
}

function StepBody({ t, blocks }: { t: Translate; blocks: StepView['blocks'] }) {
  const copyLabel = t('lessonCopyCode')
  const copiedLabel = t('lessonCopiedCode')
  const footnotes = t('lessonFootnotes')
  const labels = useMemo(
    () => ({ code: { copyLabel, copiedLabel }, footnotes }),
    [copyLabel, copiedLabel, footnotes],
  )
  return (
    <div className="dsh-learn-step-blocks">
      {blocks.map((block) => {
        // Structured images are owned by the separate source and image ticket.
        if (block.kind !== 'text') return null
        return (
          <div key={block.blockId}>
            <SafeMarkdown text={block.markdown} labels={labels} />
            {block.modelSupplement && (
              <p className="dsh-learn-step-credit">{t('lessonModelSupplement')}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}

function ReadyStep({
  t,
  step,
  removedFromProgram,
  onNext,
  onReplace,
  onFocusHeading,
}: Pick<Props, 't' | 'removedFromProgram' | 'onNext' | 'onReplace' | 'onFocusHeading'> & {
  step: Extract<StepReadState, { kind: 'ready' }>
}) {
  const { view, publishedNavigation, notice } = step
  const { next } = publishedNavigation ?? view
  const removed = removedFromProgram || notice === 'removed'
  const current = !removed && view.isCurrentVersion
  const canReplace = !removed && (notice === 'version' || notice === 'presentation')
  const material = useRef<HTMLDivElement>(null)
  const lastFocusedAction = useRef<HTMLButtonElement>(null)
  const actionRef = useCallback<RefCallback<HTMLButtonElement>>(
    (button) => () => {
      // Capture focus before the disappearing control is detached from this copy.
      if (material.current?.ownerDocument.activeElement === button) {
        lastFocusedAction.current = button
      }
    },
    [],
  )
  useLayoutEffect(() => {
    const former = lastFocusedAction.current
    lastFocusedAction.current = null
    const owner = former?.ownerDocument
    if (removed && owner && owner.activeElement === owner.body) onFocusHeading?.()
  })
  return (
    <div ref={material} className="dsh-learn-step-material">
      {canReplace && (
        <div className="dsh-learn-step-freshness">
          <p role="status">
            {t(notice === 'version' ? 'lessonNewVersion' : 'lessonNewPresentation')}
          </p>
          <Button ref={actionRef} type="button" variant="outline" onClick={onReplace}>
            {t('lessonReplaceStep')}
          </Button>
        </div>
      )}
      <StepBody t={t} blocks={view.blocks} />
      <p className="dsh-learn-step-theory">{t('lessonTheoryPoints')}</p>
      {current && <NextStep t={t} next={next} onNext={onNext} actionRef={actionRef} />}
    </div>
  )
}

/**
 * @param props - Shared step read and the invoking panel's read-only controls.
 * @returns The current lesson's material area, independent of outline loading.
 */
export function StepMaterial(props: Props) {
  const {
    t,
    step,
    courseTitle,
    loading,
    onRetry,
    onProgram,
    onNext,
    onReplace,
    removedFromProgram,
    onFocusHeading,
  } = props
  if (step === null) return null
  if (step.kind === 'ready') {
    return (
      <ReadyStep
        t={t}
        step={step}
        removedFromProgram={removedFromProgram}
        onNext={onNext}
        onReplace={onReplace}
        onFocusHeading={onFocusHeading}
      />
    )
  }
  return (
    <div className="dsh-learn-step-material">
      {step.kind === 'loading' ? (
        loading
      ) : (
        <FailedStep
          t={t}
          courseTitle={courseTitle}
          diagnostic={step.reason === 'diagnostic-required'}
          onRetry={onRetry}
          onProgram={onProgram}
        />
      )}
    </div>
  )
}
