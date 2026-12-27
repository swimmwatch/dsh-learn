import { globSync, readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'

import ts from 'typescript'

const js = '{ts,tsx,js,jsx,mts,cts,mjs,cjs}'
const code = '{ts,tsx,js,jsx,mts,cts,mjs,cjs,py,go,sql,html,css,sh}'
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
  'First-party code: product, tooling, archive (authored probes/prototype), tests (including code fixtures). Syntax and static relationships: scoped JS/TS only.'
const excluded = ['**/{node_modules,lib,dist,coverage}/**']
const scriptFile = /\.[cm]?[jt]sx?$/u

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
  // Resolve only within measured files so installed packages and generated artifacts cannot affect the report.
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

function exportedUsers(program: ts.Program, checker: ts.TypeChecker) {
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

function moduleSpecifier(node: ts.Node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier
  if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference))
    return node.moduleReference.expression
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) return node.argument.literal
  if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
    return node.arguments[0]
  }
}

function importedFile(checker: ts.TypeChecker, node: ts.Node) {
  const specifier = moduleSpecifier(node)
  if (specifier && ts.isStringLiteralLike(specifier)) {
    const module = checker.getSymbolAtLocation(specifier)
    return module?.declarations?.find(ts.isSourceFile)?.fileName
  }
}

function utilityReference(node: ts.Node) {
  if (!ts.isTypeReferenceNode(node) || !ts.isIdentifier(node.typeName)) return undefined
  if (!node.typeArguments?.length) return undefined
  const name = node.typeName.text
  if (name === 'Parameters' || name === 'ReturnType') return name
}

function referencedSymbol(checker: ts.TypeChecker, node: ts.Node, source: ts.SourceFile) {
  if (!ts.isIdentifier(node)) return undefined
  const shorthand = checker.getShorthandAssignmentValueSymbol(node.parent)
  const symbol = canonical(checker, shorthand ?? checker.getSymbolAtLocation(node))
  if (symbol?.declarations?.some((declaration) => declaration.getSourceFile() === source)) {
    return undefined
  }
  return symbol
}

function scanScripts(program: ts.Program, testPaths: ReadonlySet<string>) {
  const checker = program.getTypeChecker()
  const exports = exportedUsers(program, checker)
  const importers = new Map<string, Set<string>>()
  const helpers = new Map<string, Set<string>>()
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

  for (const source of program.getSourceFiles()) {
    const file = source.fileName
    function visit(node: ts.Node) {
      const target = importedFile(checker, node)
      if (target && target !== file) addMember(importers, target, file)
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
  const repeatedHelperNames = [...helpers.keys()].sort().flatMap((name) => {
    const files = helpers.get(name)?.size ?? 0
    return files > 1 ? [{ name, files }] : []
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
    repeatedHelperNames,
  }
}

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
  const scripts = files.filter((file) => scriptFile.test(file.path))
  const program = syntaxProgram(new Map(scripts.map(({ absolute, text }) => [absolute, text])))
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
    ...scanScripts(program, new Set(testFiles.map(({ absolute }) => absolute))),
  }
}

process.stdout.write(`${JSON.stringify(measure(process.cwd()), null, 2)}\n`)
