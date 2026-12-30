import { relative, resolve } from 'node:path'

import js from '@eslint/js'
import vitest from '@vitest/eslint-plugin'
import jsdoc from 'eslint-plugin-jsdoc'
import n from 'eslint-plugin-n'
import noSecrets from 'eslint-plugin-no-secrets'
import noUnsanitized from 'eslint-plugin-no-unsanitized'
import promise from 'eslint-plugin-promise'
import reactHooks from 'eslint-plugin-react-hooks'
import regexp from 'eslint-plugin-regexp'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import tseslint from 'typescript-eslint'

import complexLogicalOperand from './eslint.expression-readability.js'
import importBoundaries from './eslint.import-boundaries.js'
import { LEARN_INVALID_INPUT_CODE } from './packages/learn/src/shared/input-limits.ts'

const validationCodeOwner = resolve(
  import.meta.dirname,
  'packages/learn/src/shared/input-limits.ts',
)
const canonicalValidationCode = {
  meta: { schema: [] },
  /**
   * Allow the wire literal only in its owning export; even other literals in that file
   * would introduce a second source of truth. Check only static template values.
   * @param context - ESLint context carrying the physical file and diagnostic sink.
   * @returns Visitors for literals with a statically known value.
   */
  create(context) {
    const inOwner = relative(validationCodeOwner, context.physicalFilename) === ''

    function check(node, value) {
      if (value !== LEARN_INVALID_INPUT_CODE) return
      const declaration = node.parent
      const isOwnerDeclaration =
        inOwner &&
        declaration.type === 'VariableDeclarator' &&
        declaration.id.name === 'LEARN_INVALID_INPUT_CODE' &&
        declaration.init === node &&
        declaration.parent.kind === 'const' &&
        declaration.parent.parent.type === 'ExportNamedDeclaration'
      if (isOwnerDeclaration) return
      context.report({
        node,
        message: 'Use LEARN_INVALID_INPUT_CODE from shared/input-limits.ts.',
      })
    }

    return {
      Literal: (node) => check(node, node.value),
      TemplateLiteral(node) {
        if (node.expressions.length === 0) check(node, node.quasis[0].value.cooked)
      },
    }
  },
}

// Portability and safety bans for every maintained file (docs/LINTING.md).
const NO_SHELL = 'Shell syntax differs between sh, cmd and PowerShell; pass an argument list.'
const NO_PATH_FLAVOUR = 'path.posix and path.win32 pin one platform; use node:path or node:url.'
const NO_CHMOD = 'Windows ignores POSIX permissions; do not rely on chmod.'
const NO_TLS_OFF = 'Keep TLS verification on; trust an extra CA with NODE_EXTRA_CA_CERTS.'
const portableImports = [
  ...['node:child_process', 'child_process'].map((name) => ({
    name,
    importNames: ['exec', 'execSync'],
    message: NO_SHELL,
  })),
  ...['node:path', 'path'].map((name) => ({
    name,
    importNames: ['posix', 'win32'],
    message: NO_PATH_FLAVOUR,
  })),
  ...['node:fs', 'fs', 'node:fs/promises', 'fs/promises'].map((name) => ({
    name,
    importNames: ['chmod', 'chmodSync', 'fchmod', 'fchmodSync', 'lchmod', 'lchmodSync'],
    message: NO_CHMOD,
  })),
]
const restrictedProperties = [
  { object: 'path', property: 'posix', message: NO_PATH_FLAVOUR },
  { object: 'path', property: 'win32', message: NO_PATH_FLAVOUR },
  ...['chmod', 'chmodSync', 'fchmod', 'fchmodSync', 'lchmod', 'lchmodSync'].map((property) => ({
    object: 'fs',
    property,
    message: NO_CHMOD,
  })),
  {
    object: 'Math',
    property: 'random',
    message: 'Math.random is predictable; use crypto.getRandomValues or node:crypto.',
  },
]
const restrictedSyntax = [
  {
    selector: `Property[key.name='shell']:not([value.value=false])`,
    message: NO_SHELL,
  },
  {
    selector: `MemberExpression[property.name='pathname'][object.type='NewExpression']:has(MetaProperty)`,
    message: 'A file URL pathname is not a Windows path; use fileURLToPath from node:url.',
  },
  {
    // Windows emulates only SIGINT, SIGTERM and SIGKILL.
    selector: `Literal[value=/^SIG(?!INT$|TERM$|KILL$)[A-Z0-9]+$/]`,
    message: 'Windows lacks this signal; use SIGINT, SIGTERM or SIGKILL.',
  },
  { selector: `Property[key.name='rejectUnauthorized'][value.value=false]`, message: NO_TLS_OFF },
  { selector: `Literal[value='NODE_TLS_REJECT_UNAUTHORIZED']`, message: NO_TLS_OFF },
  {
    selector: `MemberExpression[property.name='NODE_TLS_REJECT_UNAUTHORIZED']`,
    message: NO_TLS_OFF,
  },
  {
    selector: `JSXAttribute[name.name='dangerouslySetInnerHTML']`,
    message: 'Raw HTML bypasses React escaping; render text or host components.',
  },
]
const clientImportPatterns = [
  {
    regex: '^@deepseek-ai/(?!dsh-client-ui-primitives/client$)',
    message: 'Do not load Harness Client packages; use services from ctx.',
  },
]
const browserNodeGlobals = [
  { name: 'process', message: 'Browser code has no process.' },
  { name: 'Buffer', message: 'Browser code has no Buffer.' },
]

export default tseslint.config(
  {
    ignores: [
      '.local/',
      '.agents/',
      '.scratch/',
      'coverage/',
      'docs/',
      'lib/',
      'packages/learn/lib/',
      'packages/protocol-build-only/',
      'node_modules/',
      '**/*.tgz',
    ],
  },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  regexp.configs['flat/recommended'],
  promise.configs['flat/recommended'],
  jsdoc.configs['flat/recommended-typescript-error'],
  {
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.json', './tsconfig.client.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      'simple-import-sort': simpleImportSort,
      'no-secrets': noSecrets,
      'jsdoc-length': { rules: { 'require-jsdoc': jsdoc.rules['require-jsdoc'] } },
    },
    rules: {
      complexity: ['error', 10],
      eqeqeq: ['error', 'always'],
      'no-console': 'error',
      'no-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-secrets/no-secrets': 'error',
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'jsdoc/require-jsdoc': ['error', { publicOnly: true, enableFixer: false }],
      'jsdoc-length/require-jsdoc': [
        'error',
        {
          enableFixer: false,
          minLineCount: 24,
          require: {
            ArrowFunctionExpression: true,
            FunctionDeclaration: true,
            FunctionExpression: true,
            MethodDefinition: true,
          },
        },
      ],
      'no-restricted-imports': ['error', { paths: portableImports }],
      'no-restricted-properties': ['error', ...restrictedProperties],
      'no-restricted-syntax': ['error', ...restrictedSyntax],
    },
  },
  {
    files: ['**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}'],
    plugins: { readability: { rules: { 'complex-logical-operand': complexLogicalOperand } } },
    rules: { 'readability/complex-logical-operand': 'error' },
  },
  {
    files: ['packages/learn/src/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}'],
    plugins: {
      learn: {
        rules: {
          'import-boundaries': importBoundaries,
          'canonical-validation-code': canonicalValidationCode,
        },
      },
    },
    rules: {
      'learn/import-boundaries': 'error',
      'learn/canonical-validation-code': 'error',
    },
  },
  {
    files: ['packages/learn/src/host/**', 'scripts/**', 'tests/**', 'eslint.*.js'],
    ...n.configs['flat/recommended-module'],
    rules: {
      ...n.configs['flat/recommended-module'].rules,
      // TypeScript resolves explicit .ts imports; n cannot map them to built output.
      'n/no-missing-import': 'off',
      'n/no-path-concat': 'error',
    },
  },
  {
    files: ['packages/learn/src/{client,shared}/**'],
    // Declared so that window.process and self.process count as the restricted globals.
    languageOptions: { globals: { window: 'readonly', self: 'readonly' } },
    rules: {
      'no-restricted-globals': ['error', { checkGlobalObject: true, globals: browserNodeGlobals }],
    },
  },
  {
    files: ['packages/learn/src/client/**'],
    plugins: { 'react-hooks': reactHooks, 'no-unsanitized': noUnsanitized },
    rules: {
      ...reactHooks.configs.flat['recommended-latest'].rules,
      'react-hooks/exhaustive-deps': 'error',
      'no-unsanitized/method': 'error',
      'no-unsanitized/property': 'error',
      // Later blocks replace a rule's options, so the shared lists are repeated here.
      'no-restricted-imports': [
        'error',
        { paths: portableImports, patterns: clientImportPatterns },
      ],
      // DSH also serves its Web UI over plain HTTP, where browsers withhold randomUUID.
      'no-restricted-properties': [
        'error',
        ...restrictedProperties,
        {
          property: 'randomUUID',
          message: 'randomUUID needs a secure context; DSH also runs over HTTP.',
        },
      ],
      // Network and Node globals belong to an authenticated transport owner, not to UI code.
      'no-restricted-globals': [
        'error',
        {
          checkGlobalObject: true,
          globals: [
            ...browserNodeGlobals,
            ...['fetch', 'WebSocket', 'XMLHttpRequest', 'EventSource'].map((name) => ({
              name,
              message: 'Reach the Host through a transport owner, not from UI code.',
            })),
          ],
        },
      ],
    },
  },
  {
    files: ['tests/**'],
    plugins: { vitest },
    // A chosen subset: the rest of the recommended set mostly restates the style of this suite.
    rules: {
      'vitest/no-focused-tests': 'error',
      'vitest/no-identical-title': 'error',
      'vitest/valid-expect': 'error',
      // node:assert counts as an assertion too.
      'vitest/expect-expect': ['error', { assertFunctionNames: ['expect', 'assert', 'assert.*'] }],
    },
  },
  {
    // CLI entry points report to the terminal.
    files: ['scripts/*.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    // The editor executes this raw script through the existing connector, outside the Node TS project.
    files: ['scripts/penpot-export/browser.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { window: 'readonly', location: 'readonly', btoa: 'readonly' } },
  },
  {
    files: ['eslint.*.js', 'commitlint.config.js'],
    extends: [tseslint.configs.disableTypeChecked],
    // AST selectors and messages look like high-entropy strings.
    rules: { 'no-secrets/no-secrets': 'off' },
  },
)
