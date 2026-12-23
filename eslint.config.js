import js from '@eslint/js'
import jsdoc from 'eslint-plugin-jsdoc'
import n from 'eslint-plugin-n'
import noSecrets from 'eslint-plugin-no-secrets'
import promise from 'eslint-plugin-promise'
import regexp from 'eslint-plugin-regexp'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: ['.local/', '.agents/', '.scratch/', 'docs/', 'lib/', 'node_modules/', '**/*.tgz'],
  },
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
    plugins: { 'simple-import-sort': simpleImportSort, 'no-secrets': noSecrets },
    rules: {
      complexity: ['error', 10],
      'no-console': 'error',
      'no-secrets/no-secrets': 'error',
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'jsdoc/require-jsdoc': ['error', { publicOnly: true }],
    },
  },
  {
    files: ['src/host/**', 'scripts/**', 'tests/**', 'eslint.config.js'],
    ...n.configs['flat/recommended-module'],
    rules: {
      ...n.configs['flat/recommended-module'].rules,
      // TypeScript resolves explicit .ts imports; n cannot map them to built output.
      'n/no-missing-import': 'off',
    },
  },
  {
    files: ['src/client/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['node:*'], message: 'Browser code must not import Node APIs.' },
            { group: ['**/host/**'], message: 'Browser code must not import the Host half.' },
            {
              group: ['@deepseek-ai/*'],
              message: 'Do not load Harness Client packages; use services from ctx.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['tests/**'],
    rules: {
      '@typescript-eslint/no-floating-promises': [
        'error',
        { allowForKnownSafeCalls: [{ from: 'package', name: 'test', package: 'node:test' }] },
      ],
    },
  },
  {
    // CLI entry points report to the terminal.
    files: ['scripts/*.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['eslint.config.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
)
