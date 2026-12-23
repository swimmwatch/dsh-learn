# Linting and Formatting

## Current availability

The package is pnpm-managed (`packageManager`, `pnpm-lock.yaml`). Every command below exists as a script except `lint:shell` (no Bash scripts yet) and `lint:commit` (not configured); [README](../README.md#commands) lists the current scripts. ESLint (`eslint.config.js`) applies typed TypeScript rules, regular-expression, promise, JSDoc, complexity, import-order, Node and secret-detection checks, and forbids Node, Host and Harness Client imports in `src/client/`. Prettier (`package.json`) formats code and configuration; Markdown and existing documentation are outside its scope.

Before running a command, inspect the current manifest and lockfile. Use npm for an npm-managed package or pnpm for a pnpm-managed package, not both. Lockfile installation requires the corresponding existing lockfile.

## Command contract

| Script or operation | npm | pnpm | Required behavior |
| --- | --- | --- | --- |
| Locked install | `npm ci` | `pnpm install --frozen-lockfile` | Install the locked dependency graph without rewriting it |
| `typecheck` | `npm run typecheck` | `pnpm run typecheck` | Check all configured server and browser TypeScript projects |
| `lint` | `npm run lint` | `pnpm run lint` | ESLint with zero warnings, followed by shell syntax checks when shell scripts exist |
| `lint:fix` | `npm run lint:fix` | `pnpm run lint:fix` | Apply safe fixes; remaining findings still fail |
| `lint:shell` | `npm run lint:shell` | `pnpm run lint:shell` | Run `bash -n` against each maintained Bash script |
| `format` | `npm run format` | `pnpm run format` | Apply configured formatting within project scope |
| `format:check` | `npm run format:check` | `pnpm run format:check` | Verify formatting without writes |
| `build` | `npm run build` | `pnpm run build` | Generate configured distribution artifacts |
| `test` | `npm run test` | `pnpm run test` | Run deterministic unit/integration tests without watch mode |
| `test:stand` | `npm run test:stand` | `pnpm run test:stand` | Run stand-helper regressions and analyzer self-tests without a running stand |
| `check` | `npm run check` | `pnpm run check` | Run every applicable required stage, stopping on failure |
| `lint:commit` | `npm run lint:commit` | `pnpm run lint:commit` | Validate a supplied commit message only |
| `pack` | `npm pack` | `pnpm pack` | Produce an archive; verify the build requirement before packing |

Full-check sequence: type checking → lint/shell syntax → formatting verification → build → unit/integration tests → offline stand tests. Implement the sequence with the selected package manager when the corresponding tooling is introduced. A missing mandatory stage is a configuration gap, not a passing check. Omit non-applicable stages explicitly rather than creating dummy successes.

Manual commit-message checks, only if configured:

```bash
printf 'docs: update agent guide\n' | npm run lint:commit
# For a pnpm-managed package instead:
printf 'docs: update agent guide\n' | pnpm run lint:commit
```

These commands do not create commits or change history. Commit linting is not part of the aggregate check because an uncommitted tree has no implicit commit message.

## Tool configuration

- Configure JavaScript/TypeScript, typed analysis, imports, Node compatibility, regular expressions, promises, complexity, JSDoc, deterministic import/export ordering and secret detection as applicable. Keep exceptions narrow and justified; do not weaken production rules for test fixtures.
- Include every TypeScript project explicitly, especially differently named browser configurations. Enforce browser/shared boundaries against Node imports, server implementations and environment globals. Permit browser network access only at the authenticated transport boundary.
- Check operational JavaScript modules and shell syntax as well as application source. Preserve executable entry-point/hashbang behavior; scope intentional console output to CLI entry points.
- Validate the full supported Node range against installed and transitive tool engines. Pin compatible versions where necessary; do not silently narrow runtime support to accommodate a tool update.
- For TypeScript code, use single quotes, trailing commas, a 100-column target width and no semicolons. Use UTF-8, LF, two-space indentation, final newlines and no trailing whitespace. Configure Bash formatting when Bash scripts are introduced.
- Exclude `.local/`, dependency trees, generated output, package archives and installed `.agents/skills/` bundles from formatting and linting. Exclude generated lockfiles from formatting. Preserve third-party examples and templates rather than rewriting them to satisfy local style.
- Add tooling regressions when introducing exclusions, browser boundaries or runtime compatibility checks. Keep adversarial-secret fixtures and deliberate invalid inputs scoped to tests.

## Operational boundaries

Lint, format and ordinary offline checks must not reset a stand, inspect saved credentials, call a real model or install a plugin. Write-mode fixes operate only on the intended maintained files. A successful build does not prove that a running Harness loaded those artifacts.

Run `git diff --check` in addition to project checks. Keep local caches, private state, credentials, generated artifacts and archives excluded from version control. Commits follow [Permission to change the project](../AGENTS.md#permission-to-change-the-project). Do not create Git hooks, publication or release automation without a separate request.
