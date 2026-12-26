export const OWNERSHIP_LABELS = {
  installation: 'dsh-learn.installation',
  run: 'dsh-learn.run',
} as const

export type ObjectRef = Readonly<{
  kind: 'container' | 'image' | 'volume' | 'directory'
  id: string
  runId?: string
}>
export type OwnedObject = ObjectRef & Readonly<{ installationId: string }>
export type DockerExposure = Readonly<{
  mountsIsolated?: boolean
  devicesIsolated?: boolean
  namespacesIsolated?: boolean
  // Verified effective private IPC, not merely a requested mode or a local mount.
  ipcNamespaceIsolated?: boolean
}>
export type InventoryObject = ObjectRef &
  Readonly<{
    installationId?: string | undefined
    // Effective observations for this exact object only, never requested settings.
    dockerExposure?: DockerExposure
  }>

export const matchesOwnership = (
  expected: OwnedObject,
  observed: InventoryObject | undefined,
): observed is InventoryObject =>
  !!observed &&
  expected.installationId.length > 0 &&
  expected.id.length > 0 &&
  (expected.kind !== 'container' || Boolean(expected.runId)) &&
  observed.kind === expected.kind &&
  observed.id === expected.id &&
  observed.installationId === expected.installationId &&
  observed.runId === expected.runId

export type StopReceipt = Readonly<{
  container: OwnedObject
  termination: 'signal' | 'normal' | 'unknown'
  oomKilled?: boolean
}>
type StopEvidence = StopReceipt | Readonly<{ ordinaryStop: OwnedObject }>
export const confirmsSignalStop = (expected: OwnedObject, receipt?: StopReceipt) =>
  receipt?.termination === 'signal' &&
  receipt.oomKilled === false &&
  matchesOwnership(expected, receipt.container)

export const deadlineEvidence = (owner: OwnedObject, evidence: StopEvidence) => {
  if ('ordinaryStop' in evidence)
    return matchesOwnership(owner, evidence.ordinaryStop) ? { ordinaryDeadline: true as const } : {}
  return confirmsSignalStop(owner, evidence) ? { deadlineStop: evidence } : {}
}

type BeforeStop = (running: boolean) => Promise<undefined> | undefined
export const stopDrain = (before: { state: { running: boolean } } | undefined, hook?: BeforeStop) =>
  before && hook?.(before.state.running)
export const ordinaryStop = (owner: OwnedObject, hook?: BeforeStop) =>
  hook && { ordinaryStop: owner }
export type ObjectInventory = Readonly<{
  inspect(target: ObjectRef): Promise<InventoryObject | undefined>
  // Mutations must check the same exact identity and marks at action time. No aliases,
  // name reuse, force or cascades. Missing objects and already stopped checks are no-ops.
  // Ordinary stop evidence requires a running exact check, successful stop and terminal state.
  // A fixed signal receipt additionally attributes termination to that stop.
  stop(expected: OwnedObject, hook?: BeforeStop): Promise<void> | Promise<StopEvidence | undefined>
  remove(expected: OwnedObject): Promise<void>
}>
