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

function expressionPrefixHasWork(node, visitorKeys) {
  if (!node) return false
  if (!containsAwait(node, visitorKeys)) return hasComplexWork(node, visitorKeys, true)

  const expression = unwrapTransparent(node)
  return (
    (expression.type === 'AwaitExpression' || expression.type === 'UnaryExpression') &&
    expressionPrefixHasWork(expression.argument, visitorKeys)
  )
}

function declarationPrefixHasWork(statement, visitorKeys) {
  if (statement.kind === 'await using') return false
  for (const { id, init } of statement.declarations) {
    if (expressionPrefixHasWork(init, visitorKeys)) return true
    if (containsAwait(init, visitorKeys) || containsAwait(id, visitorKeys)) return false
    if (hasComplexWork(id, visitorKeys, true)) return true
  }
  return false
}

function asyncBlockPrefixHasWork(block, visitorKeys) {
  // Stop where identifying the remaining immediate work would require following control flow.
  for (const statement of block.body) {
    switch (statement.type) {
      case 'ReturnStatement':
      case 'ThrowStatement':
        return expressionPrefixHasWork(statement.argument, visitorKeys)
      case 'ExpressionStatement':
        if (expressionPrefixHasWork(statement.expression, visitorKeys)) return true
        break
      case 'VariableDeclaration':
        if (declarationPrefixHasWork(statement, visitorKeys)) return true
        break
      default:
        return false
    }
    if (containsAwait(statement, visitorKeys)) return false
  }
  return false
}

function asyncBodyHasWork(body, visitorKeys) {
  if (!containsAwait(body, visitorKeys)) return hasComplexWork(body, visitorKeys, true)
  if (body.type === 'BlockStatement') return asyncBlockPrefixHasWork(body, visitorKeys)
  return expressionPrefixHasWork(body, visitorKeys)
}

function isConstructibleLiteral(literal) {
  return literal.type === 'FunctionExpression' && !literal.async && !literal.generator
}

function classElementSetupHasWork(element, visit) {
  if (element.static || element.type === 'StaticBlock') return visit(element)
  return element.decorators?.some(visit) || (element.computed && visit(element.key))
}

function instanceElementHasWork(element, visit) {
  if (element.static) return false
  if (element.type === 'MethodDefinition' && element.kind === 'constructor') {
    const constructor = element.value
    return constructor.params.some(visit) || visit(constructor.body)
  }
  const field = element.type === 'PropertyDefinition' || element.type === 'AccessorProperty'
  return field && visit(element.value)
}

function invokedLiteralHasWork(invocation, visitorKeys) {
  const literal = unwrapTransparent(invocation.callee)
  const constructing = invocation.type === 'NewExpression'
  const visit = (node) => hasComplexWork(node, visitorKeys, true)
  if (constructing && literal.type === 'ClassExpression') {
    return literal.body.body.some((element) => instanceElementHasWork(element, visit))
  }
  if (!functionTypes.has(literal.type)) return false
  if (constructing && !isConstructibleLiteral(literal)) return false

  // Parameters are evaluated at invocation, even when the generator body hasn't started.
  if (literal.params.some(visit)) return true
  if (literal.generator) return false
  if (literal.async) return asyncBodyHasWork(literal.body, visitorKeys)
  return visit(literal.body)
}

function hasComplexWork(node, visitorKeys, insideCall) {
  if (!node || functionTypes.has(node.type)) return false

  // A nested logical expression owns its own operands, unless visiting it as part of a call.
  if (!insideCall && isCompoundLogical(node)) return false

  if (isLookupOnCallOrComputedAccess(node)) return true
  if (isCall(node)) {
    if (insideCall || invokedLiteralHasWork(node, visitorKeys)) return true
    return someChild(node, visitorKeys, (child) => hasComplexWork(child, visitorKeys, true))
  }

  const visit = (child) => hasComplexWork(child, visitorKeys, insideCall)
  if (node.type === 'ClassBody') {
    return node.body.some((element) => classElementSetupHasWork(element, visit))
  }
  return someChild(node, visitorKeys, visit)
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
