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
}>
export type InventoryObject = ObjectRef &
  Readonly<{
    installationId?: string | undefined
    // Effective observations for this exact object only, never requested settings.
    dockerExposure?: DockerExposure
  }>

export type ObjectInventory = Readonly<{
  inspect(target: ObjectRef): Promise<InventoryObject | undefined>
  // Mutations must check the same exact identity and marks at action time. No aliases,
  // name reuse, force or cascades. Missing objects and already stopped checks are no-ops.
  stop(expected: OwnedObject): Promise<void>
  remove(expected: OwnedObject): Promise<void>
}>
