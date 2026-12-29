import { Button } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ContentBlock } from 'dsh-learn/types'
import { useRef, useState } from 'react'

import type { Translate } from '../host-types.ts'
import { stepFileUrl } from './step-file-link.ts'

type ImageBlock = Extract<ContentBlock, { kind: 'image' }>
type ImageProps = { t: Translate; block: ImageBlock; courseId: string }

// Issued links don't include dimensions. Reserve room for local feedback, not a guessed image size.
const pendingMediaStyle = { minBlockSize: '6rem' }

/**
 * Keep alternative text readable while the image is absent, pending, or failed. Once loaded,
 * let the image supply that alternative without repeating it in the accessible caption.
 * @param props - Issued file link and metadata that survive omission or load failure.
 * @param props.t - Distinguishes omitted files from unavailable files and failed loads.
 * @param props.block - Caption and alternative text retained even without a usable file.
 * @param props.url - Course-scoped URL reused on retry; absent if no safe link is available.
 * @returns A figure that preserves reading context independently of image loading.
 */
function ImageFigure({
  t,
  block,
  url,
}: Pick<ImageProps, 't' | 'block'> & { url: string | undefined }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const figure = useRef<HTMLElement>(null)
  function retry() {
    figure.current?.focus({ preventScroll: true })
    // The failed image was removed. Remount only it and retain the issued URL and cache semantics.
    setState('loading')
  }
  const loaded = url !== undefined && state === 'ready'
  const omitted = block.file === null && block.fileUnavailable !== true
  return (
    <figure className="dsh-learn-step-image" tabIndex={-1} ref={figure}>
      {url === undefined ? (
        <p>{t(omitted ? 'lessonImageOmitted' : 'lessonImageUnavailable')}</p>
      ) : (
        <div style={loaded ? undefined : pendingMediaStyle}>
          {state === 'failed' ? (
            <>
              <p role="alert">{t('lessonImageError')}</p>
              <Button variant="outline" onClick={retry}>
                {t('lessonImageRetry')}
              </Button>
            </>
          ) : (
            <>
              {!loaded && <p role="status">{t('lessonImageLoading')}</p>}
              <img
                hidden={!loaded}
                src={url}
                alt={block.altText}
                onLoad={() => {
                  setState('ready')
                }}
                onError={() => {
                  setState('failed')
                }}
              />
            </>
          )}
        </div>
      )}
      <figcaption>
        {block.caption !== null && <p>{block.caption}</p>}
        <p aria-hidden={loaded || undefined}>{block.altText}</p>
      </figcaption>
    </figure>
  )
}

/**
 * @param props - A structured course image and the shown step's course scope.
 * @param props.t - Lesson translator.
 * @param props.block - Structured image and its retained metadata.
 * @param props.courseId - Shown step's course identity.
 * @returns The image and its local recovery or explicit omission, with retained text.
 */
export function StepImage({ t, block, courseId }: ImageProps) {
  const url = block.file === null ? undefined : stepFileUrl(block.file, courseId)
  return <ImageFigure key={url} t={t} block={block} url={url} />
}
