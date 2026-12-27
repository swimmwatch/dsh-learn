import { COURSE_READ_ERROR } from '../../../shared/course-read-errors.ts'
import { isCourseId } from '../../library/index.ts'
import type { ValidationIssue } from '../../types.ts'
import {
  COURSE_FILE_PREFIX,
  type CourseFileAccess,
  DOWNLOAD_PARAMETER,
  DOWNLOAD_VALUE,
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
type Failure = Exclude<Selection, { kind: 'file' }> | FileAccessFailure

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
      return reply(NOT_FOUND, 'dsh-learn/entity-not-found', 'Файл не найден.', {
        entity: 'file',
        id: fileId,
      })
    case 'diagnostic-required':
      return reply(FORBIDDEN, 'dsh-learn/diagnostic-required', 'Сначала пройдите диагностику.', {
        courseId,
      })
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

function lostAdmission(request: Request, file: Extract<Selection, { kind: 'file' }>['file']) {
  if (file.isVisible?.() !== false) return undefined
  return accessProblem(request, { kind: 'file-not-found' }, file.courseId, file.fileId)
}

async function serve(
  request: Request,
  file: Extract<Selection, { kind: 'file' }>['file'],
  download: boolean,
) {
  const opened = await file.open(request.signal)
  let transferred = false
  try {
    request.signal.throwIfAborted()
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
    const refusedAfterPrefix = lostAdmission(request, file)
    if (refusedAfterPrefix) return refusedAfterPrefix
    setFilePresentation(headers, prefix, file, download)
    if (request.method === 'HEAD') return new Response(null, { status, headers })
    const body = plan.range ? opened.stream(plan.range) : opened.stream()
    const response = new Response(body, { status, headers })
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
      return problem(request, BAD_REQUEST, 'dsh-learn/invalid-input', 'Проверьте адрес файла.', {
        issues,
      })
    const { signal } = request
    try {
      signal.throwIfAborted()
      const port = await access(signal)
      signal.throwIfAborted()
      const selected = selectCourseFile(port, courseId, fileId)
      if (selected.kind !== 'file') return accessProblem(request, selected, courseId, fileId)
      return await serve(request, selected.file, download)
    } catch (error) {
      signal.throwIfAborted()
      return accessProblem(request, classifyFailure(error), courseId, fileId)
    }
  }
}
