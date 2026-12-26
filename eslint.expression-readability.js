const functionTypes = new Set([
  'ArrowFunctionExpression',
  'FunctionExpression',
  'FunctionDeclaration',
])
const transparentTypes = new Set([
  'ChainExpression',
  'TSAsExpression',
  'TSInstantiationExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion',
])

function isCompoundLogical(node) {
  return node.type === 'LogicalExpression' && (node.operator === '&&' || node.operator === '||')
}

function isCall(node) {
  return node.type === 'CallExpression' || node.type === 'NewExpression'
}

function unwrapTransparent(node) {
  while (transparentTypes.has(node.type)) node = node.expression
  return node
}

function isLookupOnCallOrComputedAccess(node) {
  if (node.type !== 'MemberExpression') return false

  const base = unwrapTransparent(node.object)
  return isCall(base) || (base.type === 'MemberExpression' && base.computed)
}

function someChild(node, visitorKeys, check) {
  return (visitorKeys[node.type] ?? []).some((key) => {
    const child = node[key]
    return Array.isArray(child) ? child.some(check) : check(child)
  })
}

function containsAwait(node, visitorKeys) {
  if (!node || functionTypes.has(node.type)) return false
  if (node.type === 'AwaitExpression') return true
  if (node.type === 'ForOfStatement' && node.await) return true
  if (node.type === 'VariableDeclaration' && node.kind === 'await using') return true
  return someChild(node, visitorKeys, (child) => containsAwait(child, visitorKeys))
}

function isConstructibleLiteral(literal) {
  return literal.type === 'FunctionExpression' && !literal.async && !literal.generator
}

function invokedLiteralHasWork(invocation, visitorKeys) {
  const literal = unwrapTransparent(invocation.callee)
  if (!functionTypes.has(literal.type)) return false
  if (invocation.type === 'NewExpression' && !isConstructibleLiteral(literal)) return false

  // Parameters are evaluated at invocation, even when the generator body hasn't started.
  if (literal.params.some((param) => hasComplexWork(param, visitorKeys, true))) return true
  if (literal.generator) return false
  // Do not infer which work runs before or after a possible suspension.
  if (literal.async && containsAwait(literal.body, visitorKeys)) return false
  return hasComplexWork(literal.body, visitorKeys, true)
}

function hasComplexWork(node, visitorKeys, insideCall) {
  if (!node || functionTypes.has(node.type)) return false

  // A nested logical expression owns its own operands, unless visiting it as part of a call.
  if (!insideCall && isCompoundLogical(node)) return false

  if (isLookupOnCallOrComputedAccess(node)) return true
  const call = isCall(node)
  if (call && (insideCall || invokedLiteralHasWork(node, visitorKeys))) return true

  const nestedInCall = insideCall || call
  return someChild(node, visitorKeys, (child) => hasComplexWork(child, visitorKeys, nestedInCall))
}

export default {
  meta: {
    schema: [],
    messages: {
      nameOperand:
        'Name the complex logical operand or its intermediate result without moving guarded work.',
    },
  },
  create(context) {
    const { visitorKeys } = context.sourceCode

    return {
      LogicalExpression(node) {
        if (!isCompoundLogical(node)) return

        for (const operand of [node.left, node.right]) {
          if (hasComplexWork(operand, visitorKeys, false)) {
            context.report({ node: operand, messageId: 'nameOperand' })
          }
        }
      },
    }
  },
}
