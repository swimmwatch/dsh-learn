import type { DockerExposure } from './owned-objects.ts'

const mode = (field: string, expected: string) =>
  `{{$mode := index .HostConfig "${field}"}}{{if eq $mode nil}}null{{else}}{{eq $mode "${expected}"}}{{end}}`
const namespaceModes = [
  mode('NetworkMode', 'none'),
  mode('PidMode', ''),
  mode('UTSMode', ''),
  mode('CgroupnsMode', 'private'),
  mode('UsernsMode', ''),
]
const deviceFields = ['Devices', 'DeviceRequests', 'DeviceCgroupRules'] as const
const deviceKey = deviceFields.map((field) => `(eq $key "${field}")`).join(' ')

// Engine v29.1.3: inspect returns registered mount points and accepted HostConfig.
// OCI setup consumes these modes and device controls; none creates fresh IPC.
// This narrows Engine-managed exposure only; the proof still needs local corroboration.
export const inspectExposureFormat =
  `,"privateIpc":${mode('IpcMode', 'none')}` +
  ',"foreignMount":{{$mounts := index . "Mounts"}}{{if eq $mounts nil}}null{{else}}' +
  '{{$foreign := false}}{{range $mounts}}{{if ne (index . "Type") "tmpfs"}}' +
  '{{$foreign = true}}{{end}}{{end}}{{$foreign}}{{end}}' +
  ',"deviceControls":{"Privileged":{{json (index .HostConfig "Privileged")}}' +
  `{{range $key, $value := .HostConfig}}{{if or ${deviceKey}}},{{json $key}}:` +
  '{{if $value}}{{len $value}}{{else}}0{{end}}{{end}}{{end}}}' +
  `,"namespaceModes":[${namespaceModes.join(',')}]`

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const boolean = (value: unknown) => (typeof value === 'boolean' ? value : undefined)
const isCount = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const devicesIsolated = (controls: unknown) => {
  if (!isRecord(controls) || typeof controls.Privileged !== 'boolean') return
  const counts = deviceFields.map((field) => controls[field])
  if (counts.every(isCount)) return !controls.Privileged && counts.every((count) => count === 0)
}
const namespacesIsolated = (value: unknown, ipc: boolean | undefined) => {
  if (!Array.isArray(value) || value.length !== namespaceModes.length || ipc === undefined) return
  const modes: readonly unknown[] = value
  if (modes.every((entry) => typeof entry === 'boolean')) return ipc && modes.every(Boolean)
}

export const inspectExposure = (
  requested: boolean,
  state: { status: string; exitCode: number; oomKilled: boolean },
  { privateIpc, foreignMount, deviceControls, namespaceModes }: Record<string, unknown>,
) => {
  if (!requested || state.status !== 'exited' || state.exitCode !== 0 || state.oomKilled) return {}
  const ipc = boolean(privateIpc)
  const mount = boolean(foreignMount)
  const devices = devicesIsolated(deviceControls)
  const namespaces = namespacesIsolated(namespaceModes, ipc)
  const dockerExposure: DockerExposure = {
    ...(ipc !== undefined && { ipcNamespaceIsolated: ipc }),
    ...(mount !== undefined && { mountsIsolated: !mount }),
    ...(devices !== undefined && { devicesIsolated: devices }),
    ...(namespaces !== undefined && { namespacesIsolated: namespaces }),
  }
  return Object.keys(dockerExposure).length ? { dockerExposure } : {}
}
