import {
  Button,
  IconCheckOutlineMedium,
  type MarkdownLabels,
  StateDot,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ChoiceForm as ChoiceFormView, ExerciseView } from 'dsh-learn/types'
import { useLayoutEffect, useRef } from 'react'

import type { Translate } from '../host-types.ts'
import { ChoiceForm } from '../practice/index.ts'
import type { ChoiceSubmissionSurface } from './choice-submission.ts'
import type { ChoiceDraftSurface } from './draft-autosave.ts'
import { draftNotice } from './lesson-copy.ts'
import { SafeMarkdown } from './safe-markdown.tsx'
import { StudiedStatus } from './studied-status.tsx'

const verdictCopy = {
  correct: 'lessonChoiceCorrect',
  partial: 'lessonChoicePartial',
  incorrect: 'lessonChoiceIncorrect',
} as const
const issueCopy = {
  'invalid-id': undefined,
  'record-newer': 'lessonCourseRecordNewer',
  unreadable: 'lessonChoiceUnreadable',
  gone: 'lessonTargetUnavailable',
  storage: 'lessonChoiceIdUnavailable',
  reset: 'lessonChoiceResetFailed',
} as const

interface Props {
  t: Translate
  exercise: ExerciseView
  form: ChoiceFormView
  draft: ChoiceDraftSurface | undefined
  submission: ChoiceSubmissionSurface | undefined
  visible: boolean | undefined
  statusPanel: HTMLElement | null | undefined
}

const pointsLine = (text: string, points: number, max: number) =>
  text.replace('{points}', String(points)).replace('{max}', String(max))

/**
 * @param props Confirmed receipt for the active answer and current locale.
 * @param props.t Current locale.
 * @param props.last Confirmed state of this answer.
 * @returns Result facts already confirmed by the Host, not a local verdict or progress update.
 */
function Outcome(props: { t: Translate; last: ChoiceSubmissionSurface['last'] }) {
  const { t, last } = props
  if (last?.status === 'failed') {
    return (
      <div className="dsh-learn-choice-feedback" role="alert">
        <p>
          <StateDot state="error" /> {t('lessonChoiceFailure')}
        </p>
        <p>{t('lessonChoiceFailureHint')}</p>
      </div>
    )
  }
  const attempt = last?.attempt
  if (!attempt) return null
  const { result, attemptNumber, maxPoints, verdict } = attempt
  const label = t('lessonChoiceAttempt').replace('{attempt}', String(attemptNumber))
  const parts = result.correctParts
  const partsLabel = parts
    ? t('lessonChoiceParts')
        .replace('{correct}', String(parts.correct))
        .replace('{total}', String(parts.total))
    : undefined
  return (
    <div className="dsh-learn-choice-feedback" role="status">
      <p>
        <VerdictMarker success={result.success} /> {t(verdictCopy[verdict])}
      </p>
      <p>{pointsLine(label, result.points, maxPoints)}</p>
      {result.success && maxPoints === 0 && <p>{t('lessonChoiceZeroSuccess')}</p>}
      <p>{result.message}</p>
      {partsLabel && <p>{partsLabel}</p>}
      {result.comment && <p>{result.comment}</p>}
    </div>
  )
}

function VerdictMarker({ success }: { success: boolean }) {
  return success ? (
    <IconCheckOutlineMedium size={16} aria-hidden="true" />
  ) : (
    <StateDot state="error" />
  )
}

/**
 * @param props A choice answer and its own display form and locale.
 * @param props.ids Selected option IDs in the answer.
 * @param props.form The condition those IDs refer to.
 * @param props.labels Safe Markdown control labels.
 * @returns Historical or conflicting input, never a current editable choice.
 */
function ReadOnlyChoice(props: {
  ids: readonly string[]
  form: ChoiceFormView
  labels: MarkdownLabels
}) {
  const { ids, form, labels } = props
  const selected = ids.flatMap((id) => form.options.filter(({ itemId }) => itemId === id))
  return (
    <ul>
      {selected.map(({ itemId, markdown }) => (
        <li key={itemId}>
          <SafeMarkdown text={markdown} labels={labels} />
        </li>
      ))}
    </ul>
  )
}

/**
 * @param props The confirmed earlier answer and any local input from superseded editions.
 * @returns Copies labeled by edition, outside the new form.
 */
function EarlierChoices(
  props: Pick<Props, 't' | 'exercise' | 'draft'> & { labels: MarkdownLabels },
) {
  const {
    t,
    exercise: { previousAnswer },
    draft,
    labels,
  } = props
  return (
    <>
      {previousAnswer && (
        <EarlierChoice
          t={t}
          label="lessonDraftPrevious"
          version={previousAnswer.stepVersion}
          input={{ answer: previousAnswer.answer, form: previousAnswer.shownForm }}
          labels={labels}
        />
      )}
      {draft?.earlierInput.map(([version, input]) => (
        <EarlierChoice
          key={version}
          t={t}
          label="lessonDraftEarlierInput"
          version={version}
          input={input}
          labels={labels}
        />
      ))}
    </>
  )
}

type EarlierInput = ChoiceDraftSurface['earlierInput'][number][1]
/**
 * @param props Edition-local proof, including the text of the selected options.
 * @param props.t Current locale.
 * @param props.label Saved or unsaved answer label.
 * @param props.version Exact earlier version.
 * @param props.input Selection and its original condition.
 * @param props.labels Safe Markdown control labels.
 * @returns An answer separate from the current input.
 */
function EarlierChoice(props: {
  t: Translate
  label: string
  version: number
  input: EarlierInput
  labels: MarkdownLabels
}) {
  const {
    t,
    label,
    version,
    input: { answer, form },
    labels,
  } = props
  return (
    <div className="dsh-learn-step-blocks">
      <p>{t(label).replace('{version}', String(version))}</p>
      {answer.kind === 'text' && <p>{answer.value}</p>}
      {answer.kind !== 'text' && form.kind !== 'text' && (
        <ReadOnlyChoice ids={answer.optionIds} form={form} labels={labels} />
      )}
    </div>
  )
}

/**
 * @param props Shared conflict authority, reported only in the invoking panel's locale.
 * @returns Explicit saved/local decisions without a write until the learner chooses.
 */
function Conflict(
  props: Pick<Props, 't' | 'visible'> & {
    conflict: NonNullable<ChoiceDraftSurface['conflict']>
    labels: MarkdownLabels
  },
) {
  const { t, visible, conflict, labels } = props
  const { form, saved } = conflict
  return (
    <div>
      <p role="alert">{t('lessonDraftConflict')}</p>
      {form ? (
        <ReadOnlyChoice ids={saved.optionIds} form={form} labels={labels} />
      ) : (
        <p>{t('lessonChoiceConflictFormUnavailable')}</p>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={!visible}
        onClick={() => {
          conflict.choose(true)
        }}
      >
        {t('lessonDraftKeepOwn')}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={!visible || !form}
        onClick={() => {
          conflict.choose(false)
        }}
      >
        {t('lessonDraftKeepStored')}
      </Button>
    </div>
  )
}

function editLabel(last: ChoiceSubmissionSurface['last']) {
  if (last?.status === 'failed') return 'lessonChoiceReturn'
  if (last?.attempt)
    return last.attempt.verdict === 'correct' ? 'lessonChoiceNewAttempt' : 'lessonChoiceEdit'
}

/**
 * @param props Current native receipt, available actions and keyboard return intent.
 * @param props.t Current locale.
 * @param props.submission Window-owned submission actions.
 * @param props.disabled Whether outcome or draft fences actions.
 * @param props.visible Whether this panel copy can act.
 * @param props.onEdit Explicit return to the answer.
 * @returns Actions paired with the inline result, never with pending Send itself.
 */
function ChoiceActions(props: {
  t: Translate
  submission: ChoiceSubmissionSurface
  disabled: boolean
  visible: boolean | undefined
  onEdit: () => void
}) {
  const { t, submission, disabled, visible, onEdit } = props
  const { last, unknown, dialog, reset } = submission
  const edit = submission.unprovedSelection ? undefined : editLabel(last)
  return (
    <div className="dsh-learn-choice-result-actions">
      {unknown && !dialog && (
        <Button
          type="button"
          variant="outline"
          disabled={!visible}
          onClick={() => {
            submission.statusDialog(true)
          }}
        >
          {t('lessonStudyStatusCheck')}
        </Button>
      )}
      {edit && (
        <Button type="button" variant="outline" disabled={disabled} onClick={onEdit}>
          {t(edit)}
        </Button>
      )}
      {reset && (
        <Button type="button" variant="outline" disabled={disabled} onClick={reset}>
          {t('lessonChoiceReset')}
        </Button>
      )}
    </div>
  )
}

/**
 * @param props Current result, its addressed actions and the owning panel copy.
 * @returns A persistent region with the sole grading indicator.
 */
function ChoiceResult(
  props: Pick<Props, 't' | 'submission' | 'exercise' | 'visible'> & {
    waiting: boolean
    disabled: boolean
    onEdit: () => void
  },
) {
  const { t, submission, exercise, visible, waiting, disabled, onEdit } = props
  const best = submission?.effective ?? exercise.effective
  return (
    <div className="dsh-learn-choice-result">
      <div className="dsh-learn-choice-progress">
        {waiting && (
          <p role="status">
            <StateDot state="ongoing" /> {t('lessonChoiceChecking')}
          </p>
        )}
      </div>
      <Outcome t={t} last={submission?.last ?? null} />
      {submission?.unprovedSelection && <p>{t('lessonChoiceFormLost')}</p>}
      {exercise.budget.limit === null && <p>{t('lessonChoiceUnlimitedAttempts')}</p>}
      <p>{pointsLine(t('lessonChoiceBest'), best.points, best.maxPoints)}</p>
      {submission && (
        <ChoiceActions
          t={t}
          submission={submission}
          disabled={disabled}
          visible={visible}
          onEdit={onEdit}
        />
      )}
    </div>
  )
}

/**
 * @param props The already-mounted panel and its transient submission recovery, if any.
 * @returns The existing native status overlay once, on the primary visible copy.
 */
function ChoiceStatus(props: Pick<Props, 't' | 'submission' | 'statusPanel'>) {
  const { t, submission, statusPanel } = props
  if (!submission?.dialog || !statusPanel) return null
  return (
    <StudiedStatus
      title={t('lessonStudyStatusTitle')}
      body={t('lessonChoiceStatusHint')}
      checkLabel={t('lessonStudyStatusCheck')}
      panel={statusPanel}
      checking={submission.readingStatus}
      onCheck={submission.recheck}
      onClose={() => {
        submission.statusDialog(false)
      }}
    />
  )
}

/**
 * @param props The confirmed exercise, local draft and the same panel's submission recovery.
 * @returns Local warnings that do not alter confirmed points or navigation.
 */
function ChoiceNotices(props: Pick<Props, 't' | 'exercise' | 'draft' | 'submission' | 'visible'>) {
  const { t, exercise, draft, submission, visible } = props
  const notice = draft?.notice && draftNotice[draft.notice]
  const retry = visible ? draft?.retry : undefined
  const issue = statusIssue(t, submission?.issue, exercise.unreadableCount)
  return (
    <>
      <div className="dsh-learn-choice-draft-notice">
        {/* Reserve the localized failure text and Retry together, without an overlay over Next. */}
        <p role="alert" aria-hidden={!notice} style={{ visibility: notice ? 'visible' : 'hidden' }}>
          {t(notice ?? 'lessonDraftSaveFailed')}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={retry}
          disabled={!retry}
          aria-hidden={!retry}
          style={{ visibility: retry ? 'visible' : 'hidden' }}
        >
          {t('lessonDraftRetry')}
        </Button>
      </div>
      {issue && <p role="alert">{issue}</p>}
    </>
  )
}

function statusIssue(
  t: Translate,
  issue: ChoiceSubmissionSurface['issue'],
  unreadableCount: number,
) {
  if (unreadableCount > 1)
    return t('lessonChoiceUnreadableMany').replace('{count}', String(unreadableCount))
  const message = issue && issueCopy[issue]
  if (message) return t(message)
  if (unreadableCount === 1) return t('lessonChoiceUnreadable')
}

function useEditFocus(disabled: boolean, edit: (() => void) | undefined) {
  const root = useRef<HTMLDivElement>(null)
  const restore = useRef(false)
  useLayoutEffect(() => {
    if (!restore.current || disabled) return
    restore.current = false
    const node = root.current
    // Edit and New attempt restore a nonempty native submission before returning focus.
    const target = node?.querySelector<HTMLInputElement>('input:checked')
    target?.focus({ preventScroll: true })
  })
  return {
    root,
    onEdit: () => {
      restore.current = true
      edit?.()
    },
  }
}

function displayState({ submission, visible, draft }: Props) {
  const { waiting, locked } = submissionDisplay(submission)
  const actionsBlocked = locked || !visible || !draft?.edit
  const disabled =
    actionsBlocked || Boolean(submission?.last?.attempt || submission?.unprovedSelection)
  return { waiting: waiting && visible === true, actionsBlocked, disabled }
}

function submissionDisplay(submission: ChoiceSubmissionSurface | undefined) {
  if (!submission) return { waiting: false, locked: false }
  return {
    waiting: submission.pending,
    locked: submission.unknown || submission.fenced || submission.pending || submission.busy,
  }
}

function formError(t: Translate, format: ChoiceSubmissionSurface['format'], required: string) {
  if (format === 'answer-empty') return required
  if (format === 'answer-format') return t('lessonChoiceFormat')
}

/**
 * @param props Ordered choices, confirmed result, and addressed intents from the shared window.
 * @returns The answer inside the existing step frame, between condition and the corrected Next.
 */
export function ChoiceAnswer(props: Props) {
  const { t, draft, submission } = props
  const form = submission?.form ?? draft?.form ?? props.form
  const labels = {
    code: { copyLabel: t('lessonCopyCode'), copiedLabel: t('lessonCopiedCode') },
    footnotes: t('lessonFootnotes'),
  }
  const { waiting, actionsBlocked, disabled } = displayState(props)
  const { root, onEdit } = useEditFocus(disabled, submission?.edit)
  return (
    <div ref={root}>
      <ChoiceInputs
        props={props}
        form={form}
        labels={labels}
        disabled={disabled}
        result={
          <ChoiceResult {...props} waiting={waiting} disabled={actionsBlocked} onEdit={onEdit} />
        }
      />
      <ChoiceStatus {...props} />
      <ChoiceNotices {...props} />
      <ChoiceHistory {...props} form={form} labels={labels} />
    </div>
  )
}

/**
 * @param props The displayed variant, current form inputs and reserved result region.
 * @param props.props The active choice's confirmed read and window intents.
 * @param props.form Ordered form of the confirmed variant.
 * @param props.labels Safe Markdown control labels.
 * @param props.disabled Whether draft or submission precludes edits.
 * @param props.result The kept result region below Send.
 * @returns G1's ordered native form with this window's actions, not a second answer owner.
 */
function ChoiceInputs(props: {
  props: Props
  form: ChoiceFormView
  labels: MarkdownLabels
  disabled: boolean
  result: React.ReactNode
}) {
  const {
    props: {
      t,
      exercise: { spec },
      draft,
      submission,
    },
    form,
    labels,
    disabled,
    result,
  } = props
  const single = form.kind === 'single-choice'
  const required = t(single ? 'lessonChoiceSingleRequired' : 'lessonChoiceMultipleRequired')
  return (
    <ChoiceForm
      kind={form.kind}
      options={form.options}
      disabled={disabled}
      instruction={t(single ? 'lessonChoiceSingle' : 'lessonChoiceMultiple')}
      selectedItemIds={submission?.selected ?? draft?.answer.optionIds ?? []}
      markdownLabels={labels}
      sendLabel={t('lessonChoiceSend')}
      requiredMessage={required}
      inputError={formError(t, submission?.format, required)}
      facts={{
        maximum: t('lessonChoiceMaximum').replace('{points}', String(spec.maxPoints)),
        scoring: spec.scoringText,
        success: spec.successText,
      }}
      onSelectionChange={(ids) => {
        if (submission) submission.select(ids)
        else draft?.edit?.(ids)
      }}
      onSend={() => {
        submission?.send()
      }}
      result={result}
    />
  )
}

function ChoiceHistory(
  props: Pick<Props, 't' | 'exercise' | 'draft' | 'visible' | 'form'> & { labels: MarkdownLabels },
) {
  const conflict = props.draft?.conflict
  return (
    <>
      {conflict && <Conflict {...props} conflict={conflict} />}
      <EarlierChoices {...props} />
    </>
  )
}
