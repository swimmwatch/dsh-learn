import { Button, Modal, ReferenceChip } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { SourceChip, SourceView } from 'dsh-learn/types'
import { useId, useRef } from 'react'

import type { Translate } from '../host-types.ts'
import { stepFileUrl } from './step-file-link.ts'
import type { useStepSource } from './use-step-source.ts'

type SourceState = ReturnType<typeof useStepSource>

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

/**
 * @param props - Only the current source selection and dialog intents.
 * @param props.t - Lesson translator.
 * @param props.detail - Current source selection and local retry/close intents.
 * @param props.courseId - Shown step's course identity for issued file links.
 * @returns A native dialog rather than a second step or navigation state.
 */
export function StepSourceDetail({
  t,
  detail,
  courseId,
}: {
  t: Translate
  detail: SourceState['detail']
  courseId: string
}) {
  const version = useRef<HTMLParagraphElement>(null)
  if (detail === null) return null
  const { chip, result, close, retry } = detail
  return (
    <Modal
      open
      onClose={close}
      title={chip.title}
      closeLabel={t('lessonSourceClose')}
      className="dsh-learn-source-dialog"
      contentClassName="dsh-learn-source-content"
    >
      <p ref={version} tabIndex={-1}>
        {versionLabel(t, chip.ref.materialVersion, result?.olderVersion ?? chip.olderVersion)}
      </p>
      {result === undefined && <p role="status">{t('lessonSourceLoading')}</p>}
      {result === null && (
        <>
          <p role="alert">{t('lessonSourceLoadFailed')}</p>
          <Button
            variant="outline"
            onClick={() => {
              version.current?.focus({ preventScroll: true })
              retry()
            }}
          >
            {t('libraryRetry')}
          </Button>
        </>
      )}
      {result && <SourceContent t={t} detail={result} courseId={courseId} />}
    </Modal>
  )
}
