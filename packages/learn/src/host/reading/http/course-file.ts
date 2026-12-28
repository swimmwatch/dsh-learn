import { COURSE_READ_ERROR } from '../../../shared/course-read-errors.ts'
import { LEARN_INVALID_INPUT_CODE } from '../../../shared/input-limits.ts'
import { isCourseId } from '../../library/index.ts'
import type { ValidationIssue } from '../../types.ts'
import {
  COURSE_FILE_PREFIX,
  type CourseFileAccess,
  type FileAccessFailure,
} from '../model/file-link.ts'
import { selectCourseFile } from '../service/course-file.ts'
import {
  COURSE_FILE_PREFIX_BYTES,
  courseFileHeaders,
  selectFileResponse,
  setFilePresentation,
} from './course-file-policy.ts'

const BAD_REQUEST = 400
const FORBIDDEN = 403
const NOT_FOUND = 404
const GONE = 410
const SERVICE_UNAVAILABLE = 503
const DOWNLOAD_PARAMETER = 'download'
const DOWNLOAD_VALUE = '1'
const closedOpening = { kind: 'storage-unavailable', reason: 'not-open' } as const
const openingIsClosed = (opening?: AbortSignal) => opening?.aborted === true

function filePath(pathname: string) {
  if (!pathname.startsWith(`${COURSE_FILE_PREFIX}/`)) return []
  return pathname.slice(COURSE_FILE_PREFIX.length + 1).split('/')
}

function address(url: URL) {
  const [courseId = '', fileId = '', ...extra] = filePath(url.pathname)
  const issues: ValidationIssue[] = []
  const addIssue = (path: string, reason: ValidationIssue['reason']) =>
    issues.push({ path, reason, limit: null })
  if (!isCourseId(courseId)) addIssue('courseId', 'format')
  if (!isCourseId(fileId)) addIssue('fileId', 'format')
  if (extra.length) addIssue('path', 'format')
  const values = url.searchParams.getAll(DOWNLOAD_PARAMETER)
  if (values.length > 1) addIssue(DOWNLOAD_PARAMETER, 'duplicate')
  else if (values.length === 1 && values[0] !== DOWNLOAD_VALUE)
    addIssue(DOWNLOAD_PARAMETER, 'unknown-value')
  if (url.searchParams.size !== values.length) addIssue('query', 'unknown-value')
  return { courseId, fileId, download: values.length === 1, issues }
}

function problem(request: Request, status: number, code: string, message: string, details: object) {
  const body =
    request.method === 'HEAD' ? null : JSON.stringify({ error: { code, message, details } })
  const headers = courseFileHeaders()
  headers.set('Content-Type', 'application/json')
  return new Response(body, { status, headers })
}

type Peer = { readonly principal: { readonly kind: string } }
type Selection = ReturnType<typeof selectCourseFile>
type SelectedFile = Extract<Selection, { kind: 'file' }>['file']
type Failure = Exclude<Selection, { kind: 'file' }> | FileAccessFailure

/**
 * Preserve the public distinction between a gone course, a refused read and unavailable content.
 * Never propagate the storage failure text for pending cleanup.
 * @param request Determines whether the error has a body as well as status and headers.
 * @param failure Classified file or course admission outcome.
 * @param courseId Address used for errors about the course rather than its file.
 * @param fileId Requested file identity, not a local path.
 * @returns The authenticated route's error representation.
 */
function accessProblem(request: Request, failure: Failure, courseId: string, fileId: string) {
  const reply = (status: number, code: string, message: string, details: object) =>
    problem(request, status, code, message, details)
  const unavailable = (details: object) =>
    reply(SERVICE_UNAVAILABLE, COURSE_READ_ERROR.unreadable, 'Содержимое недоступно.', details)
  switch (failure.kind) {
    case 'course-not-found':
      return reply(NOT_FOUND, COURSE_READ_ERROR.missing, 'Курс не найден или уже удалён.', {
        courseId,
      })
    case 'course-deleting':
      return reply(GONE, COURSE_READ_ERROR.deleting, 'Курс удаляется.', {
        courseId,
        lastFailure: failure.cleanupFailed ? 'При очистке курса произошёл сбой.' : null,
      })
    case 'course-unreadable':
      return unavailable({ entity: 'course', id: courseId, reason: failure.reason })
    case 'file-not-found':
      return reply(NOT_FOUND, COURSE_READ_ERROR.entityNotFound, 'Файл не найден.', {
        entity: 'file',
        id: fileId,
      })
    case 'diagnostic-required':
      return reply(
        FORBIDDEN,
        COURSE_READ_ERROR.diagnosticRequired,
        'Сначала пройдите диагностику.',
        {
          courseId,
        },
      )
    case 'content-unavailable':
      return unavailable({ entity: failure.entity, id: failure.id, reason: failure.reason })
    case 'storage-unavailable':
      return reply(
        SERVICE_UNAVAILABLE,
        COURSE_READ_ERROR.storageUnavailable,
        'Хранилище курсов недоступно.',
        { reason: failure.reason },
      )
  }
}

function lostAdmission(request: Request, file: SelectedFile) {
  if (file.isVisible?.() !== false) return undefined
  return accessProblem(request, { kind: 'file-not-found' }, file.courseId, file.fileId)
}

/**
 * A material can be erased while reading its bytes: check visibility again before enqueueing.
 * @param body The selected descriptor's stream, left idle until the consumer pulls.
 * @param file The admitted placement and its live visibility check, if required.
 * @param request Lifetime of the response consumer.
 * @param opening Lifetime of the store that proved the current use.
 * @returns A stream that stops exposing newly read bytes when material use ends.
 */
function protectMaterialBody(
  body: ReadableStream<Uint8Array>,
  file: SelectedFile,
  request: AbortSignal,
  opening?: AbortSignal,
) {
  const { isVisible } = file
  if (file.role === 'step-media' || !isVisible) return body
  const requireVisible = () => {
    request.throwIfAborted()
    opening?.throwIfAborted()
    if (!isVisible()) throw new Error('Course file use ended')
  }
  // Forward demand to the selected descriptor only after proving current material use.
  const reader = body.getReader()
  let cancelled = false
  return new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        try {
          requireVisible()
          const { done, value } = await reader.read()
          if (cancelled) return
          requireVisible()
          if (done) controller.close()
          else controller.enqueue(value)
        } catch (error) {
          await reader.cancel(error).catch(() => undefined)
          throw error
        }
      },
      cancel(reason: unknown) {
        cancelled = true
        return reader.cancel(reason)
      },
    },
    { highWaterMark: 0 },
  )
}

/**
 * Header and body decisions must use the same verified descriptor. Release it here unless the
 * response stream has taken ownership.
 * @param request Supplies the HTTP selection and cancellation boundary.
 * @param file Already admitted identity and metadata, not proof that its bytes are unchanged.
 * @param download The validated presentation override.
 * @param opening Store lifetime to recheck after asynchronous admission steps.
 * @returns A representation, a header-only response or a classified read failure.
 */
async function serve(
  request: Request,
  file: SelectedFile,
  download: boolean,
  opening?: AbortSignal,
) {
  const opened = await file.open(request.signal)
  let transferred = false
  try {
    request.signal.throwIfAborted()
    opening?.throwIfAborted()
    const refusedAfterOpen = lostAdmission(request, file)
    if (refusedAfterOpen) return refusedAfterOpen
    if (opened.byteSize !== file.byteSize) {
      return accessProblem(
        request,
        { kind: 'content-unavailable', entity: 'file', id: file.fileId, reason: 'altered' },
        file.courseId,
        file.fileId,
      )
    }
    const plan = selectFileResponse(request, file)
    const { status, headers } = plan
    if (!plan.representation) return new Response(null, { status, headers })
    const prefix = await opened.readPrefix(COURSE_FILE_PREFIX_BYTES)
    request.signal.throwIfAborted()
    opening?.throwIfAborted()
    const refusedAfterPrefix = lostAdmission(request, file)
    if (refusedAfterPrefix) return refusedAfterPrefix
    setFilePresentation(headers, prefix, file, download)
    if (request.method === 'HEAD') return new Response(null, { status, headers })
    const body = plan.range ? opened.stream(plan.range) : opened.stream()
    const response = new Response(protectMaterialBody(body, file, request.signal, opening), {
      status,
      headers,
    })
    transferred = true
    return response
  } finally {
    if (!transferred) await opened.dispose()
  }
}

/**
 * @param access The ready binding for the admitted request, or its readiness failure.
 * @param classifyFailure Converts typed failures from the supplied storage and bytes collaborators.
 * @returns The owned course file responder, without route registration.
 */
export function createCourseFileHandler(
  access: (signal: AbortSignal) => Promise<CourseFileAccess>,
  classifyFailure: (error: unknown) => FileAccessFailure,
) {
  return async (request: Request, peer?: Peer) => {
    if (peer?.principal.kind !== 'owner') return new Response(null, { status: FORBIDDEN })
    const { courseId, fileId, download, issues } = address(new URL(request.url))
    if (issues.length)
      return problem(request, BAD_REQUEST, LEARN_INVALID_INPUT_CODE, 'Проверьте адрес файла.', {
        issues,
      })
    const { signal } = request
    let opening: AbortSignal | undefined
    try {
      signal.throwIfAborted()
      const port = await access(signal)
      signal.throwIfAborted()
      if (port.kind === 'ready') opening = port.opening
      const selected = selectCourseFile(port, courseId, fileId)
      if (selected.kind !== 'file') return accessProblem(request, selected, courseId, fileId)
      const response = await serve(request, selected.file, download, opening)
      if (!openingIsClosed(opening)) return response
      await response.body?.cancel().catch(() => undefined)
      signal.throwIfAborted()
      return accessProblem(request, closedOpening, courseId, fileId)
    } catch (error) {
      signal.throwIfAborted()
      const failure = openingIsClosed(opening) ? closedOpening : classifyFailure(error)
      return accessProblem(request, failure, courseId, fileId)
    }
  }
}
