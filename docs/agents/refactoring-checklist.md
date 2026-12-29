# Refactoring checklist

Every code rule of [AGENTS.md](../../AGENTS.md) as an item to check, with what a violation looks like. Items marked + were added from what was found in this code. The [refactoring after each milestone](refactoring.md) uses the whole list; the final review of every Task uses groups A to C for its changed files.

**Machine first.** Use matching machine evidence from the route's [Required checks](../../WORKFLOW.md#required-checks); leave aggregate and package gates to that route. Check review gaps at the smallest relevant seam. Read for what the machine evidence does not establish.

**One pass.** A subagent reads its area once and then answers all items. An answer is `clean` with the place or search that shows it, the numbers of its findings, or `n/a`.

**Disposition for milestone refactoring (Tasks 71–76).** Correct every confirmed finding, including minor findings in otherwise untouched files. Apply the [Choose and second-pass rules](refactoring.md#what-a-finding-is) for grouping, evidence gaps and reclassification. This rule controls execution, not what the pinned Survey items mean, and does not change ordinary Task review.

## A. Architecture

| # | Requirement | Violation |
| --- | --- | --- |
| 1 | Code stands where the [folder map](../ARCHITECTURE.md#folder-map-and-imports) puts it: feature first, then layer. Adapters call the workflow; the workflow knows its storage interface and the pure model | A rule in an adapter, in storage or in a component; a workflow that knows its transport; a generated file edited by hand |
| 2 | The entry points only compose | `index.ts` or `rpc.ts` decides, filters or waits for a feature |
| 3 | Orchestration, protocol policy, transformation, metadata, cache invalidation, transport and client save state have separate owners | One module does two of these |
| 4 | Layers and features meet only at their interface | A feature reaches past another's `index.ts`; a stored record, database handle, Cordis context or transport type leaves its layer |
| 5 | Low coupling, high cohesion. + One behaviour reads in one place, and a file has one reason to change | Following one flow opens many small files; a file has one importer and says nothing alone; a file of more than 400 lines with several responsibilities; a folder of more than 20 files; names such as `utils` or `bind` |

## B. DRY and YAGNI

| # | Requirement | Violation |
| --- | --- | --- |
| 6 | Every rule of the product is decided in one place | Status, threshold, order, limit or permission computed twice, also between panel, tools and RPC |
| 7 | Identities, routes, defaults, limits, codes and UI mappings have one narrow owner, and union types derive from it. Equal values with different meanings stay apart | A repeated literal; a union written by hand beside its list |
| 8 | + [Shared mechanisms](../ARCHITECTURE.md#shared-mechanisms) are used by all, and new ones are in that table | A write past the course queue; an own lock, retry, temporary file, error mapping or change event |
| 9 | + A small helper exists once | The same guard, decoder, promisified call or fixed result in two files |
| 10 | Existing code, the standard library, the DSH SDK and installed dependencies come before own code. Ours does only what they do not | Own lifecycle, dispatch, settings, transport or parsing that the SDK or a library offers |
| 43 | [Course material tools](task-description-template.md#course-material-tools) are prepared and called by the Session agent; review product records separately | Plugin installers, supervisors, runtime schemas or wrappers just to run material tools |
| 11 | An abstraction exists for demonstrated variation, lifecycle or responsibility | An interface, factory, option, generic or base class without a demonstrated need; inheritance for later |
| 12 | A dependency is used, maintained, licensed and worth its size; versions come from manifest and lockfile, contracts from public packages | Two libraries for one purpose; an import from an installed Harness or an internal path; a second lockfile |
| 13 | Nothing is dead | Branches, options, fields, fixtures and texts of behaviour that was removed or never used |
| 42 | [Pattern decisions](../../AGENTS.md#pattern-decisions): record exact file and line, applicable simpler options (unchanged or direct code, native DSH, shared mechanisms), net gain and costs. If proposing a pattern, name it and show how it addresses concrete harm from demonstrated variation, responsibility, coupling or a specific future change. Accept no pattern when evidence shows a simpler option suffices. For a proposed refactor, name existing or proposed tests at observable interfaces that prove preservation of affected contracts, stored records, messages, errors and write order | Repetition or an imagined future use offered as harm; a pattern chosen without comparing simpler options; a promise to test later; accepting an unsupported or rejecting a supported no-pattern choice |

## C. Objects, functions and names

| # | Requirement | Violation |
| --- | --- | --- |
| 14 | A cohesive object owns a workflow, its state, policy or lifecycle, and gets narrow typed collaborators | State shared by closures or passed around; a concrete class where a narrow interface would do; an object changed from outside |
| 15 | Mapping, filtering and transformation are small pure functions with immutable results. I/O and changing state stay outside | A calculation that reads a file, the clock or a store; a class without state |
| 16 | + Our interfaces have names, values that travel together are one value, and exports have users | `Parameters<…>[3]`, `ReturnType<…>['steps'][6]`, numbered steps; more than four parameters; an export with one user |
| 17 | [Expression readability](../../AGENTS.md#expression-readability): name meaningful intermediate results and multi-stage callbacks where names clarify their role; keep clear short work inline and preserve the selected value and evaluation boundaries | Retrieval and validation hidden in a decision; blanket extraction of clear guards or builders; coercion, repeated reads or work moved past a guard, cancellation check or callback; a new layer just to name a value |
| 18 | Explain an invariant, ordering or failure decision where code alone does not. Review truth and usefulness separately from [JSDoc presence](../LINTING.md#jsdoc-presence); simplify only when it clarifies responsibility and preserves behaviour | Prose that repeats names or types, tells history or names a Task; an unexplained non-obvious decision even below the lint threshold; a split made only to avoid the gate |
| 19 | One word per concept, the one of the [glossary](../../GLOSSARY.md), and the [naming forms](../ARCHITECTURE.md#code-rules-and-enforcement) | Two names for one thing; one name for two |

## D. Host, protocols and security

| # | Requirement | Violation |
| --- | --- | --- |
| 20 | HTTP status codes and protocol ranges are named | A bare `404` outside a test of bad input |
| 21 | Vendor, protocol, authentication, capabilities and billing are separate, from explicit metadata, as [Integration contracts](../INTEGRATIONS.md) say | A capability or protocol guessed from a model name |
| 22 | Host facilities are used at the smallest seam; native tools, history and settings stay as they are; extension points are documented and tested | An own settings page or route without authentication; a promise of something not built |
| 23 | Secrets live in the native credential service; answers show only that one exists. + Logs hold no key, learner content or foreign path | A value in a response, a log, an error or a test file |
| 24 | Optional services are resolved per request, paths go through the execution world, stored images stay readable later, streams and prepared calls stay direct | A service kept from start; a fallback to host paths |
| 25 | Windows, Linux and macOS behave alike | Reliance on letter case, permissions, signals or line endings that ESLint cannot see |

## E. Storage and operations

| # | Requirement | Violation |
| --- | --- | --- |
| 26 | Common storage owns lock and readiness, composition only wires, services get typed ports, configuration is checked before use. What is opened is released in reverse order, also after failure and cancellation | A raw handle in a service; a timer, listener, file or process without its release |
| 27 | Stored records are read strictly; unreadable and newer ones are kept. An unknown generation forbids cleanup, and a new table or record kind raises it | A default for a broken field; a cleanup without the fence |
| 28 | A change runs in the course queue, decides on the current state, reports success only after confirmation and keeps an unknown outcome unknown. Events follow the confirmation | A check before the queue; a retry after an unknown result; a late answer that changes something |
| 29 | Input types are separate from stored schemas and checked before the first read or write. Omitted, `null` and invalid differ where the contract says so | A record accepted as input; a check after a write; an own decoder that refuses surplus fields |
| 30 | Lists use allowed filters, a scope set by the service, one snapshot, a stable order and the canonical page | Filtering or ordering in the panel; two reads for one page |
| 31 | Errors are typed, name their field, keep their cause and are translated once, at the transport | An empty `catch` without its reason; a decision made from an error text |

## F. Panel

| # | Requirement | Violation |
| --- | --- | --- |
| 32 | Function components draw state and forward intent; hooks own requests and state; validation, saving and transitions have their own owner | A rule or a request inside a component |
| 33 | Native components and tokens of `DESIGN.md`. + One part per element, and one way to load, retry, show an error and an empty state | A colour or size as a literal; a second button, list or loader; a bundled copy of the host runtime |
| 34 | Texts come from the locale service, English and Russian with English as fallback; what the learner reads from server or chat is Russian, what developers read is English | A text in the code; a key without its translation |
| 35 | Light, dark, focus, disabled and error states work in the running panel | A state nobody has seen on the stand |

## G. Tests

| # | Requirement | Violation |
| --- | --- | --- |
| 36 | Name the owned file that would change on failure and the rule being tested. Keep one ordinary real path per adapter, from call to normal result; substitute for further adapter cases. Keep a real lifecycle or restart path if a substitute cannot prove the obligation ([What to test](../../AGENTS.md#what-to-test)) | Vendor-only coverage, no owned file, or no real witness for a contract that needs one |
| 37 | Use the smallest existing interface that exposes the behavior. Group tests by their source owner and assert independent expected results, with literals for wire values and text | Reading source text instead of exercising behavior, counting calls without an observable obligation, or deriving expectations from the implementation or substitute |
| 38 | Use typed fakes for services, temporary stores for storage and the composed plugin for adapters; credentials and HTTP are fake. + Test each rule at one level. When removing or merging a case, record why it covers nothing owned or name the surviving independent test for each owned obligation. Keep distinct boundary, failure and safety cases and keep uncertain cases | Duplicate coverage or copied fixtures; loss of a distinct witness; speed, a timeout or a quota used to justify lost coverage or a weaker gate |
| 43 | In milestone refactoring Tasks 71–76, inventory and [prune low-value tests](refactoring.md#prune-low-value-tests) across the whole authored suite. Keep or replace each unique owned requirement and verify surviving evidence independently | Vendor-only, duplicate or self-fulfilling tests kept without an owned obligation; a deletion without an exact case, reason and surviving proof where needed; lost coverage justified by speed, a timeout or a quota |

## H. Documents and rules

| # | Requirement | Violation |
| --- | --- | --- |
| 39 | The README, [Architecture](../ARCHITECTURE.md) and [Integration contracts](../INTEGRATIONS.md) describe the code of today and mark proposals | A named file, command or setting that does not exist |
| 40 | A finding is fixed, not silenced | A new `eslint-disable`, exclusion, skipped test or lower floor |
| 41 | + A rule that forces worse code is changed, and a finding that came back gets a lint rule, a test or a line in `AGENTS.md` | The same finding three times, or in two refactorings |
