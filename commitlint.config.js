import { FEATURE_OWNERS } from './scripts/feature-owners.ts'

const scopes = [...FEATURE_OWNERS, 'shared']

export default {
  extends: ['@commitlint/config-conventional'],
  // The PR title follows the same convention, including titles that look like tags or merges.
  defaultIgnores: false,
  plugins: [
    {
      rules: {
        // The standard scope-enum rule permits multiple scopes in the same header.
        'owner-scope': ({ scope }) => [
          scope === null || scopes.includes(scope),
          `scope must be one of [${scopes.join(', ')}] or omitted`,
        ],
        'message-line-length': ({ body, footer }, _when, limit) => [
          [body, footer].every((part) =>
            (part ?? '').split(/\r?\n/).every((line) => [...line].length <= limit),
          ),
          `body and footer line length must not exceed ${limit} characters`,
        ],
      },
    },
  ],
  rules: {
    'owner-scope': [2, 'always'],
    // The inherited length rules exempt URLs and some trailers; project policy does not.
    'body-max-line-length': [0],
    'footer-max-line-length': [0],
    'message-line-length': [2, 'always', 100],
  },
}
