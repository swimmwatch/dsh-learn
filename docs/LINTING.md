# Linting and Formatting

## Current availability

The package is pnpm-managed (`packageManager`, `pnpm-lock.yaml`). Every command below exists as a script except `lint:shell` (no Bash scripts yet); [README](../README.md#commands) lists the current scripts. `typecheck` runs both TypeScript projects and their type-coverage floors. `lint` runs ESLint (`eslint.config.js`), the unused-code check (`knip.json`) and the Markdown structure check (`.markdownlint-cli2.jsonc`). Prettier (`package.json`) formats code and configuration; Markdown is outside its scope.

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
| `pack` | `npm pack` | `pnpm pack` | Produce an archive from `packages/learn` after building from the root |
| `check:package` | `npm run check:package` | `pnpm run check:package` | Build, pack into a temporary directory and check the archive, or check a given archive |

Full-check sequence: type checking → lint/shell syntax → formatting verification → build → unit/integration tests → offline stand tests. Implement the sequence with the selected package manager when the corresponding tooling is introduced. A missing mandatory stage is a configuration gap, not a passing check. Omit non-applicable stages explicitly rather than creating dummy successes.

Manual commit-message checks, only if configured:

```bash
printf 'docs: update agent guide\n' | npm run lint:commit
# For a pnpm-managed package instead:
printf 'docs: update agent guide\n' | pnpm run lint:commit
```

These commands do not create commits or change history. Commit linting is not part of the aggregate check because an uncommitted tree has no implicit commit message. The CI `commits` job feeds each non-merge commit of a pull request to `lint:commit` on stdin and fails when the range is empty. `check:package` is not part of `check` either, because it packs an archive; the CI `package` job runs it.

## Tool configuration

- Configure JavaScript/TypeScript, typed analysis, imports, Node compatibility, regular expressions, promises, complexity, JSDoc, deterministic import/export ordering and secret detection as applicable. Keep exceptions narrow and justified; do not weaken production rules for test fixtures.
- Include every TypeScript project explicitly, especially differently named browser configurations. Enforce browser/shared boundaries against Node imports, server implementations and environment globals. Permit browser network access only at the authenticated transport boundary.
- Check operational JavaScript modules and shell syntax as well as application source. Preserve executable entry-point/hashbang behavior; scope intentional console output to CLI entry points.
- Validate the full supported Node range against installed and transitive tool engines. Pin compatible versions where necessary; do not silently narrow runtime support to accommodate a tool update.
- For TypeScript code, use single quotes, trailing commas, a 100-column target width and no semicolons. Use UTF-8, LF, two-space indentation, final newlines and no trailing whitespace. Configure Bash formatting when Bash scripts are introduced.
- Exclude `.local/`, dependency trees, generated output, coverage reports, package archives and installed `.agents/skills/` bundles from formatting and linting. Exclude generated lockfiles from formatting. Preserve third-party examples and templates rather than rewriting them to satisfy local style.
- Add tooling regressions when introducing exclusions, browser boundaries or runtime compatibility checks. Keep adversarial-secret fixtures and deliberate invalid inputs scoped to tests.

### JSDoc presence

`jsdoc-length/require-jsdoc` reports a missing block at **24 physical lines inclusive** in maintained JS/TS, including scripts, test helpers and maintained fixtures. It counts LF characters plus one in the selected callable node, including blank lines, comments and multiline signatures inside it. A class method uses its function node, not the class or file span. The rule uses the native visitors for declarations, supported bound, assigned and default-exported arrows and function expressions (including object method values), and class methods. Native accessor and constructor defaults remain in effect. Unbound call and return callbacks, aggregate class/file length and type-only declarations are not checked; existing path exclusions still apply.

The public-only `jsdoc/require-jsdoc` still applies below 24. A long public callable can report both errors; one useful block satisfies both. Neither presence check inserts a placeholder fix. Existing tag checks and the separate cyclomatic complexity limit of 10 still apply.

Review whether an explanation is useful and accurate; length measures neither complexity nor comment quality. Explain a constraint or ordering that matters rather than repeating the implementation or shrinking it to fit. Record any justified exception at the individual callable with its reason; bring a case that cannot be handled narrowly to Dot.

### Expression readability

Review [expression readability](../AGENTS.md#expression-readability) separately from lint. Name distinct results where they clarify retrieval, parsing, validation, normalization or use. Retain clear guards, dotted properties, a single read-only lookup, short builder chains and deferred callbacks where they read clearly. Keep the original value and evaluation boundaries when naming a result. UI wrapping, formatting and the [soft file-length guide](ARCHITECTURE.md#code-rules-and-enforcement) are separate concerns.

The logical-operand rule targets only `&&` and `||`, including in initializers and returns. Its diagnostic covers nested call or constructor work and member or indexed lookups chained from a call result or computed lookup. Negation and optional chaining do not hide those shapes. A standalone guard without either operator is out of scope. Within an operand, plain dotted access, a single call or a single terminal lookup is not enough for a finding. Builder names confer no exception. The enclosing operand does not include work inside a deferred callback body; compound expressions inside that body are checked on their own.

For directly invoked async literals with a possible suspension, the rule checks only the straight-line prefix it can recognize syntactically, including work in a direct `await` operand. It stops before the continuation and does not infer reachability across branching statements, loops, nested blocks or complex expressions that contain `await`. It treats `for await` and `await using` as boundaries. For class literals, setup such as heritage, computed names and static initialization can count when the class is created; constructor bodies and instance initializers count only when `new` directly constructs the literal. The rule does not resolve constructor names, inheritance or calls into callbacks.

The rule has no automatic rewrite or length limit. Ordinary `pnpm run lint` reports violations as errors in maintained TypeScript, TSX and JavaScript in Host, Client and shared code, tests and scripts, with existing exclusions intact.

## Project adaptations

- ESLint applies typed TypeScript rules, regular-expression, promise, JSDoc, complexity, import-order, Node and secret-detection checks everywhere. It also bans, in every maintained file: `exec`/`execSync` and a `shell` spawn option, `path.posix`/`path.win32`, the `chmod` family, a `new URL(…, import.meta.url).pathname` file path, signals other than `SIGINT`, `SIGTERM` and `SIGKILL`, path strings built by concatenation (`n/no-path-concat`, Host, scripts and tests), `Math.random`, disabled TLS verification, `eval`, `new Function`, `javascript:` URLs and `dangerouslySetInnerHTML`. Unused `eslint-disable` directives are errors.
- `packages/learn/src/client/` additionally refuses Node, Host and Harness Client imports except the exact public `@deepseek-ai/dsh-client-ui-primitives/client` subpath. It forbids the `process`, `Buffer`, `fetch`, `WebSocket`, `XMLHttpRequest` and `EventSource` globals (also through `window`, `self` and `globalThis`), `randomUUID` (DSH also serves its Web UI over plain HTTP, where browsers withhold this secure-context API; use `crypto.getRandomValues`) and unsanitized HTML sinks (`eslint-plugin-no-unsanitized`). It uses `eslint-plugin-react-hooks` `recommended-latest` with `exhaustive-deps` as an error. A later transport owner gets a narrow `fetch` exception for authenticated same-origin routes.
- The Learn import rule checks relative source imports and re-exports, including literal dynamic imports and type imports, against the [architecture map](ARCHITECTURE.md#folder-map-and-imports). It blocks imports of the Host composition root (including by package name), limits who may import the root RPC adapter and common storage, and applies the same layer rules to split `service/` and `model/` files. It also checks access to split public declarations and blocks Node built-ins in browser-safe code. On the Client, `.tsx` files cannot import `api.ts` and `use-*.ts` files cannot import `.tsx` files. It does not resolve aliases, symlinks or computed import expressions; reviewers check indirect dependencies and module responsibilities. The folder regression checks real source paths, and ESLint requires strict equality. No rule limits the length of a file; [Architecture](ARCHITECTURE.md#code-rules-and-enforcement) gives the guide.
- The stand starts the `pnpm` and `dsh` `.cmd` shims on Windows through a shell; those two `spawn` calls in `scripts/stand.ts` disable the shell ban on one line each. `eslint.config.js` itself skips secret detection, because AST selectors look like high-entropy strings.
- [Lint configuration regressions](../tests/tooling/lint-config.test.ts) lint virtual files and require each ban above to fire, the portable forms to pass and the exclusions to hold. They lint without type information, so they do not depend on the TypeScript projects or on `CI=true`.
- `type-coverage --strict` floors start at the measured level: 99.74 % for the Host, scripts and tests project (raised from the first measurement, 99.58 %, as coverage grew) and 100 % for the browser project. Raise a floor when coverage grows; never lower it to admit a new `any` or unchecked assertion.
- knip is pinned to 5.88.1, the last 5.x release. knip 6 parses with the native `oxc-parser` binding, which dies with `SIGILL` on the QEMU CPU of `homelab-worker` (no AVX); knip 5 parses with TypeScript. The Learn workspace lists both plugin halves as entries. The root workspace keeps Knip's default entry patterns and adds the RPC fixture's Host and public types entries because the build passes them by path and the fixture is not a pnpm workspace package. `.agents/` and `.scratch/` are not plugin code.
- markdownlint checks the current documents (`*.md`, `docs/**/*.md`, `.github/**/*.md`, `packages/learn/README.md`) with the default rules except line length, because paragraphs are single lines. Historical research and design records (`docs/research/`, `docs/design-research/`, `docs/design/`) and the generated design package `DESIGN.md` are excluded by name and kept as written.
- `tests/` uses a chosen `@vitest/eslint-plugin` subset: `no-focused-tests`, `no-identical-title`, `valid-expect` and `expect-expect`, where `node:assert` calls count as assertions.
- Vitest coverage floors (`vitest.config.ts`) start at the measured level of `packages/learn/src/`: statements 87.5 %, branches 100 %, functions 70 %, lines 85.71 %. The native Host entry lifecycle is tested through the built bundle, outside the measurement; the Host input-limits checker is tested from source and included. Raise the floors as coverage grows; never lower them.
- [Archive regressions](../tests/tooling/package-check.test.ts) build small archives in the test and require `check:package` to report an unlisted file, a missing listed file, export target or bundle patch, a client bundle registered under another id and an inlined host module. The archive reader is the pure module `scripts/package-check/archive.ts`; `scripts/package-check.ts` is its CLI.
- [Package regressions](../tests/tooling/package.test.ts) pin `engines.dsh` to exactly 0.3.0-rc.4 and `engines.node` to its range `^24.22.3 || >=26.13.1`, keep the single CI Node version inside that range, and require every package in the lockfile to support the whole range.

## Operational boundaries

Lint, format and ordinary offline checks must not reset a stand, inspect saved credentials, call a real model or install a plugin. Write-mode fixes operate only on the intended maintained files. A successful build does not prove that a running Harness loaded those artifacts.

Run `git diff --check` in addition to project checks. Keep local caches, private state, credentials, generated artifacts and archives excluded from version control. Commits follow [Permission to change the project](../AGENTS.md#permission-to-change-the-project). Do not create Git hooks, publication or release automation without a separate request.
