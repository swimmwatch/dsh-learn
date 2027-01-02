import {
  Button,
  focusWithoutRing,
  IconChevronRightOutlineMedium,
  IconWarningOutlineMedium,
  Input,
  StateDot,
  useClipboardCopy,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { NativeDraftSlot, NativeStepView as StepView, NextTarget } from 'dsh-learn/types'
import {
  type ReactNode,
  type Ref,
  type RefCallback,
  type RefObject,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import type { SourceRemote, Translate } from '../host-types.ts'
import { courseDiagnosticInstruction, type StudyDisplay } from '../library/index.ts'
import { ChoiceAnswer } from './choice-answer.tsx'
import type { DraftSurface } from './draft-autosave.ts'
import { draftNotice } from './lesson-copy.ts'
import { SafeMarkdown } from './safe-markdown.tsx'
import { StepImage } from './step-image.tsx'
import { canRetryStep, type StepReadState } from './step-read.ts'
import { type SourceRecovery, StepSourceDetail, StepSources } from './step-source.tsx'
import { StudiedStatus } from './studied-status.tsx'
import { useStepSource } from './use-step-source.ts'

type Props = {
  t: Translate
  step: StepReadState
  draft?: DraftSurface | undefined
  choiceDraft?: import('./draft-autosave.ts').ChoiceDraftSurface | undefined
  choiceSubmission?: import('./choice-submission.ts').ChoiceSubmissionSurface | undefined
  choiceStatusPanel?: HTMLElement | null | undefined
  draftVisible?: boolean | undefined
  readPreviousCondition?:
    | ((
        request: Ready['address'] & { stepVersion: number },
        signal: AbortSignal,
      ) => Promise<StepView | undefined>)
    | undefined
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
  studyBusy?: boolean | undefined
  study?:
    | {
        state: StudyDisplay
        panel: HTMLElement
        primary: boolean
        mark: (origin: HTMLButtonElement) => void
        dismissFailure: () => void
        dismissStatus: () => HTMLButtonElement | undefined
        recheck: () => void
      }
    | undefined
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
  } else if (reason === 'record-newer') {
    title = t('lessonCourseReadOnly')
    hint = t('lessonCourseRecordNewer')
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
  disabled,
}: Pick<Props, 't' | 'onNext'> & {
  next: NextTarget
  actionRef: RefCallback<HTMLButtonElement>
  disabled: boolean
}) {
  const descriptionId = useId()
  const skipped = next.kind === 'step' ? next.skippedModuleTitles.join(', ') : ''
  return (
    <div className="dsh-learn-step-next">
      <Button
        ref={actionRef}
        type="button"
        variant="primary"
        disabled={disabled}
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
type Study = NonNullable<Props['study']>

/**
 * Keep the same focusable action through saving so the native dialog can restore its invoker.
 * @param props - This copy's presentation and the window-owned intent.
 * @param props.t - Localized action names.
 * @param props.study - Confirmed study state and dispatch command.
 * @param props.saving - The window is saving or automatically checking this step.
 * @param props.mark - Visible button used as the status dialog anchor.
 * @returns One mark action, not an additional waiting control.
 */
function StudyButton({
  t,
  study,
  saving,
  mark,
}: {
  t: Translate
  study: Study
  saving: boolean
  mark: Ref<HTMLButtonElement>
}) {
  const { state, primary } = study
  const studied = state === 'studied' || state === 'saved'
  const canMark = state === 'idle' || state === 'write-failed'
  return (
    <Button
      ref={mark}
      className="dsh-learn-mark-studied"
      type="button"
      variant="primary"
      disabled={studied}
      data-saving={saving || undefined}
      aria-disabled={(!studied && !canMark) || undefined}
      onClick={(event) => {
        study.mark(event.currentTarget)
      }}
    >
      {saving && primary && (
        <StateDot className="dsh-learn-studied-spinner" state="ongoing" size={22} />
      )}
      {t(saving ? 'lessonStudiedSaving' : studied ? 'lessonStudied' : 'lessonMarkStudied')}
    </Button>
  )
}

function focusMaterial(body: HTMLDivElement | null, fallback: Props['onFocusHeading']): void {
  const heading = body?.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6')
  if (heading) {
    heading.tabIndex = -1
    focusWithoutRing(heading)
  } else fallback?.()
}

function replacementCopy(removed: boolean, notice: Ready['notice']): string | undefined {
  if (removed) return
  if (notice === 'version') return 'lessonNewVersion'
  if (notice === 'presentation') return 'lessonNewPresentation'
}

/**
 * @param props - Existing Next intent and optional mark action for this exact edition.
 * @param props.t - Localized action names.
 * @param props.next - Current published successor.
 * @param props.onNext - Window intent to follow the current successor.
 * @param props.actionRef - React ref that retains focus on removal.
 * @param props.study - Study actions only for current text material.
 * @param props.studyBusy - Scoped operation blocks Next independently of eligibility.
 * @param props.mark - Mark control to which a dismissed dialog can return.
 * @returns The existing action row with stable study and Next placement.
 */
function StepActions({
  t,
  next,
  onNext,
  actionRef,
  study,
  studyBusy = false,
  mark,
}: Pick<Props, 't' | 'onNext' | 'study' | 'studyBusy'> & {
  next: NextTarget
  actionRef: RefCallback<HTMLButtonElement>
  mark: Ref<HTMLButtonElement>
}) {
  const saving = studyBusy && study?.state === 'saving'
  return (
    <div className="dsh-learn-step-actions">
      {study && <StudyButton t={t} study={study} saving={saving} mark={mark} />}
      <NextStep t={t} next={next} onNext={onNext} actionRef={actionRef} disabled={studyBusy} />
    </div>
  )
}

/**
 * Only the primary material copy mounts a modal; native focus restoration can target either copy.
 * @param props - Scoped feedback and local focus targets.
 * @param props.t - Localized caption, failure and dialog copy.
 * @param props.study - Window-owned feedback and recovery intents.
 * @param props.mark - Mark control of the primary copy, if still available.
 * @param props.focusHeading - Local heading recovery following explicit dismissal.
 * @returns Feedback below the action row or a native status dialog, without moving that row.
 */
function StudyFeedback({
  t,
  study,
  mark,
  focusHeading,
}: {
  t: Translate
  study: Study
  mark: HTMLButtonElement
  focusHeading: () => void
}) {
  const { primary, state } = study
  const checking = state === 'status-checking'
  const status = primary && (state === 'status' || checking)
  const closing = useRef<{ origin: HTMLButtonElement | undefined }>(undefined)
  useLayoutEffect(() => {
    const dismissal = closing.current
    if (status || !dismissal) return
    closing.current = undefined
    // Modal restores focus from opening time. A study operation starts earlier, in either copy.
    const { origin } = dismissal
    if (origin?.isConnected && !origin.closest('[hidden], [inert]')) {
      focusWithoutRing(origin, { preventScroll: true })
      return
    }
    focusWithoutRing(mark, { preventScroll: true })
  })
  return (
    <>
      <p className="dsh-learn-studied-saved" aria-live={primary ? 'polite' : undefined}>
        {state === 'saved' ? t('lessonStudiedSaved') : null}
      </p>
      {state === 'write-failed' && (
        <div className="dsh-learn-studied-failure">
          <div role="alert">
            <h2>
              <IconWarningOutlineMedium size={20} aria-hidden="true" />
              {t('lessonStudyFailed')}
            </h2>
            <p>{t('lessonStudyFailedHint')}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              study.dismissFailure()
              focusHeading()
            }}
          >
            {t('lessonStudyReturn')}
          </Button>
        </div>
      )}
      {status && (
        <StudiedStatus
          title={t('lessonStudyStatusTitle')}
          body={t('lessonStudyStatusHint')}
          checkLabel={t('lessonStudyStatusCheck')}
          panel={study.panel}
          checking={checking}
          onCheck={study.recheck}
          onClose={() => {
            closing.current = { origin: study.dismissStatus() }
          }}
        />
      )}
    </>
  )
}

/**
 * All block-level source controls share one selection for the displayed material. The parent
 * keys this body by edition so changing that edition clears the selection and its pending read.
 * @param props - Displayed edition plus source capabilities of this panel copy.
 * @param props.t - Supplies Markdown affordances, source labels, and attribution copy.
 * @param props.view - The retained material edition, which may lag published navigation metadata.
 * @param props.address - Course and step scope used to resolve sources and files.
 * @param props.getSource - Source read capability, absent in copies that cannot initiate reads.
 * @param props.sourceRecovery - Window actions for sources whose recorded context no longer exists.
 * @param props.bodyRef - The visible copy's material heading recovery scope.
 * @returns Blocks and their shared source detail surface.
 */
function StepBody({
  t,
  view,
  address,
  getSource,
  sourceRecovery,
  bodyRef,
}: Pick<Props, 't' | 'getSource' | 'sourceRecovery'> & {
  view: StepView
  address: Ready['address']
  bodyRef: Ref<HTMLDivElement>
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
    <div className="dsh-learn-step-blocks" ref={bodyRef}>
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

function readOnlyDraft(draft: NativeDraftSlot): DraftSurface {
  const answer = draft.state === 'loaded' ? draft.draft.answer : undefined
  return {
    value: answer?.kind === 'text' ? answer.value : '',
    notice: draft.state === 'failed' ? 'unreadable' : undefined,
    edit: undefined,
    retry: undefined,
  }
}

function DraftCopy({
  t,
  value,
  localRef,
}: {
  t: Translate
  value: string
  localRef?: Ref<HTMLButtonElement> | undefined
}) {
  const { copied, onCopy } = useClipboardCopy(value)
  return (
    <Button
      ref={localRef}
      data-draft-local-copy={localRef ? '' : undefined}
      type="button"
      variant="outline"
      onClick={onCopy}
    >
      {t(copied ? 'lessonCopiedCode' : 'lessonDraftCopy')}
    </Button>
  )
}

function EarlierAnswer({
  t,
  label,
  version,
  value,
  children,
}: {
  t: Translate
  label: string
  version: number
  value: string
  children?: ReactNode
}) {
  return (
    <div className="dsh-learn-step-blocks">
      <p>{t(label).replace('{version}', String(version))}</p>
      <p style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{value}</p>
      <DraftCopy t={t} value={value} />
      {children}
    </div>
  )
}

/**
 * Disclose only the historical prompt; the editable current form stays mounted.
 * @param props Current material's historical read and block render context.
 * @param props.t Locale of the disclosure and any feedback.
 * @param props.read The addressed read, canceled on collapse or departure.
 * @param props.address Stable step address for the historical render.
 * @param props.version Semantic version of the separately saved answer.
 * @param props.sourceRecovery Inherited block renderer's fallback actions.
 * @returns A copy-local disclosure in the saved answer block, not a second form.
 */
function PreviousCondition({
  t,
  read,
  address,
  version,
  sourceRecovery,
}: Pick<Props, 't' | 'sourceRecovery'> & {
  read: NonNullable<Props['readPreviousCondition']>
  address: Ready['address']
  version: number
}) {
  const id = useId()
  const request = useRef<AbortController>(null)
  const [condition, setCondition] = useState<StepView | 'loading' | 'failed'>()
  useLayoutEffect(() => () => request.current?.abort(), [])
  async function toggle() {
    if (condition) {
      request.current?.abort()
      setCondition(undefined)
      return
    }
    const pending = new AbortController()
    request.current = pending
    setCondition('loading')
    const view = await read({ ...address, stepVersion: version }, pending.signal)
    if (!pending.signal.aborted) setCondition(view ?? 'failed')
  }
  return (
    <>
      <Button
        type="button"
        variant="outline"
        aria-expanded={condition !== undefined}
        aria-controls={id}
        onClick={() => void toggle()}
      >
        {t(condition ? 'lessonDraftHideCondition' : 'lessonDraftShowCondition')}
      </Button>
      <div id={id} hidden={!condition}>
        {condition === 'loading' && <p role="status">{t('lessonMaterialLoading')}</p>}
        {condition === 'failed' && <p role="alert">{t('lessonStepLoadFailed')}</p>}
        {condition && typeof condition === 'object' && (
          <StepBody
            t={t}
            view={condition}
            address={address}
            getSource={undefined}
            sourceRecovery={sourceRecovery}
            bodyRef={null}
          />
        )}
      </div>
    </>
  )
}

/**
 * Restore focus before choice controls detach, but only in the invoking copy.
 * @param props One window conflict rendered alongside this copy's input.
 * @param props.t The current lesson locale.
 * @param props.conflict The saved alternative and explicit choice action.
 * @param props.answer The local input to focus when this copy's action disappears.
 * @returns The stored answer and native choice buttons.
 */
function DraftConflict({
  t,
  conflict,
  answer,
}: {
  t: Translate
  conflict: NonNullable<DraftSurface['conflict']>
  answer: RefObject<HTMLInputElement | null>
}) {
  function choose(control: HTMLButtonElement, own: boolean) {
    if (control.ownerDocument.activeElement === control) answer.current?.focus()
    conflict.choose(own)
  }
  return (
    <>
      <p>{t('lessonDraftStored')}</p>
      <p style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{conflict.saved}</p>
      <Button
        type="button"
        variant="outline"
        onClick={(event) => {
          choose(event.currentTarget, true)
        }}
      >
        {t('lessonDraftKeepOwn')}
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={(event) => {
          choose(event.currentTarget, false)
        }}
      >
        {t('lessonDraftKeepStored')}
      </Button>
    </>
  )
}

/**
 * @param props Actions available for this copy's current input.
 * @param props.t The current lesson locale.
 * @param props.surface Actions allowed by the shared draft owner.
 * @param props.answer Focus target after an explicit conflict choice.
 * @param props.copyRef Tracks a temporary Copy control until it is detached.
 * @returns Only the actions valid on the shown draft basis.
 */
function DraftActions({
  t,
  surface,
  answer,
  copyRef,
}: {
  t: Translate
  surface: DraftSurface
  answer: RefObject<HTMLInputElement | null>
  copyRef: Ref<HTMLButtonElement>
}) {
  const { retry, conflict, copyLocal, value } = surface
  return (
    <>
      {retry && (
        <Button type="button" variant="outline" onClick={retry}>
          {t('lessonDraftRetry')}
        </Button>
      )}
      {conflict && <DraftConflict t={t} conflict={conflict} answer={answer} />}
      {copyLocal && <DraftCopy t={t} value={value} localRef={copyRef} />}
    </>
  )
}

/**
 * @param props Single-line answer and local focus ownership of this copy.
 * @param props.t The active lesson dictionary.
 * @param props.surface Retained input and the window's allowed actions.
 * @param props.visible Only a visible material copy can edit or request retry.
 * @param props.answerRef Captures focus before the input is removed.
 * @param props.copyRef Captures focus before a temporary Copy control is removed.
 * @returns A native labeled input with feedback in its own region.
 */
function FixtureAnswer({
  t,
  surface,
  visible,
  answerRef,
  copyRef,
}: {
  t: Translate
  surface: DraftSurface
  visible: boolean | undefined
  answerRef: RefCallback<HTMLInputElement>
  copyRef: Ref<HTMLButtonElement>
}) {
  const field = useId()
  const notice = `${field}-notice`
  const { value, notice: status, edit: update, conflict } = surface
  const edit = visible ? update : undefined
  const message = conflict ? 'lessonDraftConflict' : status && draftNotice[status]
  const answer = useRef<HTMLInputElement>(null)
  const captureAnswer = useCallback<RefCallback<HTMLInputElement>>(
    (input) => {
      answer.current = input
      return answerRef(input)
    },
    [answerRef],
  )
  return (
    <div className="dsh-learn-step-blocks" style={{ maxInlineSize: '20rem' }}>
      <label htmlFor={field}>{t('lessonFixtureAnswer')}</label>
      <Input
        ref={captureAnswer}
        id={field}
        type="text"
        value={value}
        placeholder={t('lessonFixtureAnswerPlaceholder')}
        readOnly={!edit}
        onChange={(event) => edit?.(event.currentTarget.value)}
        aria-describedby={message ? notice : undefined}
      />
      {message && (
        <div id={notice} role="alert">
          <StateDot state="error" /> {t(message)}
        </div>
      )}
      {visible && <DraftActions t={t} surface={surface} answer={answer} copyRef={copyRef} />}
    </div>
  )
}

/**
 * @param props The material footer and any matching in-memory exercise input.
 * @param props.t Current locale.
 * @param props.view Confirmed step material.
 * @param props.newer The store does not trust a newer record to this plugin.
 * @param props.answerRef Local focus ownership of the input.
 * @param props.copyRef Local focus ownership of the temporary Copy control.
 * @param props.draft Shared state from the window, not per-copy state.
 * @param props.choiceDraft Ordered choice and revision owned by the shared draft lane.
 * @param props.choiceSubmission Window-owned choice result and recovery.
 * @param props.choiceStatusPanel Primary material panel for the scope of the modal.
 * @param props.draftVisible Whether this copy may send an edit.
 * @param props.condition Historical read and render context for the earlier saved answer.
 * @returns The inherited theory label or the one fixture input with local status.
 */
function StepKindFooter({
  t,
  view,
  newer,
  answerRef,
  copyRef,
  draft,
  choiceDraft,
  choiceSubmission,
  choiceStatusPanel,
  draftVisible,
  condition,
}: {
  t: Translate
  view: StepView
  newer: boolean
  answerRef: RefCallback<HTMLInputElement>
  copyRef: Ref<HTMLButtonElement>
  condition: Pick<Props, 'readPreviousCondition' | 'sourceRecovery'> & { address: Ready['address'] }
} & Pick<
  Props,
  'draft' | 'choiceDraft' | 'choiceSubmission' | 'choiceStatusPanel' | 'draftVisible'
>) {
  if (newer && !draft && !choiceDraft) {
    const theory = view.kind === 'text'
    return (
      <>
        {theory && <p className="dsh-learn-step-theory">{t('lessonTheoryPoints')}</p>}
        <p role="alert">{t('lessonCourseRecordNewer')}</p>
      </>
    )
  }
  if (view.kind === 'text')
    return <p className="dsh-learn-step-theory">{t('lessonTheoryPoints')}</p>
  const { spec } = view.exercise
  if ('options' in spec.form)
    return (
      <ChoiceAnswer
        key={view.stepVersion}
        t={t}
        exercise={view.exercise}
        form={spec.form}
        draft={choiceDraft}
        submission={choiceSubmission}
        visible={draftVisible}
        statusPanel={choiceStatusPanel}
      />
    )
  return <FixtureFooter {...{ t, view, draft, draftVisible, answerRef, copyRef, condition }} />
}

/**
 * @param props The mounted text fixture surface and any separately read earlier answer.
 * @param props.t Current locale.
 * @param props.view Confirmed material of the edition.
 * @param props.draft Shared local text draft.
 * @param props.draftVisible Whether this copy may send an edit.
 * @param props.answerRef Ref for native focus recovery.
 * @param props.copyRef Ref for temporary copy action focus.
 * @param props.condition Existing historical condition reader.
 * @returns Existing fixture controls without choice-specific state.
 */
function FixtureFooter(props: {
  t: Translate
  view: Extract<StepView, { kind: 'exercise' }>
  draft: Props['draft']
  draftVisible: Props['draftVisible']
  answerRef: RefCallback<HTMLInputElement>
  copyRef: Ref<HTMLButtonElement>
  condition: Pick<Props, 'readPreviousCondition' | 'sourceRecovery'> & { address: Ready['address'] }
}) {
  const { t, view, draft, draftVisible, answerRef, copyRef, condition } = props
  const { previousAnswer } = view.exercise
  const { address, readPreviousCondition, sourceRecovery } = condition
  return (
    <>
      <FixtureAnswer
        t={t}
        surface={draft ?? readOnlyDraft(view.exercise.draft)}
        visible={draftVisible}
        answerRef={answerRef}
        copyRef={copyRef}
      />
      {previousAnswer?.answer.kind === 'text' && (
        <EarlierAnswer
          t={t}
          label="lessonDraftPrevious"
          version={previousAnswer.stepVersion}
          value={previousAnswer.answer.value}
        >
          {readPreviousCondition && (
            <PreviousCondition
              key={JSON.stringify([
                address.courseId,
                address.stepId,
                view.stepVersion,
                previousAnswer.stepVersion,
              ])}
              t={t}
              read={readPreviousCondition}
              address={address}
              version={previousAnswer.stepVersion}
              sourceRecovery={sourceRecovery}
            />
          )}
        </EarlierAnswer>
      )}
      {draft?.earlierInput?.map(([version, value]) => (
        <EarlierAnswer
          key={version}
          t={t}
          label="lessonDraftEarlierInput"
          version={version}
          value={value}
        />
      ))}
    </>
  )
}

/**
 * Key source state to the displayed edition, not the latest published navigation. On removal or
 * newer-record refusal, recover focus only when this copy's disappearing control owned it.
 * @param props - Displayed material and controls owned by this panel copy.
 * @param props.t - Reading copy in the current locale.
 * @param props.step - Retained edition and any separately accepted navigation.
 * @param props.getSource - Source read available to the visible copy.
 * @param props.sourceRecovery - Actions for sources that no longer have a readable context.
 * @param props.removedFromProgram - Removal known from the selected program target.
 * @param props.onNext - Follow the current published destination.
 * @param props.onReplace - Explicitly adopt the offered edition.
 * @param props.onFocusHeading - Recover focus in the visible copy.
 * @param props.study - Exact action and recovery owned by the window, not this render.
 * @param props.studyBusy - Scoped Next fence and saving presentation.
 * @param props.draft - Shared window draft state for the shown edition.
 * @param props.choiceDraft Ordered choice and revision owned by the shared draft lane.
 * @param props.choiceSubmission Window-owned choice result and recovery.
 * @param props.choiceStatusPanel Primary material panel for the scope of the modal.
 * @param props.draftVisible - Whether this copy may edit that state.
 * @param props.readPreviousCondition - Exact historical read for the earlier saved answer.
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
  study,
  studyBusy,
  draft,
  choiceDraft,
  choiceSubmission,
  choiceStatusPanel,
  draftVisible,
  readPreviousCondition,
}: Pick<
  Props,
  | 't'
  | 'getSource'
  | 'sourceRecovery'
  | 'removedFromProgram'
  | 'onNext'
  | 'onReplace'
  | 'onFocusHeading'
  | 'study'
  | 'studyBusy'
  | 'draft'
  | 'choiceDraft'
  | 'choiceSubmission'
  | 'choiceStatusPanel'
  | 'draftVisible'
  | 'readPreviousCondition'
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
  const newer = notice === 'record-newer'
  const current = !removed && view.isCurrentVersion
  const replacement = replacementCopy(removed, notice)
  const freshnessId = useId()
  const lastFocusedControl = useRef<HTMLElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const [mark, setMark] = useState<HTMLButtonElement | null>(null)
  const controlRef = useCallback<RefCallback<HTMLElement>>(
    (control) => () => {
      // Capture focus before the disappearing control is detached from this copy.
      if (control?.ownerDocument.activeElement === control) {
        lastFocusedControl.current = control
      }
    },
    [],
  )
  useLayoutEffect(() => {
    const former = lastFocusedControl.current
    lastFocusedControl.current = null
    const owner = former?.ownerDocument
    const lostCopy = former?.hasAttribute('data-draft-local-copy')
    const refusal = former?.tagName === 'INPUT' ? newer : removed
    if ((lostCopy || refusal) && owner && owner.activeElement === owner.body) onFocusHeading?.()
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
        bodyRef={body}
      />
      <StepKindFooter
        t={t}
        view={view}
        newer={newer}
        answerRef={controlRef}
        copyRef={controlRef}
        condition={{
          address,
          readPreviousCondition: draftVisible ? readPreviousCondition : undefined,
          sourceRecovery,
        }}
        draft={draft}
        choiceDraft={choiceDraft}
        choiceSubmission={choiceSubmission}
        choiceStatusPanel={choiceStatusPanel}
        draftVisible={draftVisible}
      />
      {current && (
        <StepActions
          t={t}
          next={next}
          onNext={onNext}
          actionRef={controlRef}
          study={study}
          studyBusy={studyBusy}
          mark={setMark}
        />
      )}
      {study && mark && (
        <StudyFeedback
          t={t}
          study={study}
          mark={mark}
          focusHeading={() => {
            focusMaterial(body.current, onFocusHeading)
          }}
        />
      )}
      {/* Announce in place without moving the retained material, Next, or focus. */}
      <div className="dsh-learn-step-freshness">
        <p id={freshnessId} aria-live="polite" aria-atomic="true">
          {replacement ? t(replacement) : null}
        </p>
        {replacement && (
          <Button
            ref={controlRef}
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
  return (
    <div className="dsh-learn-step-material" data-unsettled={step.kind !== 'ready' || undefined}>
      {step.kind === 'ready' ? (
        <ReadyStep
          t={t}
          step={step}
          draft={props.draft}
          choiceDraft={props.choiceDraft}
          choiceSubmission={props.choiceSubmission}
          choiceStatusPanel={props.choiceStatusPanel}
          draftVisible={props.draftVisible}
          readPreviousCondition={props.readPreviousCondition}
          getSource={getSource}
          sourceRecovery={sourceRecovery}
          removedFromProgram={removedFromProgram}
          onNext={onNext}
          onReplace={onReplace}
          onFocusHeading={onFocusHeading}
          study={props.study}
          studyBusy={props.studyBusy}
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
