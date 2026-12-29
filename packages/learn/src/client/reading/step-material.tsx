import {
  Button,
  IconChevronRightOutlineMedium,
  IconWarningOutlineMedium,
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

import type { SourceRemote, Translate } from '../host-types.ts'
import { courseDiagnosticInstruction } from '../library/index.ts'
import { SafeMarkdown } from './safe-markdown.tsx'
import { StepImage } from './step-image.tsx'
import { canRetryStep, type StepReadState } from './step-read.ts'
import { type SourceRecovery, StepSourceDetail, StepSources } from './step-source.tsx'
import { useStepSource } from './use-step-source.ts'

type Props = {
  t: Translate
  step: StepReadState | null
  getSource: SourceRemote['getSource'] | undefined
  sourceRecovery: SourceRecovery
  removedFromProgram: boolean
  courseTitle: string
  loading: ReactNode
  retrying: boolean
  onRetry: () => void
  onProgram: () => void
  onNext: () => void
  onReplace: () => void
  onFocusHeading: (() => void) | undefined
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Maps named refusals to recovery markup; navigation and retry are caller-owned actions.
function FailedStep({
  t,
  courseTitle,
  reason,
  retrying,
  onRetry,
  onProgram,
}: Pick<Props, 't' | 'courseTitle' | 'retrying' | 'onRetry' | 'onProgram'> & {
  reason: Extract<StepReadState, { kind: 'failed' }>['reason']
}) {
  let title = t('lessonStepLoadFailed')
  let hint = t('lessonStepLoadFailedHint')
  const retryable = canRetryStep(reason)
  if (reason === 'diagnostic-required') {
    title = t('libraryCourseDiagnosticWait')
    hint = courseDiagnosticInstruction(t, courseTitle)
  } else if (reason === 'not-prepared') {
    title = t('outlineNotPrepared')
    hint = t('programPreparationHint')
  }
  return (
    <div className="dsh-learn-step-failure">
      <div role="alert">
        <h3>
          <IconWarningOutlineMedium size={20} />
          <span>{title}</span>
        </h3>
        <p>{hint}</p>
      </div>
      <div className="dsh-learn-step-recovery">
        {retryable && (
          <Button type="button" variant="outline" disabled={retrying} onClick={onRetry}>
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

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Renders the supplied intent and its accessible skipped-module description without selecting a target.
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

type Ready = Extract<StepReadState, { kind: 'ready' }>

/**
 * All block-level source controls share one selection for the displayed material. The parent
 * keys this body by edition so changing that edition clears the selection and its pending read.
 * @param props - Displayed edition plus source capabilities of this panel copy.
 * @param props.t - Supplies Markdown affordances, source labels, and attribution copy.
 * @param props.view - The retained material edition, which may lag published navigation metadata.
 * @param props.address - Course and step scope used to resolve sources and files.
 * @param props.getSource - Source read capability, absent in copies that cannot initiate reads.
 * @param props.sourceRecovery - Window actions for sources whose recorded context no longer exists.
 * @returns Blocks and their shared source detail surface.
 */
function StepBody({
  t,
  view,
  address,
  getSource,
  sourceRecovery,
}: Pick<Props, 't' | 'getSource' | 'sourceRecovery'> & {
  view: StepView
  address: Ready['address']
}) {
  const source = useStepSource(getSource, address)
  const copyLabel = t('lessonCopyCode')
  const copiedLabel = t('lessonCopiedCode')
  const footnotes = t('lessonFootnotes')
  const labels = useMemo(
    () => ({ code: { copyLabel, copiedLabel }, footnotes }),
    [copyLabel, copiedLabel, footnotes],
  )
  return (
    <div className="dsh-learn-step-blocks">
      {view.blocks.map((block) => (
        <div key={block.blockId}>
          {block.kind === 'text' ? (
            <SafeMarkdown text={block.markdown} labels={labels} />
          ) : (
            <StepImage t={t} block={block} courseId={address.courseId} />
          )}
          {block.modelSupplement && (
            <p className="dsh-learn-step-credit">{t('lessonModelSupplement')}</p>
          )}
          <StepSources t={t} chips={block.sources} open={source.open} />
        </div>
      ))}
      <StepSourceDetail
        t={t}
        detail={source.detail}
        courseId={address.courseId}
        courseTitle={view.courseTitle}
        recovery={sourceRecovery}
      />
    </div>
  )
}

/**
 * Key source state to the displayed edition, not the latest published navigation. On removal, return
 * focus to the heading only if a disappearing action owned it and the browser dropped it to body.
 * @param props - Displayed material and controls owned by this panel copy.
 * @param props.t - Reading copy in the current locale.
 * @param props.step - Retained edition and any separately accepted navigation.
 * @param props.getSource - Source read available to the visible copy.
 * @param props.sourceRecovery - Actions for sources that no longer have a readable context.
 * @param props.removedFromProgram - Removal known from the selected program target.
 * @param props.onNext - Follow the current published destination.
 * @param props.onReplace - Explicitly adopt the offered edition.
 * @param props.onFocusHeading - Recover focus in the visible copy.
 * @returns Retained material with the controls still valid for it.
 */
function ReadyStep({
  t,
  step,
  getSource,
  sourceRecovery,
  removedFromProgram,
  onNext,
  onReplace,
  onFocusHeading,
}: Pick<
  Props,
  | 't'
  | 'getSource'
  | 'sourceRecovery'
  | 'removedFromProgram'
  | 'onNext'
  | 'onReplace'
  | 'onFocusHeading'
> & {
  step: Ready
}) {
  const { address, view, publishedNavigation, notice } = step
  const edition = JSON.stringify([
    address.courseId,
    address.stepId,
    view.stepVersion,
    view.presentationRevision,
  ])
  const { next } = publishedNavigation ?? view
  const removed = removedFromProgram || notice === 'removed'
  const current = !removed && view.isCurrentVersion
  const canReplace = !removed && (notice === 'version' || notice === 'presentation')
  const freshnessId = useId()
  const lastFocusedAction = useRef<HTMLButtonElement>(null)
  const actionRef = useCallback<RefCallback<HTMLButtonElement>>(
    (button) => () => {
      // Capture focus before the disappearing control is detached from this copy.
      if (button?.ownerDocument.activeElement === button) {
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
    <>
      <StepBody
        key={edition}
        t={t}
        view={view}
        address={address}
        getSource={getSource}
        sourceRecovery={sourceRecovery}
      />
      <p className="dsh-learn-step-theory">{t('lessonTheoryPoints')}</p>
      {current && <NextStep t={t} next={next} onNext={onNext} actionRef={actionRef} />}
      {/* Announce in place without moving the retained material, Next, or focus. */}
      <div className="dsh-learn-step-freshness">
        <p id={freshnessId} aria-live="polite" aria-atomic="true">
          {canReplace
            ? t(notice === 'version' ? 'lessonNewVersion' : 'lessonNewPresentation')
            : null}
        </p>
        {canReplace && (
          <Button
            ref={actionRef}
            type="button"
            variant="outline"
            aria-describedby={freshnessId}
            onClick={onReplace}
          >
            {t('lessonReplaceStep')}
          </Button>
        )}
      </div>
    </>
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
    getSource,
    sourceRecovery,
    courseTitle,
    loading,
    retrying,
    onRetry,
    onProgram,
    onNext,
    onReplace,
    removedFromProgram,
    onFocusHeading,
  } = props
  if (step === null) return null
  return (
    <div className="dsh-learn-step-material" data-unsettled={step.kind !== 'ready' || undefined}>
      {step.kind === 'ready' ? (
        <ReadyStep
          t={t}
          step={step}
          getSource={getSource}
          sourceRecovery={sourceRecovery}
          removedFromProgram={removedFromProgram}
          onNext={onNext}
          onReplace={onReplace}
          onFocusHeading={onFocusHeading}
        />
      ) : step.kind === 'loading' ? (
        loading
      ) : (
        <FailedStep
          t={t}
          courseTitle={courseTitle}
          reason={step.reason}
          retrying={retrying}
          onRetry={onRetry}
          onProgram={onProgram}
        />
      )}
    </div>
  )
}
