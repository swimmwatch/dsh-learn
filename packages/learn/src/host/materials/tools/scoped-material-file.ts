import { basename, isAbsolute } from 'node:path'

import type { ToolRunContext } from '@deepseek-ai/dsh-tools'

import { acquiredMaterialFile } from '../service/acquire-material-file.ts'
import type { MaterialAcquisition } from '../service/material-ports.ts'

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
  readBytes(target: Target, signal: AbortSignal, maxBytes: number): Promise<Uint8Array>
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
 * @returns The verified byte snapshot, or a refusal with no partial result.
 */
async function copyAttachment(scope: Scope, attachments: Attachments, ref: FileRef) {
  const { signal } = scope.options
  const chunks: Uint8Array[] = []
  let length = 0
  for await (const chunk of attachments.readFileStream(ref, signal)) {
    signal.throwIfAborted()
    length += chunk.byteLength
    if (length > ref.bytes) return changed()
    chunks.push(Uint8Array.from(chunk))
  }
  signal.throwIfAborted()
  if (length !== ref.bytes) return changed()
  return { chunks }
}

/**
 * Authorize using native canonical containment, not path spelling or OS read success.
 * @param scope Captured workspace and execution filesystem.
 * @param location Local file location in the execution world.
 * @returns Metadata sufficient to bind and size the one native read, or a refusal.
 */
async function workspaceTarget(scope: Scope, location: string) {
  const { fs, options } = scope
  const { cwd, signal } = options
  const root = await fs.resolve(cwd, options)
  const target = await fs.resolve(location, options)
  if (!fs.contains(root, target) || !scope.current()) return denied()
  const before = await fs.stat(target, signal)
  if (!before) return unavailable('not-found')
  if (before.type !== 'file') return unavailable('not-a-file')
  const { version, size } = before
  if (!version || size === undefined || !Number.isSafeInteger(size) || size < 0) return denied()
  if (!scope.current()) return denied()
  return { target, root, size, version }
}

/**
 * Check the same scope and version before handing off staged content. The native read has
 * no atomic version guard; the two observations detect changes that remain observable.
 * @param scope Captured workspace and execution filesystem.
 * @param location Address to resolve again after the copy.
 * @param before Confirmed target and version.
 * @param bytes Staged bytes, not yet visible to the downstream reader.
 * @returns A refusal if the snapshot's evidence no longer agrees.
 */
async function recheckWorkspace(
  scope: Scope,
  location: string,
  before: StableFile,
  bytes: Uint8Array,
) {
  const { fs, options } = scope
  const { cwd, signal } = options
  if (!scope.current()) return denied()
  const root = await fs.resolve(cwd, options)
  if (root.targetKey !== before.root.targetKey) return denied()
  const target = await fs.resolve(location, options)
  if (target.targetKey !== before.target.targetKey) return changed()
  const after = await fs.stat(target, signal)
  signal.throwIfAborted()
  if (!scope.current()) return denied()
  if (after?.type !== 'file' || after.version !== before.version) return changed()
  if (after.size !== before.size || bytes.byteLength !== before.size) return changed()
}

async function workspaceFile(scope: Scope, location: string, filename: string) {
  const { signal } = scope.options
  const before = await workspaceTarget(scope, location)
  if ('kind' in before) return before
  signal.throwIfAborted()
  try {
    const bytes = await scope.fs.readBytes(before.target, signal, before.size)
    const refusal = await recheckWorkspace(scope, location, before, bytes)
    if (refusal) return refusal
    return acquiredMaterialFile(filename, [Uint8Array.from(bytes)])
  } catch (error) {
    signal.throwIfAborted()
    return nativeFailure(error, true)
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

async function attachmentFile(scope: Scope, attachments: Attachments, location: string) {
  const ref = await findAttachment(scope, attachments, location)
  if (!ref) return
  if (!scope.current()) return denied()
  scope.options.signal.throwIfAborted()
  const copied = await copyAttachment(scope, attachments, ref)
  if (!scope.current()) return denied()
  if (mappedPath(scope.fs, attachments, ref) !== location) return changed()
  if ('kind' in copied) return copied
  return acquiredMaterialFile(basename(ref.name), copied.chunks)
}

function localFilename(location: string) {
  const filename = basename(location)
  if (!filename || filename.includes(':')) return
  if (!isAbsolute(location) && /^[a-z][\w+.-]*:/i.test(location)) return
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
 * @returns Authorized staged bytes or a classified refusal, without exposing native paths.
 */
export async function acquireConversationFile(
  location: string,
  { agent, host, signal }: { agent?: Agent | undefined; host?: unknown; signal: AbortSignal },
): Promise<MaterialAcquisition> {
  signal.throwIfAborted()
  const filename = localFilename(location)
  if (!agent || host !== undefined || !filename) return denied()
  try {
    const scope = await captureScope(agent, signal).catch(() => undefined)
    signal.throwIfAborted()
    if (!scope) return denied()
    const attachments = agent.ctx.get('attachments') as Attachments | undefined
    if (isAbsolute(location) && attachments) {
      const result = await attachmentFile(scope, attachments, location)
      if (result) return result
    }
    return await workspaceFile(scope, location, filename)
  } catch (error) {
    signal.throwIfAborted()
    return nativeFailure(error)
  }
}
