import { isBuiltin } from 'node:module'
import { dirname, relative, resolve, sep } from 'node:path'

import learnPackage from './packages/learn/package.json' with { type: 'json' }

const sourceRoot = resolve(import.meta.dirname, 'packages/learn/src')
const transportOwners = ['tools', 'http', 'events']
const hostLayerRestrictions = new Map([
  ['model.ts', ['index.ts', 'service.ts', 'storage', ...transportOwners]],
  ['service.ts', ['index.ts', 'storage', ...transportOwners]],
  ['storage', ['index.ts', ...transportOwners]],
  ...transportOwners.map((owner) => [owner, ['storage']]),
])

function sourceParts(file) {
  return relative(sourceRoot, file).split(sep)
}

function isPublicIndex(parts) {
  return parts.length === 3 && parts[2] === 'index.ts'
}

function crossFeatureImport(from, to) {
  const [fromHalf, fromFeature, fromFile] = from
  const [toHalf, toFeature, toFile] = to
  return (
    fromHalf === toHalf &&
    fromFile !== undefined &&
    toFile !== undefined &&
    fromFeature !== toFeature &&
    !isPublicIndex(to)
  )
}

function halfViolation(from, to) {
  if (from === to) return undefined
  if (to === 'host') return 'Browser-safe code must not import Host source.'
  if (to === 'client') return 'Only client code may import client source.'
  return undefined
}

function browserViolation(half, specifier) {
  if (half === 'host') return undefined
  if (specifier.startsWith('node:') || isBuiltin(specifier)) {
    return 'Browser-safe code must not import Node APIs.'
  }
  if (specifier === learnPackage.name) {
    return 'Browser-safe code must not import the package Host entry.'
  }
  return undefined
}

function hostLayerViolation(from, to, typeOnly) {
  const [, fromFeature, fromOwner] = from
  const [, toFeature, toOwner] = to

  if (fromFeature === 'rpc.ts' && toOwner && !isPublicIndex(to)) {
    return 'RPC must use the feature public index.ts.'
  }
  if (fromFeature !== toFeature) return undefined

  if (fromOwner === 'storage' && toOwner === 'service.ts' && !typeOnly) {
    return 'Storage may use the workflow interface, but must not call the workflow.'
  }
  if (hostLayerRestrictions.get(fromOwner)?.includes(toOwner)) {
    return `The ${fromOwner} layer must not import ${toOwner}.`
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
        browserViolation(from[0], specifier) ??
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
