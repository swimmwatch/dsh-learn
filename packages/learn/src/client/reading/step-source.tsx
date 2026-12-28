import { Button, Modal, ReferenceChip } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { SourceChip, SourceView } from 'dsh-learn/types'
import { useId } from 'react'

import type { Translate } from '../host-types.ts'
import { courseDiagnosticInstruction } from '../library/index.ts'
import { stepFileUrl } from './step-file-link.ts'
import type { useStepSource } from './use-step-source.ts'

type SourceState = ReturnType<typeof useStepSource>
export type SourceRecovery = { returnToLibrary: () => void; rereadStep: () => void }

function versionLabel(t: Translate, version: number, older: boolean) {
  const label = t('lessonSourceVersion').replace('{version}', String(version))
  return older ? `${label} · ${t('lessonSourceEarlier')}` : label
}

/**
 * @param props - A block's ordered source entries and the source selection intent.
 * @param props.t - Lesson translator.
 * @param props.chips - Exact references in material order.
 * @param props.open - Open one reference from this copy when its read is available.
 * @returns Active or display-only native references, without any preloaded details.
 */
export function StepSources({
  t,
  chips,
  open,
}: {
  t: Translate
  chips: SourceChip[]
  open: SourceState['open']
}) {
  if (chips.length === 0) return null
  return (
    <ul className="dsh-learn-step-sources" aria-label={t('lessonSources')}>
      {chips.map((chip, position) => {
        const version = versionLabel(t, chip.ref.materialVersion, chip.olderVersion)
        const label = `${chip.title} · ${version}`
        return (
          <li key={position}>
            <ReferenceChip
              appearance="file"
              label={label}
              title={label}
              {...(chip.available && open
                ? {
                    onActivate() {
                      open(chip)
                    },
                  }
                : {})}
            />
            {!chip.available && <span> · {t('lessonSourceUnavailable')}</span>}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Keep the inspected file visible even when it cannot be downloaded. A scoped address identifies
 * the file but does not replace the server's download permission.
 * @param props - Retained file evidence and its display context.
 * @param props.t - Saved-copy labels in the current locale.
 * @param props.files - Files proved for this source version.
 * @param props.courseId - Course scope for any projected download URL.
 * @returns File facts with download links only where both conditions hold.
 */
function SavedCopy({
  t,
  files,
  courseId,
}: {
  t: Translate
  files: SourceView['files']
  courseId: string
}) {
  const heading = useId()
  return (
    <>
      <strong id={heading}>{t('lessonSourceSaved')}</strong>
      <ol aria-labelledby={heading}>
        {files.map((file) => {
          const href = stepFileUrl(file, courseId)
          return (
            <li key={file.fileId}>
              {href && file.downloadable ? (
                <a href={href} download={file.fileName}>
                  {t('lessonSourceDownload')}: {file.fileName}
                </a>
              ) : (
                file.fileName
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}

/**
 * A live URL is not the inspected copy. Warn before opening it and leave an unusable or non-web
 * address non-interactive without losing the recorded inspection time or omission reason.
 * @param props - Metadata for a source without a retained copy.
 * @param props.t - Supplies the external-content warning and unavailable-address fallback.
 * @param props.detail - Recorded inspection facts and an untrusted, possibly missing URL.
 * @returns Recorded metadata and an optional link to the live original.
 */
function OriginalOnly({ t, detail }: { t: Translate; detail: SourceView }) {
  const { originalUrl, readAt, noCopyReason } = detail
  const warning = useId()
  const address = originalUrl === null ? null : URL.parse(originalUrl)
  const eligible = address?.protocol === 'http:' || address?.protocol === 'https:'
  return (
    <>
      <p>
        {t('lessonSourceReadAt')}: <time dateTime={readAt}>{readAt}</time>
      </p>
      <p>{noCopyReason ?? t('lessonSourceNoCopy')}</p>
      {eligible ? (
        <>
          <p id={warning}>{t('lessonSourceChanged')}</p>
          <a
            href={address.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-describedby={warning}
          >
            {t('lessonSourceOpenOriginal')}
          </a>
        </>
      ) : (
        <p>{t('lessonSourceUnavailable')}</p>
      )}
    </>
  )
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Renders supplied availability, locator and excerpt kind without a lookup or retry.
function SourceContent({
  t,
  detail,
  courseId,
}: {
  t: Translate
  detail: SourceView
  courseId: string
}) {
  const { availability, ref, files, noCopyReason, excerpt } = detail
  return (
    <>
      {availability === 'copy' && <SavedCopy t={t} files={files} courseId={courseId} />}
      {availability === 'unavailable' && <p>{t('lessonSourceUnavailable')}</p>}
      {availability === 'original-only' ? (
        <OriginalOnly t={t} detail={detail} />
      ) : (
        noCopyReason !== null && <p>{noCopyReason}</p>
      )}
      {ref.locator.kind !== 'unknown' && <p>{ref.locator.label}</p>}
      {excerpt !== null && (
        <div>
          <strong>
            {t(ref.fragmentKind === 'derived' ? 'lessonSourceDescription' : 'lessonSourceExcerpt')}
          </strong>
          <p className="dsh-learn-source-excerpt">{excerpt}</p>
        </div>
      )}
    </>
  )
}

type DetailProps = {
  t: Translate
  detail: SourceState['detail']
  courseId: string
  courseTitle: string
  recovery: SourceRecovery
}

/**
 * Retry a transient read in place. Recovery that leaves or refreshes the step closes the source
 * selection first, cancelling its pending work before the window changes context.
 * @param props - A source dialog selection and the actions available to its owning panel.
 * @param props.t - Maps each read refusal to its own explanation and available action.
 * @param props.detail - Current selection, including its local retry and cancellation controls.
 * @param props.courseId - Course scope for any retained source files.
 * @param props.courseTitle - Identifies the course in diagnostic guidance.
 * @param props.recovery - Navigation and reread intents outside the dialog's own read lifecycle.
 * @returns The current source read state without creating another navigation state.
 */
function SourceResult({
  t,
  detail,
  courseId,
  courseTitle,
  recovery,
}: DetailProps & { detail: NonNullable<SourceState['detail']> }) {
  const { result, close, retry } = detail
  function recover(action: () => void) {
    close()
    action()
  }
  switch (result?.kind) {
    case undefined:
      return <p role="status">{t('lessonSourceLoading')}</p>
    case 'ready':
      return <SourceContent t={t} detail={result.source} courseId={courseId} />
    case 'retryable':
      return (
        <>
          <p role="alert">{t('lessonSourceLoadFailed')}</p>
          <Button
            variant="outline"
            onClick={(event) => {
              // Retry removes its own button; keep focus on the dialog's persistent tab stop.
              const dialog = event.currentTarget.closest('[role="dialog"]')
              const closeLabel = t('lessonSourceClose')
              dialog?.querySelectorAll('button').forEach((button) => {
                if (button.getAttribute('aria-label') === closeLabel) {
                  button.focus({ preventScroll: true })
                }
              })
              retry()
            }}
          >
            {t('libraryRetry')}
          </Button>
        </>
      )
    case 'missing':
    case 'deleting':
      return (
        <>
          <p role="alert">
            {t(result.kind === 'deleting' ? 'libraryCourseDeleting' : 'libraryCourseNotFound')}
          </p>
          <Button
            variant="outline"
            onClick={() => {
              recover(recovery.returnToLibrary)
            }}
          >
            {t('lessonSourceReturnToLibrary')}
          </Button>
        </>
      )
    case 'diagnostic-required':
      return (
        <div role="alert">
          <p>{t('libraryCourseDiagnosticWait')}</p>
          <p>{courseDiagnosticInstruction(t, courseTitle)}</p>
        </div>
      )
    case 'entity-not-found':
      return (
        <>
          <p role="alert">{t('lessonSourceNotInStep')}</p>
          <Button
            variant="outline"
            onClick={() => {
              recover(recovery.rereadStep)
            }}
          >
            {t('lessonSourceReread')}
          </Button>
        </>
      )
  }
}

/**
 * @param props - The current source selection, shown course and owning panel's recovery intents.
 * @returns A native dialog rather than a second step or navigation state.
 */
export function StepSourceDetail(props: DetailProps) {
  const { t, detail } = props
  if (detail === null) return null
  const { chip, result, close } = detail
  const olderVersion = result?.kind === 'ready' ? result.source.olderVersion : chip.olderVersion
  return (
    <Modal
      open
      onClose={close}
      title={chip.title}
      closeLabel={t('lessonSourceClose')}
      className="dsh-learn-source-dialog"
      contentClassName="dsh-learn-source-content"
    >
      <p>{versionLabel(t, chip.ref.materialVersion, olderVersion)}</p>
      <SourceResult {...props} detail={detail} />
    </Modal>
  )
}
