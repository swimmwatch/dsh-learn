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

function lookupReceivesWork(node) {
  if (node.type !== 'MemberExpression') return false

  let base = node.object
  while (transparentTypes.has(base.type)) base = base.expression
  return isCall(base) || (base.type === 'MemberExpression' && base.computed)
}

function hasComplexWork(node, visitorKeys, insideCall) {
  if (!node || functionTypes.has(node.type)) return false

  // A nested logical expression owns its own operands, unless visiting it as part of a call.
  if (!insideCall && isCompoundLogical(node)) return false

  const call = isCall(node)
  if (lookupReceivesWork(node) || (insideCall && call)) return true

  const nestedInCall = insideCall || call
  return (visitorKeys[node.type] ?? []).some((key) => {
    const children = node[key]
    return Array.isArray(children)
      ? children.some((child) => hasComplexWork(child, visitorKeys, nestedInCall))
      : hasComplexWork(children, visitorKeys, nestedInCall)
  })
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
