import { cpSync, mkdirSync, symlinkSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

/**
 * Prepare the disposable workspace for Typert, declaration emit and the Web bundle.
 * @param root - Fresh temporary workspace directory.
 * @returns Path to the fixture package in the prepared workspace.
 */
export function prepareRpcWorkspace(root: string): string {
  const pkg = join(root, 'packages', 'rpc-fixture')
  cpSync(new URL('./packages/rpc-fixture/', import.meta.url), pkg, { recursive: true })
  cpSync(new URL('./tsconfig.host.json', import.meta.url), join(root, 'tsconfig.host.json'))
  cpSync(
    new URL('../../../packages/protocol-build-only/', import.meta.url),
    join(root, 'packages', 'protocol-build-only'),
    { recursive: true },
  )

  const protocol = import.meta.resolve('@deepseek-ai/dsh-typert-protocol/package.json')
  const resolveProtocolDependency = createRequire(protocol).resolve
  const resolveWorkspaceDependency = createRequire(import.meta.url).resolve
  // Resolve package directories first; don't junction through pnpm's node_modules or scope.
  const packages = [
    ['@deepseek-ai/cordis', resolveProtocolDependency],
    ['@deepseek-ai/dsh-brand', resolveProtocolDependency],
    ['@deepseek-ai/dsh-error', resolveProtocolDependency],
    ['zod', resolveProtocolDependency],
    ['@deepseek-ai/dsh-typert-protocol', resolveWorkspaceDependency],
    ['@deepseek-ai/dsh-api-gateway', resolveWorkspaceDependency],
  ] as const
  for (const [name, resolve] of packages) {
    const target = join(root, 'node_modules', name)
    mkdirSync(dirname(target), { recursive: true })
    symlinkSync(dirname(resolve(`${name}/package.json`)), target, 'junction')
  }
  return pkg
}
