import { globSync, readFileSync } from 'node:fs'
import { dirname, extname, join, relative, sep } from 'node:path'

import ts from 'typescript'

const scriptExtensions = new Set(['ts', 'tsx', 'js', 'jsx', 'mts', 'cts', 'mjs', 'cjs'])
const js = `{${[...scriptExtensions].join(',')}}`
const code = `{${[...scriptExtensions, 'py', 'go', 'sql', 'html', 'css', 'sh'].join(',')}}`
const patterns = {
  product: [`packages/learn/src/**/*.${code}`, 'packages/learn/generated-remote.d.ts'],
  tooling: [`scripts/**/*.${code}`, `*.${js}`, '.scratch/dsh-learn/review-dispatch.cjs'],
  archive: [
    '.scratch/dsh-learn-roadmap-03/evidence.mjs',
    `.scratch/exercise-mvp/src/**/*.${code}`,
    `.scratch/experiments/{checks,mineru,rpc,storage,vectors}/*.${code}`,
    `.scratch/experiments/rpc/packages/learn/{src,scripts}/**/*.${code}`,
    '.scratch/experiments/exercism/*.py',
    '.scratch/experiments/exercism/*/*/probe.{go,py,sql,ts}',
    '.scratch/experiments/mineru/Dockerfile',
  ],
  tests: [
    `tests/**/*.${code}`,
    `.scratch/exercise-mvp/tests/**/*.${code}`,
    '.scratch/dsh-learn/review-dispatch.test.cjs',
  ],
}
const scope =
  'First-party code: product, tooling, archive (authored probes/prototype), tests (including code fixtures). JS/TS syntax and static relationships; also Python and Go declaration names and simple Python arity.'
const excluded = ['**/{node_modules,lib,dist,coverage}/**']

function portable(path: string) {
  return path.split(sep).join('/')
}

function readFiles(root: string) {
  return Object.entries(patterns).flatMap(([role, globs]) => {
    const entries = globSync(globs, { cwd: root, withFileTypes: true, exclude: excluded })
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const absolute = join(entry.parentPath, entry.name)
        const text = readFileSync(absolute, 'utf8')
        const lines =
          text.split(/\r\n|\n|\r/u).length - Number(text === '' || /[\r\n]$/u.test(text))
        return {
          role,
          absolute: portable(absolute),
          path: portable(relative(root, absolute)),
          extension: extname(entry.name).slice(1),
          text,
          lines,
        }
      })
  })
}

function addMember<Key, Value>(groups: Map<Key, Set<Value>>, key: Key, value: Value) {
  const members = groups.get(key) ?? new Set<Value>()
  members.add(value)
  groups.set(key, members)
}

/**
 * Resolve only within measured files so installed packages and generated artifacts cannot
 * change the source report through ambient declarations or resolution.
 * @param files - Exact measured texts keyed by absolute path.
 * @returns A syntax program restricted to that measured source set.
 */
function syntaxProgram(files: ReadonlyMap<string, string>) {
  const options: ts.CompilerOptions = {
    allowJs: true,
    module: ts.ModuleKind.Preserve,
    moduleDetection: ts.ModuleDetectionKind.Force,
    jsx: ts.JsxEmit.Preserve,
    noLib: true,
    types: [],
  }
  const host = ts.createCompilerHost(options, true)
  const directories = new Set<string>()
  for (const file of files.keys()) {
    let directory = dirname(file)
    while (!directories.has(directory)) {
      directories.add(directory)
      const parent = dirname(directory)
      if (parent === directory) break
      directory = parent
    }
  }
  host.directoryExists = (name) => directories.has(name)
  host.fileExists = (name) => files.has(name)
  host.readFile = (name) => files.get(name)
  host.realpath = (name) => name
  host.getSourceFile = (name, version) => {
    const text = files.get(name)
    if (text !== undefined) return ts.createSourceFile(name, text, version, true)
  }
  return ts.createProgram([...files.keys()], options, host)
}

function canonical(checker: ts.TypeChecker, symbol: ts.Symbol | undefined) {
  if (!symbol) return undefined
  return symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
}

function indexExports(program: ts.Program, checker: ts.TypeChecker) {
  const exports = new Map<ts.Symbol, Set<string>>()
  for (const source of program.getSourceFiles()) {
    const module = checker.getSymbolAtLocation(source)
    if (!module) continue
    for (const symbol of checker.getExportsOfModule(module)) {
      const target = canonical(checker, symbol)
      if (target?.declarations?.some((declaration) => declaration.getSourceFile() === source)) {
        exports.set(target, new Set<string>())
      }
    }
  }
  return exports
}

function helperName(node: ts.Node) {
  if (ts.isFunctionDeclaration(node)) return node.body ? node.name?.text : undefined
  if (!ts.isVariableDeclaration(node) || !ts.isIdentifier(node.name)) return undefined
  const value = node.initializer
  if (!value) return undefined
  if (ts.isArrowFunction(value) || ts.isFunctionExpression(value)) return node.name.text
}

function callSpecifier(checker: ts.TypeChecker, call: ts.CallExpression) {
  const callee = call.expression
  if (callee.kind === ts.SyntaxKind.ImportKeyword) return call.arguments[0]
  if (!ts.isIdentifier(callee) || callee.text !== 'require') return undefined
  // A local function or parameter called require is not a module edge.
  if (!checker.getSymbolAtLocation(callee)?.declarations) return call.arguments[0]
}

function moduleSpecifier(checker: ts.TypeChecker, node: ts.Node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier
  if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference))
    return node.moduleReference.expression
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) return node.argument.literal
  if (ts.isCallExpression(node)) return callSpecifier(checker, node)
}

function resolvedModule(checker: ts.TypeChecker, node: ts.Node) {
  const specifier = moduleSpecifier(checker, node)
  if (specifier && ts.isStringLiteralLike(specifier)) return checker.getSymbolAtLocation(specifier)
}

function importInitializer(expression: ts.Expression) {
  let value = expression
  while (ts.isAwaitExpression(value) || ts.isParenthesizedExpression(value)) {
    value = value.expression
  }
  return value
}

function destructuredExport(checker: ts.TypeChecker, binding: ts.BindingElement) {
  const pattern = binding.parent
  const declaration = pattern.parent
  if (!ts.isObjectBindingPattern(pattern) || !ts.isVariableDeclaration(declaration))
    return undefined
  if (!declaration.initializer || binding.dotDotDotToken) return undefined
  const module = resolvedModule(checker, importInitializer(declaration.initializer))
  if (!module) return undefined
  const name = binding.propertyName ?? binding.name
  if (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) {
    return checker.getExportsOfModule(module).find((symbol) => symbol.getName() === name.text)
  }
}

function utilityReference(node: ts.Node) {
  if (!ts.isTypeReferenceNode(node) || !ts.isIdentifier(node.typeName)) return undefined
  if (!node.typeArguments?.length) return undefined
  const name = node.typeName.text
  if (name === 'Parameters' || name === 'ReturnType') return name
}

function identifierTarget(checker: ts.TypeChecker, node: ts.Identifier) {
  const shorthand = checker.getShorthandAssignmentValueSymbol(node.parent)
  const local = canonical(checker, shorthand ?? checker.getSymbolAtLocation(node))
  const binding = local?.declarations?.find(ts.isBindingElement)
  if (!binding) return local
  const imported = destructuredExport(checker, binding)
  return canonical(checker, imported) ?? local
}

function unshadowedCommonJsName(checker: ts.TypeChecker, node: ts.Expression, name: string) {
  if (!ts.isIdentifier(node) || node.text !== name) return false
  // Lexical lookup avoids TS resolving the receiver to the exported property itself.
  const symbol = checker.resolveName(name, node, ts.SymbolFlags.Value | ts.SymbolFlags.Alias, true)
  const local = symbol?.declarations?.some((declaration) => {
    // The compiler represents the implicit CommonJS bindings with a bare identifier or file.
    return !ts.isIdentifier(declaration) && !ts.isSourceFile(declaration)
  })
  return !local
}

function commonJsExportTarget(checker: ts.TypeChecker, node: ts.Expression) {
  if (!ts.isPropertyAccessExpression(node)) return false
  const receiver = node.expression
  if (unshadowedCommonJsName(checker, receiver, 'exports')) return true
  const member = ts.isPropertyAccessExpression(receiver) ? receiver : node
  return (
    member.name.text === 'exports' && unshadowedCommonJsName(checker, member.expression, 'module')
  )
}

function forwardOnly(checker: ts.TypeChecker, node: ts.Identifier) {
  const parent = node.parent
  let value: ts.Node = node
  if (ts.isShorthandPropertyAssignment(parent) || ts.isPropertyAssignment(parent)) {
    if (ts.isPropertyAssignment(parent) && parent.initializer !== node) return false
    value = parent.parent
  }
  while (ts.isParenthesizedExpression(value.parent)) value = value.parent
  const assignment = value.parent
  if (ts.isExportAssignment(assignment)) return true
  if (!ts.isBinaryExpression(assignment) || assignment.right !== value) return false
  return (
    assignment.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
    commonJsExportTarget(checker, assignment.left)
  )
}

function referencedSymbol(checker: ts.TypeChecker, node: ts.Node, source: ts.SourceFile) {
  if (!ts.isIdentifier(node)) return undefined
  const parent = node.parent
  if (ts.isBindingElement(parent) && parent.initializer !== node) return undefined
  if (forwardOnly(checker, node)) return undefined
  const symbol = identifierTarget(checker, node)
  if (symbol?.declarations?.some((declaration) => declaration.getSourceFile() === source)) {
    return undefined
  }
  return symbol
}

/**
 * Count module edges separately from use: importing or forwarding an export is not a consumer.
 * @param program - The compiler view restricted to measured files.
 * @param testPaths - Absolute paths counted separately from production consumers.
 * @param helpers - Mutable index shared with the non-script declaration scan.
 * @returns Script-only measurements before the non-script counts are added.
 */
function scanScripts(
  program: ts.Program,
  testPaths: ReadonlySet<string>,
  helpers: Map<string, Set<string>>,
) {
  const checker = program.getTypeChecker()
  const exports = indexExports(program, checker)
  const importers = new Map<string, Set<string>>()
  const typeReferences = { Parameters: 0, ReturnType: 0 }
  let functionsOverFourParameters = 0
  let emptyCatches = 0

  function collectSyntax(node: ts.Node, file: string) {
    const helper = helperName(node)
    if (helper) addMember(helpers, helper, file)
    if (ts.isFunctionLike(node) && 'body' in node && node.body && node.parameters.length > 4) {
      functionsOverFourParameters += 1
    }
    if (ts.isCatchClause(node) && node.block.statements.length === 0) emptyCatches += 1
    const utility = utilityReference(node)
    if (utility) typeReferences[utility] += 1
  }

  function collectImporter(node: ts.Node, file: string) {
    const targetModule = resolvedModule(checker, node)
    const target = targetModule?.declarations?.find(ts.isSourceFile)?.fileName
    if (target && target !== file) addMember(importers, target, file)
  }

  for (const source of program.getSourceFiles()) {
    const file = source.fileName
    function visit(node: ts.Node) {
      collectImporter(node, file)
      if (
        ts.isImportDeclaration(node) ||
        ts.isImportEqualsDeclaration(node) ||
        ts.isExportDeclaration(node)
      )
        return

      collectSyntax(node, file)
      const symbol = referencedSymbol(checker, node, source)
      if (symbol) exports.get(symbol)?.add(file)
      ts.forEachChild(node, visit)
    }
    ts.forEachChild(source, visit)
  }

  const oneUser = [...exports.values()].filter((users) => users.size === 1)
  const sameFolder = [...importers].filter(([target, users]) => {
    if (users.size !== 1) return false
    return [...users].some((user) => dirname(user) === dirname(target))
  })
  return {
    sameFolderSingleImporterFiles: sameFolder.length,
    exports: {
      total: exports.size,
      oneUser: oneUser.length,
      oneUserOutsideTests: oneUser.filter((users) =>
        [...users].every((file) => !testPaths.has(file)),
      ).length,
    },
    typeReferences,
    functionsOverFourParameters,
    emptyCatches,
  }
}

function scanPython(text: string, file: string, helpers: Map<string, Set<string>>) {
  let wide = 0
  // Ignore multiline literals: the archived runner embeds examples in them.
  const code = text.replace(/'''[\s\S]*?'''|"""[\s\S]*?"""/gu, '')
  const definitions = /^[\t ]*(?:async[\t ]+)?def[\t ]+(\w+)[\t ]*\(([^\r\n]*)/gmu
  for (const [, name, rest] of code.matchAll(definitions)) {
    if (name) addMember(helpers, name, file)
    // Arity is advisory for simple one-line Python signatures, not a Python parser.
    const parameters = rest?.match(/^([^()[\]{}'"]*)\)[\t ]*(?:->[^:]+)?:/u)?.[1]
    if (parameters === undefined) continue
    const declared = parameters.split(',').map((parameter) => parameter.trim())
    const count = declared.filter((parameter) => !['', '*', '/'].includes(parameter)).length
    if (count > 4) wide += 1
  }
  return wide
}

function scanPythonAndGo(files: ReturnType<typeof readFiles>, helpers: Map<string, Set<string>>) {
  let widePython = 0
  for (const { extension, text, absolute } of files) {
    if (extension === 'py') widePython += scanPython(text, absolute, helpers)
    if (extension === 'go') {
      const code = text.replace(/\/\*[\s\S]*?\*\/|`[^`]*`/gu, '')
      for (const [, name] of code.matchAll(/^func[\t ]+(\w+)[\t ]*\(/gmu)) {
        if (name) addMember(helpers, name, absolute)
      }
    }
  }
  return widePython
}

/**
 * Keep file-size statistics over the full inventory while limiting syntax analysis to supported
 * source inputs. Helper-name repetition counts distinct paths, not same-file occurrences.
 * @param root - Root of the authored source inventory.
 * @returns Static source and test measurements, not execution or timing observations.
 */
function measure(root: string) {
  const files = readFiles(root)
  const testFiles = files.filter(({ role }) => role === 'tests')
  const bySize = files.toSorted((a, b) => a.lines - b.lines || (a.path < b.path ? 1 : -1))
  const upper = bySize[Math.floor(files.length / 2)]?.lines ?? 0
  const lower = bySize[Math.floor((files.length - 1) / 2)]?.lines ?? 0
  const largest = bySize.at(-1)
  const folders = new Map<string, number>()
  for (const file of files) {
    const folder = dirname(file.path)
    folders.set(folder, (folders.get(folder) ?? 0) + 1)
  }
  const foldersOver20Files = [...folders.keys()].sort().flatMap((path) => {
    const count = folders.get(path) ?? 0
    return count > 20 ? [{ path, files: count }] : []
  })
  const size = (subset: typeof files) => ({
    files: subset.length,
    lines: subset.reduce((lines, file) => lines + file.lines, 0),
  })
  const scripts = files.filter((file) => scriptExtensions.has(file.extension))
  const program = syntaxProgram(new Map(scripts.map(({ absolute, text }) => [absolute, text])))
  const helpers = new Map<string, Set<string>>()
  const testPaths = new Set(testFiles.map(({ absolute }) => absolute))
  const scriptMetrics = scanScripts(program, testPaths, helpers)
  const widePython = scanPythonAndGo(files, helpers)
  const repeatedHelperNames = [...helpers.keys()].sort().flatMap((name) => {
    const count = helpers.get(name)?.size ?? 0
    return count > 1 ? [{ name, files: count }] : []
  })
  return {
    scope,
    source: size(files.filter(({ role }) => role !== 'tests')),
    tests: size(testFiles),
    roles: Object.fromEntries(
      Object.keys(patterns).map((role) => [role, size(files.filter((file) => file.role === role))]),
    ),
    medianLines: (lower + upper) / 2,
    largestFile: largest ? { path: largest.path, lines: largest.lines } : null,
    foldersOver20Files,
    ...scriptMetrics,
    functionsOverFourParameters: scriptMetrics.functionsOverFourParameters + widePython,
    repeatedHelperNames,
  }
}

process.stdout.write(`${JSON.stringify(measure(process.cwd()), null, 2)}\n`)
