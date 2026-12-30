import { basename, isAbsolute, resolve } from 'node:path'

import type { ToolRunContext } from '@deepseek-ai/dsh-tools'

import {
  materialFileWindow,
  type ProvedMaterialFile,
  withAcquiredMaterialFile,
} from '../service/acquire-material-file.ts'
import type { AuthorizedMaterialFile, MaterialAcquisition } from '../service/material-ports.ts'

type Session = NonNullable<ToolRunContext['agent']>['session']
type Conversation = Pick<Session, 'inheritedEventCount' | 'readEvents'>
type FileRef = { attachmentId: string; name: string; bytes: number }
type Target = { targetKey: string }
type Metadata = { type: 'file' | 'directory' | 'other'; size?: number; version: string }
type StableFile = { target: Target; root: Target; size: number; version: string }
type Resolution = { cwd: string; signal: AbortSignal }
type Agent = {
  session: Conversation
  ctx: { get(name: 'fs' | 'workingDirectory' | 'attachments'): unknown }
}

interface Files {
  resolve(path: string, options: Resolution): Promise<Target>
  contains(root: Target, target: Target): boolean
  stat(target: Target, signal: AbortSignal): Promise<Metadata | undefined>
  readByteRange(
    target: Target,
    range: { offset: number; length: number },
    signal: AbortSignal,
  ): Promise<Uint8Array>
  processPath(target: Target): string
  processPathFromHostPath(hostPath: string): string | undefined
}

interface Directory {
  ensure(agent: Agent, signal: AbortSignal): Promise<string>
  get(session: Conversation): string
  host(session: Conversation): unknown
}

interface Attachments {
  fileHostPath(ref: FileRef): string | undefined
  readFileStream(ref: FileRef, signal: AbortSignal): AsyncIterable<Uint8Array>
}

type Scope = {
  fs: Files
  session: Conversation
  options: Resolution
  current: () => boolean
}
type Refusal = Extract<MaterialAcquisition, { kind: 'material-unavailable' }>
const unavailable = (reason: Refusal['reason']): Refusal => ({
  kind: 'material-unavailable',
  reason,
})
const denied = () => unavailable('access-denied')
const changed = () => unavailable('changed-while-reading')

const nativeRefusals = new Map<string, Refusal['reason']>([
  ['FS_NOT_FOUND', 'not-found'],
  ['FS_NOT_REGULAR_FILE', 'not-a-file'],
  ['FS_STALE_VERSION', 'changed-while-reading'],
  ['FS_TOO_LARGE', 'changed-while-reading'], // The native cap is the observed length.
  ['ATTACHMENT_CORRUPT', 'changed-while-reading'],
  ['ATTACHMENT_NOT_FOUND', 'not-found'],
])

function nativeFailure(error: unknown, copying = false): Refusal {
  const code = error instanceof Error && 'code' in error ? error.code : undefined
  if (typeof code !== 'string') return denied()
  const reason = nativeRefusals.get(code) ?? 'access-denied'
  if (copying && (reason === 'not-found' || reason === 'not-a-file')) return changed()
  return unavailable(reason)
}

function mappedPath(fs: Files, attachments: Attachments, ref: FileRef) {
  const hostPath = attachments.fileHostPath(ref)
  if (hostPath !== undefined) return fs.processPathFromHostPath(hostPath)
}

/**
 * Match DSH's model-facing file path against a native reference admitted in this Session.
 * @param scope The captured execution world and conversation.
 * @param attachments The current native attachment store.
 * @param location Exact execution-world path requested by the caller.
 * @returns This chat's matching durable reference, not a reference derived from tool arguments.
 */
async function findAttachment(scope: Scope, attachments: Attachments, location: string) {
  const { session, fs } = scope
  const events = await session.readEvents(session.inheritedEventCount)
  for (const event of events) {
    if (event.type !== 'user/message' || event.surfaceOp !== 'append') continue
    if (event.data.source.kind !== 'user' || event.sourceEventSeqs !== undefined) continue
    for (const part of event.data.content) {
      if (part.type !== 'file') continue
      // The attachment SDK is optional; the committed file block supplies its native ref.
      const { attachment } = part as { attachment: FileRef }
      if (mappedPath(fs, attachments, attachment) === location) return attachment
    }
  }
}

/**
 * Exhaust the native integrity-checked stream before exposing any of its chunks.
 * @param scope Captured conversation and its cancellation signal.
 * @param attachments The per-call attachment store from the trusted Agent context.
 * @param ref Native reference proved by the conversation's own human message.
 * @param write Sink into the current private staging scope.
 * @returns A refusal if the native stream has the wrong length.
 */
async function copyAttachment(
  scope: Scope,
  attachments: Attachments,
  ref: FileRef,
  write: Parameters<ProvedMaterialFile['copy']>[0],
) {
  const { signal } = scope.options
  let length = 0
  for await (const chunk of attachments.readFileStream(ref, signal)) {
    signal.throwIfAborted()
    length += chunk.byteLength
    if (length > ref.bytes) return changed()
    await write(chunk)
  }
  signal.throwIfAborted()
  if (length !== ref.bytes) return changed()
}

async function resolveScoped(scope: Scope, location: string) {
  if (scope.current()) return scope.fs.resolve(location, scope.options)
}

const validSize = (size: number | undefined): size is number =>
  size !== undefined && Number.isSafeInteger(size) && size >= 0

/**
 * Authorize using native canonical containment, not path spelling or OS read success.
 * @param scope Captured workspace and execution filesystem.
 * @param location Local file location in the execution world.
 * @returns Metadata sufficient to bind and size the one native read, or a refusal.
 */
async function workspaceTarget(scope: Scope, location: string) {
  const { fs, options } = scope
  const { cwd, signal } = options
  const root = await resolveScoped(scope, cwd)
  if (!root) return denied()
  const target = await resolveScoped(scope, location)
  if (!target) return denied()
  if (!fs.contains(root, target) || !scope.current()) return denied()
  const before = await fs.stat(target, signal)
  if (!before) return unavailable('not-found')
  if (before.type !== 'file') return unavailable('not-a-file')
  const { version, size } = before
  if (!version || !validSize(size)) return denied()
  if (!scope.current()) return denied()
  return { target, root, size, version }
}

/**
 * Check the same scope and version before handing off staged content. The native read has
 * no atomic version guard; the two observations detect changes that remain observable.
 * @param scope Captured workspace and execution filesystem.
 * @param location Address to resolve again after the copy.
 * @param before Confirmed target and version.
 * @returns A refusal if the snapshot's evidence no longer agrees.
 */
async function recheckWorkspace(scope: Scope, location: string, before: StableFile) {
  const { fs, options } = scope
  const { cwd, signal } = options
  const root = await resolveScoped(scope, cwd)
  if (root?.targetKey !== before.root.targetKey) return denied()
  const target = await resolveScoped(scope, location)
  if (!target || !scope.current()) return denied()
  if (target.targetKey !== before.target.targetKey) return changed()
  const after = await fs.stat(target, signal)
  signal.throwIfAborted()
  if (!scope.current()) return denied()
  if (!isStableWorkspaceStat(after, before)) return changed()
}

const isStableWorkspaceStat = (after: Awaited<ReturnType<Files['stat']>>, before: StableFile) =>
  after?.type === 'file' && after.version === before.version && after.size === before.size

async function copyWorkspace(
  scope: Scope,
  before: StableFile,
  write: Parameters<ProvedMaterialFile['copy']>[0],
) {
  const { signal } = scope.options
  let offset = 0
  do {
    signal.throwIfAborted()
    if (!scope.current()) return denied()
    const length = Math.min(materialFileWindow, before.size - offset)
    // Even an empty file must pass the native content read, not only stat.
    const range = { offset, length: Math.max(length, 1) }
    const chunk = await scope.fs.readByteRange(before.target, range, signal)
    if (chunk.length !== length) return changed()
    await write(chunk)
    offset += length
  } while (offset < before.size)
}

async function workspaceFile(
  scope: Scope,
  location: string,
  filename: string,
): Promise<ProvedMaterialFile | Refusal> {
  const before = await workspaceTarget(scope, location)
  if ('kind' in before) return before
  const sourceLocation = scope.fs.processPath(before.target)
  if (!isAbsolute(sourceLocation)) return denied()
  return {
    address: filename,
    sourceLocation,
    async copy(write) {
      const refusal = await copyWorkspace(scope, before, write)
      return refusal ?? (await recheckWorkspace(scope, location, before))
    },
    onCopyFailure: (error) => nativeFailure(error, true),
  }
}

async function captureScope(agent: Agent, signal: AbortSignal): Promise<Scope | undefined> {
  const { ctx, session } = agent
  const fs = ctx.get('fs') as Files | undefined
  const directory = ctx.get('workingDirectory') as Directory | undefined
  if (!fs || !directory || directory.host(session) !== undefined) return
  const cwd = await directory.ensure(agent, signal)
  // Cordis returns per-lookup proxies, not comparable service identity tokens.
  const current = () => {
    if (agent.session !== session || directory.host(session) !== undefined) return false
    return directory.get(session) === cwd
  }
  if (current()) return { fs, session, options: { cwd, signal }, current }
}

async function attachmentFile(
  scope: Scope,
  attachments: Attachments,
  location: string,
): Promise<ProvedMaterialFile | Refusal | undefined> {
  const ref = await findAttachment(scope, attachments, location)
  if (!ref) return
  if (!scope.current()) return denied()
  return {
    address: basename(ref.name),
    sourceLocation: location,
    async copy(write) {
      scope.options.signal.throwIfAborted()
      if (!scope.current()) return denied()
      if (mappedPath(scope.fs, attachments, ref) !== location) return changed()
      const refusal = await copyAttachment(scope, attachments, ref, write)
      if (!scope.current()) return denied()
      if (mappedPath(scope.fs, attachments, ref) !== location) return changed()
      return refusal
    },
    onCopyFailure: (error) => nativeFailure(error),
  }
}

function localFilename(location: string) {
  const filename = basename(location)
  if (!filename || filename.includes(':')) return
  const scheme = location.trimStart().replace(/[\t\r\n]/gu, '')
  if (!isAbsolute(location) && /^[a-z][a-z\d+.-]*:/iu.test(scheme)) return
  return filename
}

/**
 * Resolve optional native authority for this call only. Neither paths nor the existence of
 * the content-addressed store can grant attachment ownership by themselves.
 * @param location File path from the material request, including a DSH-projected attachment path.
 * @param caller Trusted dispatch context, never part of the tool request body.
 * @param caller.agent Native caller whose Session is the only source of attachment provenance.
 * @param caller.host Set by dispatch for nonlocal execution.
 * @param caller.signal Native cancellation for all source operations.
 * @param consume The private parser/stager, which must finish reading before it returns.
 * @returns The consumer's result or a sanitized acquisition/staging refusal.
 */
export async function acquireConversationFile<T>(
  location: string,
  { agent, host, signal }: { agent?: Agent | undefined; host?: unknown; signal: AbortSignal },
  consume: (
    result: { kind: 'acquired'; source: AuthorizedMaterialFile },
    learnerAttachment: boolean,
  ) => Promise<T>,
) {
  signal.throwIfAborted()
  const filename = localFilename(location)
  if (!agent || host !== undefined || !filename) return denied()
  let proved: ProvedMaterialFile | Refusal
  let learnerAttachment = false
  try {
    const scope = await captureScope(agent, signal).catch(() => undefined)
    signal.throwIfAborted()
    if (!scope) return denied()
    const attachments = agent.ctx.get('attachments') as Attachments | undefined
    const attachment =
      isAbsolute(location) && attachments
        ? await attachmentFile(scope, attachments, location)
        : undefined
    proved = attachment ?? (await workspaceFile(scope, location, filename))
    learnerAttachment = attachment !== undefined
  } catch (error) {
    signal.throwIfAborted()
    return nativeFailure(error)
  }
  if ('kind' in proved) return proved
  return withAcquiredMaterialFile(proved, signal, (result) => consume(result, learnerAttachment))
}

// Qdrant v1.21.0 service.max_request_size_mb is 32; its REST validator uses MiB.
// Reuse that transport ceiling for the one complete upsert, not as a second product limit.
const QDRANT_REST_REQUEST_BYTES = 32 * 1024 * 1024

/**
 * Count the compact request a point at a time, before allocating or retaining the whole body.
 * @param used Bytes of the request envelope and previously accepted points.
 * @param point The next complete JSON point.
 * @param first Whether this is the first point in its array.
 * @returns The exact compact size including separators, or undefined above the pinned REST ceiling.
 */
export function extendLocalSearchBody(used: number, point: object, first: boolean) {
  const comma = first ? 0 : 1
  const next = used + comma + Buffer.byteLength(JSON.stringify(point))
  if (fitsLocalSearchBody(next)) return next
}

/**
 * @param bytes Compact size of the complete request envelope before accepting vectors.
 * @returns Whether the body fits the pinned Qdrant REST ceiling.
 */
export const fitsLocalSearchBody = (bytes: number) => bytes <= QDRANT_REST_REQUEST_BYTES

/**
 * Read the exact, bounded upsert body of an ordinary native command. The caller has already
 * matched the filename to the admitted operation. Do not follow aliases or read header files.
 * @param location The exact operation's relative JSON-body file.
 * @param agent The live caller in the local working directory.
 * @param options The captured workspace and current native command lifetime.
 * @param options.cwd The original authorized workspace; do not resolve a new working directory.
 * @param options.signal The current native command lifetime.
 * @param authorized Check the exact native build before each filesystem operation.
 * @returns Stable bytes and native file identity for the before/after command comparison.
 */
export async function readLocalSearchBody(
  location: string,
  agent: Agent,
  options: Scope['options'],
  authorized: () => boolean,
) {
  const { ctx, session } = agent
  const current = () => !options.signal.aborted && authorized()
  if (!current()) return
  const fs = ctx.get('fs') as Files | undefined
  if (!fs) return
  const scope = { fs, session, options, current }
  const before = await workspaceTarget(scope, location)
  if ('kind' in before || before.size > QDRANT_REST_REQUEST_BYTES) return
  if (scope.fs.processPath(before.target) !== resolve(scope.options.cwd, location)) return
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let text = ''
  const failed = await copyWorkspace(scope, before, (chunk) => {
    text += decoder.decode(chunk, { stream: true })
    return Promise.resolve()
  })
  if (failed || (await recheckWorkspace(scope, location, before))) return
  text += decoder.decode()
  return { text, target: before.target.targetKey, version: before.version }
}
