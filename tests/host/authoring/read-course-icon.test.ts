import { expect, test, vi } from 'vitest'

import { readCourseIcon } from '../../../packages/learn/src/host/authoring/tools/read-course-icon.ts'

const address = 'icon.png'
const cwd = '/fixture'
const agent = { session: 'own-conversation' }
const signal = new AbortController().signal
const jpeg = Uint8Array.of(255, 216, 255, 224, 0, 0, 255, 217)
const webp = new TextEncoder().encode('RIFF0000WEBP')
const file = { type: 'file', version: 'v1', size: jpeg.byteLength } as const
const nativeRead = readCourseIcon<typeof agent, { targetKey: string }>
type Services = Parameters<typeof nativeRead>[0]

function fixture() {
  const fs = {
    resolve: vi.fn<NonNullable<Services['fs']>['resolve']>((path) =>
      Promise.resolve({ targetKey: path }),
    ),
    contains: vi.fn(() => true),
    stat: vi.fn<NonNullable<Services['fs']>['stat']>(() => Promise.resolve(file)),
    readBytes: vi.fn<NonNullable<Services['fs']>['readBytes']>(() => Promise.resolve(jpeg)),
  }
  const workingDirectory = {
    ensure: vi.fn(() => Promise.resolve(cwd)),
    get: vi.fn(() => cwd),
    host: vi.fn<NonNullable<Services['workingDirectory']>['host']>(() => undefined),
  }
  const services = { workingDirectory, fs }
  return {
    services,
    fs,
    workingDirectory,
    read: () => nativeRead(services, agent, address, signal),
  }
}

const unavailable = (reason: string) => ({ kind: 'material-unavailable', address, reason })
const invalid = (reason: string, limit: number | null) => ({
  kind: 'invalid-input',
  issues: [{ path: 'request.iconPath', reason, limit }],
})

test('requires a calling agent and both native services', async () => {
  const { services, fs, workingDirectory } = fixture()
  await expect(nativeRead(services, undefined, address, signal)).resolves.toEqual(
    unavailable('access-denied'),
  )
  await expect(
    nativeRead({ fs: undefined, workingDirectory }, agent, address, signal),
  ).resolves.toEqual(unavailable('access-denied'))
  await expect(
    nativeRead({ fs, workingDirectory: undefined }, agent, address, signal),
  ).resolves.toEqual(unavailable('access-denied'))
  expect(fs.resolve).not.toHaveBeenCalled()
})

test('denies a remote selection and an out-of-scope canonical target before reading', async () => {
  const { workingDirectory, fs, read } = fixture()
  workingDirectory.host.mockReturnValueOnce({ id: 'remote-fixture' })
  await expect(read()).resolves.toEqual(unavailable('access-denied'))
  expect(workingDirectory.ensure).not.toHaveBeenCalled()
  fs.contains.mockReturnValueOnce(false)
  await expect(read()).resolves.toEqual(unavailable('access-denied'))
  expect(workingDirectory.ensure).toHaveBeenCalledExactlyOnceWith(agent, signal)
  expect(fs.resolve).toHaveBeenCalledWith(address, { cwd, signal })
  expect(fs.stat).not.toHaveBeenCalled()
  expect(fs.readBytes).not.toHaveBeenCalled()
})

test.each([
  [undefined, unavailable('not-found')],
  [{ ...file, type: 'directory' }, unavailable('not-a-file')],
  [{ ...file, version: '' }, unavailable('changed-while-reading')],
  [{ ...file, size: 1_048_577 }, invalid('too-large', 1_048_576)],
] as const)('rejects unusable native metadata %j without reading', async (metadata, expected) => {
  const { fs, read } = fixture()
  fs.stat.mockResolvedValueOnce(metadata)
  await expect(read()).resolves.toEqual(expected)
  expect(fs.readBytes).not.toHaveBeenCalled()
})

test.each([
  ['FS_NOT_FOUND', unavailable('not-found')],
  ['FS_NOT_REGULAR_FILE', unavailable('not-a-file')],
  ['FS_PERMISSION_DENIED', unavailable('access-denied')],
  ['FS_SANDBOX_DENIED', unavailable('access-denied')],
  ['FS_STALE_VERSION', unavailable('changed-while-reading')],
  ['FS_TOO_LARGE', invalid('too-large', 1_048_576)],
  ['FS_IO_ERROR', unavailable('unreachable')],
  [undefined, unavailable('unreachable')],
] as const)(
  'classifies native read rejection %s without returning backend details',
  async (code, expected) => {
    const { fs, read } = fixture()
    fs.readBytes.mockRejectedValueOnce(
      Object.assign(new Error('private backend details'), { code }),
    )
    await expect(read()).resolves.toEqual(expected)
  },
)

test('checks target identity as well as native versions', async () => {
  const { fs, read } = fixture()
  fs.resolve
    .mockResolvedValueOnce({ targetKey: cwd })
    .mockResolvedValueOnce({ targetKey: address })
    .mockResolvedValueOnce({ targetKey: 'out-of-scope-alias' })
  await expect(read()).resolves.toEqual(unavailable('changed-while-reading'))
  expect(fs.stat).toHaveBeenCalledExactlyOnceWith({ targetKey: address }, signal)
})

test('does not expose an unclassified thrown value from a backend', async () => {
  const { fs, read } = fixture()
  fs.readBytes.mockRejectedValueOnce('foreign-backend diagnostic')
  await expect(read()).resolves.toEqual(unavailable('unreachable'))
})

test.each([undefined, { ...file, type: 'other' }, { ...file, version: 'v2' }] as const)(
  'discards bytes when the authorizing version is no longer available (%j)',
  async (metadata) => {
    const { fs, read } = fixture()
    fs.stat.mockResolvedValueOnce(file).mockResolvedValueOnce(metadata)
    await expect(read()).resolves.toEqual(unavailable('changed-while-reading'))
  },
)

test('refuses bytes if workspace scope changes before confirmation', async () => {
  const { fs, workingDirectory, read } = fixture()
  workingDirectory.host.mockReturnValueOnce(undefined).mockReturnValueOnce({ id: 'remote-fixture' })
  await expect(read()).resolves.toEqual(unavailable('access-denied'))
  expect(fs.readBytes).not.toHaveBeenCalled()
  workingDirectory.get.mockReturnValueOnce(cwd).mockReturnValueOnce('other-scope')
  await expect(read()).resolves.toEqual(unavailable('access-denied'))
  expect(fs.readBytes).toHaveBeenCalledTimes(1)
})

test('passes an inclusive native byte cap and detects the image from bytes, not its name', async () => {
  const { fs, read } = fixture()
  fs.stat.mockResolvedValueOnce({ type: 'file', version: 'v1' })
  await expect(read()).resolves.toEqual({ format: 'jpeg', bytes: jpeg })
  expect(fs.readBytes).toHaveBeenCalledExactlyOnceWith({ targetKey: address }, signal, 1_048_576)
  fs.readBytes.mockResolvedValueOnce(webp)
  await expect(read()).resolves.toEqual({ format: 'webp', bytes: webp })
  fs.readBytes.mockResolvedValueOnce(new TextEncoder().encode('RIFF0000TEXT'))
  await expect(read()).resolves.toEqual(invalid('format', null))
  fs.readBytes.mockResolvedValueOnce(new Uint8Array(1_048_577))
  await expect(read()).resolves.toEqual(invalid('too-large', 1_048_576))
})

test('propagates the caller’s abort rather than returning an access error', async () => {
  const { fs, services } = fixture()
  const controller = new AbortController()
  const cancellation = new Error('call cancelled')
  fs.readBytes.mockImplementationOnce(() => {
    controller.abort(cancellation)
    return Promise.reject(cancellation)
  })
  await expect(nativeRead(services, agent, address, controller.signal)).rejects.toBe(cancellation)
  await expect(nativeRead(services, agent, address, controller.signal)).rejects.toBe(cancellation)
  expect(fs.readBytes).toHaveBeenCalledTimes(1)
})
