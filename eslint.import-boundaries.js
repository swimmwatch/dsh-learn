import { isBuiltin } from 'node:module'
import { dirname, relative, resolve, sep } from 'node:path'

import learnPackage from './packages/learn/package.json' with { type: 'json' }
import { FEATURE_OWNERS } from './scripts/feature-owners.ts'

const sourceRoot = resolve(import.meta.dirname, 'packages/learn/src')
const transportOwners = ['tools', 'http', 'events']
const hostLayerRestrictions = new Map([
  ['model', ['index', 'service', 'storage', ...transportOwners]],
  ['service', ['index', 'storage', ...transportOwners]],
  ['storage', ['index', ...transportOwners]],
  ...transportOwners.map((owner) => [owner, ['storage']]),
])

function sourceParts(file) {
  return relative(sourceRoot, file).split(sep)
}

function isPublicIndex(parts) {
  return parts.length === 3 && parts[2] === 'index.ts'
}

function crossFeatureImport(from, to) {
  const [fromHalf, fromFeature] = from
  const [toHalf, toFeature] = to
  return (
    fromHalf === toHalf &&
    fromHalf !== 'shared' &&
    fromFeature !== toFeature &&
    FEATURE_OWNERS.includes(fromFeature) &&
    FEATURE_OWNERS.includes(toFeature) &&
    !isPublicIndex(to)
  )
}

function halfViolation(from, to) {
  if (from === to) return undefined
  if (to === 'host') return 'Browser-safe code must not import Host source.'
  if (to === 'client') return 'Only client code may import client source.'
  return undefined
}

function externalViolation(half, specifier) {
  if (specifier === learnPackage.name) {
    return half === 'host'
      ? 'Do not import the composition root through the package Host entry.'
      : 'Browser-safe code must not import the package Host entry.'
  }
  if (half === 'host') return undefined
  if (specifier.startsWith('node:') || isBuiltin(specifier)) {
    return 'Browser-safe code must not import Node APIs.'
  }
  return undefined
}

function hostEntryViolation(from, to) {
  if (to[1] === 'index.ts') return 'Do not import the Host composition root.'
  if (to[1] === 'rpc.ts' && from[1] !== 'index.ts') {
    return 'Only Host composition may import the root RPC adapter.'
  }
  if (from[1] === 'rpc.ts' && to[2] && !isPublicIndex(to)) {
    return 'RPC must use the feature public index.ts.'
  }
  return undefined
}

function hostStorageViolation(from, to) {
  if (from[1] === 'storage') {
    if (to[1] !== 'storage' && to[1] !== 'types.ts') {
      return 'Common storage must receive feature storage collaborators from Host composition.'
    }
    return undefined
  }
  if (to[1] === 'storage' && from[1] !== 'index.ts' && from[2] !== 'storage') {
    return 'Only Host composition and feature storage may use common storage.'
  }
  return undefined
}

function hostTypesViolation(from, to, typeOnly) {
  if (to[1] === 'types') {
    if (from[1] !== 'types' && from[1] !== 'types.ts') return 'Use the public Host types.ts module.'
    if (!typeOnly) return 'Use type-only imports and re-exports for split public declarations.'
  } else if (from[1] === 'types') {
    return 'Split public declarations must not import other Host source.'
  }
  return undefined
}

function hostFeatureLayerViolation(from, to, typeOnly) {
  const [, fromFeature, fromOwner] = from
  const [, toFeature, toOwner] = to
  if (fromFeature !== toFeature) return undefined

  const fromLayer = fromOwner?.replace(/\.ts$/u, '')
  const toLayer = toOwner?.replace(/\.ts$/u, '')
  if (fromLayer === 'storage' && toLayer === 'service' && !typeOnly) {
    return 'Storage may use the workflow interface, but must not call the workflow.'
  }
  if (hostLayerRestrictions.get(fromLayer)?.includes(toLayer)) {
    return `The ${fromLayer} layer must not import ${toLayer}.`
  }
  return undefined
}

function hostLayerViolation(from, to, typeOnly) {
  return (
    hostEntryViolation(from, to) ??
    hostTypesViolation(from, to, typeOnly) ??
    hostStorageViolation(from, to) ??
    hostFeatureLayerViolation(from, to, typeOnly)
  )
}

function clientLayerViolation(from, to) {
  const fromFile = from.at(-1)
  const toFile = to.at(-1)
  if (fromFile.endsWith('.tsx') && toFile === 'api.ts') {
    return 'Client components must use a hook instead of the feature API.'
  }
  if (fromFile.startsWith('use-') && fromFile.endsWith('.ts') && toFile.endsWith('.tsx')) {
    return 'Client hooks must not import presentation components.'
  }
  return undefined
}

function localViolation(file, from, specifier, typeOnly) {
  // Source imports use explicit relative paths; no project aliases need resolution here.
  if (!/^\.{1,2}\//.test(specifier)) return undefined

  const to = sourceParts(resolve(dirname(file), specifier))
  const message = halfViolation(from[0], to[0])
  if (message) return message
  if (crossFeatureImport(from, to)) return 'Import another feature through its public index.ts.'
  if (from[0] === 'host' && to[0] === 'host') return hostLayerViolation(from, to, typeOnly)
  if (from[0] === 'client' && to[0] === 'client') return clientLayerViolation(from, to)
  return undefined
}

function isTypeOnly(node) {
  return node.type === 'TSImportType' || node.importKind === 'type' || node.exportKind === 'type'
}

function staticSpecifier(node) {
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0].value.cooked
  }
  return node.value
}

const importBoundaries = {
  meta: { schema: [] },
  create(context) {
    const file = context.physicalFilename
    const from = sourceParts(file)

    function checkSpecifier(node) {
      const specifier = staticSpecifier(node)
      if (typeof specifier !== 'string') return

      const message =
        externalViolation(from[0], specifier) ??
        localViolation(file, from, specifier, isTypeOnly(node.parent))
      if (message) context.report({ node, message })
    }

    return {
      'ImportDeclaration > .source, ExportNamedDeclaration > .source, ExportAllDeclaration > .source':
        checkSpecifier,
      'ImportExpression > .source, TSImportType > .source, TSExternalModuleReference > .expression':
        checkSpecifier,
    }
  },
}

export default importBoundaries
