import { isAbsolute, join } from 'node:path'

export const VECTOR_STORE_LOOPBACK = '127.0.0.1'
const MAX_TCP_PORT = 65535
// Leave space for the host and other profiles. This is a volume usage threshold, not a byte quota.
const MAX_DISK_USAGE_PERCENT = 90

export type VectorStoreLaunch = {
  port: number
  runtimeDirectory: string
  dataDirectory: string
}

/**
 * Selects an explicit non-default listener port for both native launch and HTTP calls.
 * @param port Port assigned by the owned process lifecycle.
 * @returns Whether the port is suitable for the already-selected listener.
 */
export function validVectorStorePort(port: number) {
  return Number.isInteger(port) && port > 0 && port <= MAX_TCP_PORT
}

/**
 * Refuses relative paths so a vendor launch never depends on ambient working directories.
 * @param launch The runtime's selected port and owned directories.
 * @returns Whether the native launch facts have a usable shape.
 */
export function validVectorStoreLaunch(launch: VectorStoreLaunch) {
  return (
    validVectorStorePort(launch.port) &&
    isAbsolute(launch.runtimeDirectory) &&
    isAbsolute(launch.dataDirectory)
  )
}

/**
 * Keeps Qdrant's overlay paths in the owned runtime and data directories supplied by the caller.
 * @param launch Owned paths and the port supplied by the runtime. CWD must be the private runtime directory.
 * @param key Already validated key from Learn's native credential record.
 * @returns An overlay for the owner-only file.
 */
export function describeVectorStoreConfig(launch: VectorStoreLaunch, key: string) {
  const { port, runtimeDirectory, dataDirectory } = launch
  return {
    path: join(runtimeDirectory, 'qdrant-settings.json'),
    contents: JSON.stringify({
      service: {
        host: VECTOR_STORE_LOOPBACK,
        http_port: port,
        grpc_port: null,
        enable_cors: false,
        enable_snapshot_url_recovery: false,
        api_key: key,
      },
      storage: {
        storage_path: dataDirectory,
        snapshots_path: join(dataDirectory, 'snapshots'),
        snapshots_config: { snapshots_storage: 'local' },
        quotas: { enabled: true, max_disk_usage_percent: MAX_DISK_USAGE_PERCENT },
      },
      cluster: { enabled: false },
      telemetry_disabled: true,
    }),
  }
}
