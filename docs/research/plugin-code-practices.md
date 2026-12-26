# Code practices of the gateway plugin, for DSH Learn

Date: **2026-12-25**. Requested by the owner: DSH Learn should be built like his plugin `dsh-dt-gateway` not only in tools and rules but in structure and in the way code is written, so that little has to be rewritten later. This note reads that plugin and its reviews and turns what it does into patterns, each marked **take over**, **adapt** or **avoid** for DSH Learn. It is evidence and a proposal; [Task 61](../../.scratch/dsh-learn-roadmap/issues/61-code-structure.md) decides the structure and writes `docs/ARCHITECTURE.md`.

The gateway plugin is a company project without a licence. Nothing below copies its code, addresses, identifiers or provider rules: patterns are described in our own words, and every example is from the domain of courses.

## What was read

- The gateway plugin at its current branch `feat/package-publish`, commit `3a956466`, read through Git, not the working tree: `src/` (39 files, 6,918 lines), `tests/`, `eslint.config.mjs`, `package.json`, `docs/ARCHITECTURE.md`, `docs/PROVIDER-ARCHITECTURE.md`, the project review of 2026-11-11 (`docs/REVIEW-PROJECT-2026-11-11.md`, findings RV-01–RV-39) and the four zone audits (`docs/audit-adapter.md`, `audit-client.md`, `audit-server.md`, `audit-tooling.md`).
- DSH Learn at `origin/main` `be35929` and the branch of [Task 45](../../.scratch/dsh-learn-roadmap/issues/45-package-rpc-storage.md) at `11260f8`: the package `packages/learn/src/{host,client}`, the native RPC build and `eslint.config.js`.

## How the two plugins differ

| | Gateway plugin | DSH Learn |
| --- | --- | --- |
| What it is | An LLM provider with a settings card | A learning product: library, lessons, exercises, attempts, code practice, materials, export |
| Interface to the Host half | About ten authenticated owner routes for one card | About 106 operations in the [catalogue](../contracts/operations.md): typed RPC methods for the panel, variants of 20 [agent tools](../contracts/tools.md), a change stream, HTTP for file content |
| State | A credential record and native settings; the rest is memory | Its own SQLite domain and course files, with a lock and one deciding record per change ([ADR 0001](../adr/0001-course-storage-and-recovery.md)) |
| Browser part | One settings card | A large panel with dozens of screens and four widths |
| Largest file | 817 lines, the settings card component | Not written yet |

The difference in size matters for every verdict below: a structure that is comfortable for ten routes and one card does not hold 106 operations, and the places where the gateway plugin went wrong are exactly the places that grow with the product.

## Patterns

### 1. An entry point that only composes

**In the gateway plugin.** The Host entry `src/index.ts` calls itself the integrator: it builds the key store, the model catalogue, the provider adapter, the settings routes and the optional debug log, and registers them. Its header comment states what is wired and why fields are read per operation. It has, however, grown to 300 lines: it also defines the configuration schema, a helper that persists settings, and a readiness gate for web search. Review RV-05 found that this gate, sitting in the entry, rejects every chat request of the provider while search is not ready, even with search switched off: a policy of one feature placed in the composition root blocked all features.

**For DSH Learn: adapt.** Keep the entry to composition: create the store, the feature services and the agent tools, register the RPC service and the stream, and nothing else. Policies, schemas and helpers live with the feature that owns them. A readiness condition of one feature, such as the processing environment of materials, is checked by that feature's operations and never gates the whole service. With 106 operations a composing entry is also the only file every Task touches; keeping it short keeps parallel Tasks from colliding there.

### 2. Groups by responsibility

**In the gateway plugin.** `src/` is grouped by responsibility, not by kind of file: the connection to the external service, the provider protocols with one folder per protocol family, web search, settings, browser-safe shared code, and the client card. Its provider architecture document records an owner for each concern in a responsibility table. Two findings show the cost of a leak between groups: a neutral request log typed with a type of one protocol family (RV-26), so a change of that family's vocabulary touches the transport group, and a cross-protocol test block kept inside one protocol's test folder (RV-34).

**For DSH Learn: adapt.** Group by feature of the product first and by layer inside a feature: a folder for the library, one for reading steps, one for exercises and attempts, one for code practice, one for materials, one for export. Inside each, the same layers: storage access, the service that owns the rules, the RPC methods and agent tool variants that expose it, and the pure transformations. A feature imports another feature only through that feature's public module, never its storage or internals. The contract already divides the product this way: every operation has one owning Task and one area file. Folders by kind of file (all services together, all tables together) would make each roadmap Task touch every folder.

### 3. A service class with a narrow interface, against a pure function

**In the gateway plugin.** The settings workflow is a class that receives its collaborators through one dependencies interface and owns the order of its operations. The key store is a class that implements two narrow interfaces, one for reading and writing the key and one for presence only, and depends only on the credential record operations it actually uses, picked from the native service type. Payload normalisation, the mapping of catalogue entries and the conversion of a form draft are small pure functions with read-only inputs and frozen results. The client audit moved the two-step save order out of the component into a class that owns no React state, and kept the draft conversion as pure functions.

**For DSH Learn: take over.** It is already the rule in [AGENTS.md](../../AGENTS.md#architecture-and-programming-style). Applied to courses: the course library service is a class that owns listing, deleting and the deciding write of a course, and receives a narrow store interface with only the reads and writes it needs; the calculation of a course's section (`completed` when the points reach the threshold), the progress of a module and the order of the library are pure functions that tests call without a store. A class exists only where there is state, a lifecycle or an ordering of writes; a pure calculation never becomes a class.

### 4. One owner of a constant

**In the gateway plugin.** A browser-safe shared contract holds the route table, the plugin and provider identities, the default address, user messages, and finite vocabularies as frozen tuples from which the union types are derived. The reviews show what goes wrong when ownership is loose:

- One identity constant serves nine purposes: plugin name, model route, settings namespace, credential scope, route prefix, locale namespace, tab id and more (RV-27). Renaming the model route through it would orphan the stored credential.
- A limit duplicates one that the SDK already exports, and a tool name appears in two modules (RV-25).
- The availability of search is decided in three places with different conditions (RV-24).
- The address rule exists twice: the client accepts addresses that the server refuses, and the typed key is lost (RV-13).

**For DSH Learn: take over, with separate identities.** Every limit, default, code and vocabulary of the contract has one owner module, and its union type is derived from the canonical tuple. Equal values with different meanings stay separate: the plugin name `dsh-learn`, the RPC namespace, the locale namespace, the tab id `dsh-learn:panel` and the store's domain name are different constants even where their text is the same today. A rule that both halves need, such as the length of a search query in the library or the size limit of a request, is written once in browser-safe shared code; the server applies it, the panel only uses it to show the limit early. The input limits of Task 45 (`input-limits.ts`) are the first such owner.

### 5. State and serialised writes

**In the gateway plugin.** The settings service chains its operations on one pending promise, so its own writes, and the snapshots they return, never interleave. The key store writes with the value it expects to replace. Review RV-11 found the remaining hole: the comparison of the old and the new key is made in memory, outside the credential store's locked read-modify-write, so another writer between the read and the write is silently overwritten.

**For DSH Learn: adapt.** The danger is larger: courses have many records, files, a queue of operations and a store shared by the panel, the agent and long operations. The rule follows the [storage decision](../adr/0001-course-storage-and-recovery.md): one writer object per course serialises the changes of that course, and the decision that a change applies is taken inside the store's write, against the current stored state and its generation, never against a value read earlier. Reads never need the queue. Memory holds no authoritative copy of stored state; the stream tells the panel what to read again.

### 6. Errors as typed results

**In the gateway plugin.** The call to the external service returns a discriminated union (success with data, unauthorized, unreachable, error with status), not an exception. Route replies are typed unions of success and failure that carry the current status in both cases. One module turns failures into plain Russian text with their status and request id. Review RV-02 and RV-07 found codes lost on the way: an overflow becomes a generic invalid request, and a guard loses the code of an error raised in a hook.

**For DSH Learn: adapt.** The contract fixes the public form: an RPC failure is a `RemoteError` with a code from the closed list of the [conventions](../contracts/conventions.md#ошибки), such as `dsh-learn/course-not-found`, and typed details declared once in the Host's types module. Inside the Host, features return typed outcomes or raise a domain error of that closed list; exactly one layer, the RPC and tool adapter, maps them to `RemoteError` and to the tool error form. Nothing parses error text, and an unknown failure becomes the documented generic code, not a lost one. The agent tools follow their own error form in the [tool contract](../contracts/tools.md#ошибка-инструмента), from the same domain error.

### 7. Browser-safe shared code

**In the gateway plugin.** `src/shared` holds the contract, HTTP status helpers, quota types and the address module; ESLint zones forbid the client to import anything but `client/` and `shared/`, and forbid shared code to import anything but shared. The weakness (RV-13): the address normaliser was meant to be shared but lived outside the allowed zone, so the client wrote its own weaker rule.

**For DSH Learn: take over.** Shared code holds only what both halves need and can run in a browser: contract types beyond the generated ones, limits, vocabularies, pure formatting of values. It imports no Node API, no store and no Host service, and ESLint proves it. When a rule is needed in the panel, it moves to shared code instead of being written again. The generated RPC client already gives the panel the request and result types; shared code does not restate them.

### 8. Settings and routes

**In the gateway plugin.** Native settings with volatile fields read per operation, so a change applies without a restart; writes go through the native settings service, and a refusal is logged with its reason after RV-15. Routes are registered through the authenticated owner transport, one handler per entry of the route table, and the handlers are exported for tests.

**For DSH Learn: adapt.** DSH Learn has almost no settings: course settings are data in the store, changed through the agent. Its transport is typed RPC for the panel and HTTP only for file content, as the [conventions](../contracts/conventions.md#http-маршруты) decide. What carries over is the shape: one table owns the HTTP routes, a handler only reads the request, calls the feature service and writes the reply, and handlers are reachable by tests without a server. RPC methods follow the same rule: a method checks access and input and calls one service method.

### 9. Client: API module, hook, component, save state

**In the gateway plugin.** The card has four parts: an API module with one typed function per route, response guards, a deadline and fixed error texts; a model module with pure draft conversion and the save workflow class; locale dictionaries; and the view component. The client audit found four real defects:

- nested response data reached React unchecked, for example a list of models containing `null`;
- a failed HTTP status with a successful-looking body was accepted as success;
- a reused "mounted" flag did not identify the active request, so an older response could replace newer state after a remount;
- the view announced healthy models when only the key had been stored.

The view component is the largest file of the plugin at 817 lines, with seven `useState` hooks, many callbacks and several inner components in one file (see pattern 14).

**For DSH Learn: adapt and split further.** The generated RPC client replaces the hand-written transport and its guards for typed operations; the panel still needs:

- one API module per feature that wraps the generated client, adds the deadline and maps the contract's error codes to the screen's states;
- one hook per screen or panel area that owns its requests: each request has its own identity, a stale reply is ignored, and a change on the stream triggers the reads the contract names;
- components that only render state and forward intent, small and one per file, built from the components of [DESIGN.md](../../DESIGN.md);
- save state of an answer or a draft as a pure state machine (saving, saved, failed, unknown outcome) that the hook drives and tests run without React.

A screen never decides a business rule: whether a course is passed comes from the server, not from the panel's arithmetic.

### 10. Locale

**In the gateway plugin.** English and Russian dictionaries as typed objects, the key type derived from the English one, registered in the host locale service. Findings: English texts reached the chat and tool results (RV-08), and the side effect of adding the Russian language pack was undocumented (RV-28).

**For DSH Learn: take over.** It already has `locale.ts` with the same shape. With dozens of screens: one namespace, keys prefixed by feature, one dictionary file per feature merged at registration, the key type derived from English, and Russian required for every key by the type. Texts of the agent and the chat come from the contract and are Russian, as AGENTS.md says.

### 11. Logging without content

**In the gateway plugin.** The optional debug log writes JSON lines of metadata only: never the key, the body or the text of a message; the query of a path is cut off so a key in an address cannot reach the log; the session id is hashed. Findings: the body was hashed for the log even when logging was off, costing work on every request with images (RV-17), and the default log path was the working directory, so a log could be committed (RV-18).

**For DSH Learn: take over.** Logs carry identifiers, counts, durations, codes and states, never the text of a course, an answer, a material, code of the learner or a path outside the plugin's own directories. Anything computed only for the log is computed after checking that the log is on. Files go under the plugin's directory in the DSH home, never the working directory.

### 12. Tests that mirror the groups, fixtures, fakes against a real host

**In the gateway plugin.** `tests/` mirrors `src/` group by group, with separate folders for integration, tooling and fixtures. Unit tests use fakes of the narrow interfaces; integration tests run the real host runtime conversion. Findings: a cross-protocol block in one protocol's folder (RV-34); compatibility branches in production code that only fixtures needed (RV-22); a safety test that stayed green without its guard (RV-33).

**For DSH Learn: take over.** Tests mirror the feature folders; a pure function is tested directly, a service with a fake of its narrow store interface, and every feature also has an integration test through the real RPC service and the real store in a temporary home, as Task 45 already does with its RPC fixture. Production code has no branch that exists only for a test. A test of a guard is shown to fail without the guard.

### 13. Owners named in documentation

**In the gateway plugin.** An architecture document with a module map and a responsibility table, and a provider architecture with an extension recipe and explicit exclusions. The review found the owner map behind the code (RV-36): search and quota were missing from it.

**For DSH Learn: take over, kept small.** `docs/ARCHITECTURE.md` describes folders, layers, dependency directions and where a new operation, table, tool, screen and skill goes, with one worked example; it does not list every module, so it does not go stale with every Task. Checks in ESLint and a test keep it true.

### 14. File sizes and complexity

**In the gateway plugin.** The largest files are the settings component (817 lines), the provider adapter (686), the client of the external service (481) and search routing (463). ESLint limits cognitive complexity to 20 per function but has no limit per file. The 817-line component shows the result: form state, request lifetimes, notifications, choice menus and several inner components in one file, where three of the client audit's defects were found.

**For DSH Learn: adapt.** DSH Learn already limits cyclomatic complexity to 10 per function. Add a limit of lines per file for production code, starting at the measured maximum of the code that exists when Task 61 runs and never raised later; a file that reaches it is split by responsibility, not by cutting functions in half. Tests and generated files are exempt.

**Corrected on 2026-12-26.** The measured maximum came from a skeleton of seven files and was 69 lines. By the end of Task 60, 60 of 151 files stood at 64–69 lines, and one behaviour was spread over many of them. The cap is gone; 300 to 400 lines are a guide without a check. The files of the gateway plugin have 123 lines in the median.

### 15. Commits, pull request titles, template and changelog

**In the gateway plugin.** Commits follow Conventional Commits through commitlint with the conventional configuration, and the history uses scopes by responsibility: one per protocol family, the connection, the stand, the release scripts, CI. The merge request template asks for a link to the task in the company tracker, a changelog entry, Conventional Commits, approval by a second developer and cherry-picks for support branches, all in Russian. `CHANGELOG.md` follows Keep a Changelog 1.1.0 with Semantic Versioning and an `[Unreleased]` section. A merge request check, run by Danger in GitLab, fails when package contents change without a changelog entry: it reads the manifest's `files`, widens a glob to its folder, maps the built `lib` to its source `src`, counts the manifest itself, and accepts a skip label for changes invisible to users. Merges are merge commits on a semi-linear history.

**In DSH Learn today.** commitlint with the conventional configuration and a CI job that checks every commit of a pull request; no scopes, no check of titles, a template with a summary and a checklist, no changelog. Merged titles are mixed: "Define course storage and recovery (Task 02)" beside "docs: settle local material processing and search design", and a footer line over 100 characters cost Task 01 a new pull request.

**For DSH Learn: take over and adapt.** Conventional Commits with a closed list of scopes taken from the feature folders; the pull request title in the same form, because the merge commit carries it, checked by the same job; a template whose headings match what the skill `pr` writes; the changelog in Keep a Changelog 1.1.0 now (owner, 2026-12-25), checked in Node in the existing CI instead of Danger, with the same derivation of package contents and a `changelog: skip` label. Avoid what belongs to the company and its release line: Russian texts, the company tracker, support branches and the second approval. [Task 61](../../.scratch/dsh-learn-roadmap/issues/61-code-structure.md) writes `docs/CONTRIBUTING.md` and the checks.

## Summary of verdicts

| Pattern | Verdict | Reason for DSH Learn |
| --- | --- | --- |
| 1. Entry that only composes | Adapt | Keep it short and free of feature policy; every Task touches it |
| 2. Groups by responsibility | Adapt | By feature first, layers inside; matches the contract's areas and the roadmap's Tasks |
| 3. Narrow service against pure function | Take over | Already in AGENTS.md; rules testable without a store |
| 4. One owner of a constant | Take over | Separate identities; rules both halves need in shared code |
| 5. Serialised writes | Adapt | Decide inside the store's write per course, never on an earlier read |
| 6. Typed results | Adapt | Contract codes mapped to `RemoteError` in one layer |
| 7. Browser-safe shared code | Take over | ESLint-proved; move a rule instead of copying it |
| 8. Settings and routes | Adapt | Few settings; one route table, thin handlers and RPC methods |
| 9. Client split | Adapt | API module, hook with request identity, small components, save state machine |
| 10. Locale | Take over | One namespace, feature prefixes, typed keys |
| 11. Logging without content | Take over | Check "on" first; never learner content |
| 12. Mirrored tests | Take over | Plus integration through real RPC and store |
| 13. Owners in documentation | Take over, small | Rules and one example, enforced by checks |
| 14. File sizes | Adapt | Lines per file from the measured start |
| 15. Commits, titles, template, changelog | Take over and adapt | Scopes from folders, titles checked, template matching the skill `pr`, changelog checked in Node; no company tracker or support branches |

**Avoid:** a feature policy in the entry point (RV-05); one constant for several identities and a rule written twice in the two halves (RV-27, RV-13, RV-24); a decision taken on a value read before the locked write (RV-11); one large component holding state, workflows and rendering.

## ESLint of the two projects

Gateway plugin at `3a956466` against DSH Learn at `origin/main`.

| Plugin or rule | Gateway | DSH Learn | Worth adding to DSH Learn |
| --- | --- | --- | --- |
| `typescript-eslint` | `recommendedTypeChecked` plus `no-explicit-any`, `no-non-null-assertion`, promise rules | `strictTypeChecked` | No: stricter already |
| `eslint-plugin-import-x` | `recommended`, `no-restricted-paths` zones (client, shared), `no-nodejs-modules` for browser code | none; `no-restricted-imports` patterns for the client | **Yes:** `no-restricted-paths` zones for feature and layer boundaries, `no-nodejs-modules` for shared code, as Task 61 decides |
| `eslint-plugin-sonarjs` | `cognitive-complexity` 20 | none; core `complexity` 10 | No: the stricter cyclomatic limit covers it |
| Core `max-lines` | none | none | **Yes:** per production file, from the measured maximum (pattern 14) |
| Core `eqeqeq` | `always` | none | **Yes:** cheap, no exceptions expected |
| `eslint-plugin-perfectionist` | sorted named imports and exports | `simple-import-sort` for imports and exports | No: same effect |
| `eslint-config-prettier` | last in the configuration | none | No: no stylistic rules are enabled that Prettier would fight |
| `eslint-plugin-n` | `recommended-module`, `no-unsupported-features/node-builtins` with the engine range, `hashbang` | `recommended-module`, `no-path-concat` | Check only: that the Node range is read from the root manifest after Task 45 moved the package |
| `eslint-plugin-jsdoc` | three checks | `recommended-typescript-error`, `require-jsdoc` for public code | No |
| `eslint-plugin-no-secrets` | tuned tolerance and ignores | default | No |
| `eslint-plugin-promise`, `eslint-plugin-regexp` | yes | yes | — |
| `eslint-plugin-react-hooks`, `eslint-plugin-no-unsanitized`, `@vitest/eslint-plugin` | none at this commit | yes | — |
| Cross-platform, TLS, raw HTML and browser-global bans | partly, in `no-restricted-globals` | yes, with a test that each ban fires | — |

`no-cycle` of `import-x` would also catch cycles between features, but it is expensive on a typed project of this size; the boundary zones prevent the cycles that matter. Task 61 decides.

## Limits

- The gateway plugin's provider architecture, review and audits were written for its own scale; the verdicts above are proposals for DSH Learn, decided by Task 61 together with the decisions of Tasks 02, 03, 04 and 45.
- Whether the native RPC generator accepts `@Remote` methods on more than one service class was not checked; Task 45 builds one service, and Task 61 must keep the RPC layer inside what the generator accepts.
- No code of DSH Learn beyond the skeleton and Task 45 exists; sizes and boundaries are set from what exists when Task 61 runs.
