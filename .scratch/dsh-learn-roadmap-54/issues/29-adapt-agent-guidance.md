# 29: Adapt programming and mechanism guidance for DSH Learn agents

**What to build:** Make the project agent guide tell agents which existing mechanism to use, when to use it and where its contract and evidence live. Add no code, runtime behavior, dependency, access or infrastructure.

**Blocked by:** Verified Group 4 and Dot's direct approval of this plan. Do not edit the guide or start Group 5 before approval. After approval, complete this ticket before Group 5 unless Dot explicitly queues it for another step.

**Status:** resolved

**Expected changes:** `AGENTS.md` and the trace matrix in this ticket. Add at most one focused section to an existing owning document only if trigger-based pointers cannot adequately carry the detail. Preserve the existing rules, feature-first TypeScript boundaries and native DSH SDK. Do not create a mechanism framework or another handbook.

**Budget:** At most 300 edited lines in six files, 40 KB of actual documented inputs and 10 full code reads. Measure cited excerpts before reading; use the owner's verified source findings below and the existing disposition links. Review current guide sections in bounded ranges rather than repeating the owner's whole-document reading.

## Source-to-rule matrix

Dot read the pinned template sections and verified that native Gateway's field handling differs from GPT Assistant Forms. The GPT Assistant links were verified at the pinned revision for the indicated ranges. The DSH destinations adapt behavior rather than importing another project's policy.

| Pinned source / heading | DSH Learn rule | Destination heading |
| --- | --- | --- |
| [General rules, 10–21](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/AGENTS.md#L10-L21) | Keep comments minimal and explain why. Use CodeGraph first for cross-file flows; use Context7 when needed and verify installed declarations. Follow [WORKFLOW](../../../WORKFLOW.md), [Contributing](../../../docs/CONTRIBUTING.md) and [Linting](../../../docs/LINTING.md) for permissions, commits, formatting, the 69-line production limit and complexity. No template routine-clarification or commit/push restriction; no mechanical compression or Python formatting exceptions. | [Architecture and programming style]; [Code navigation with CodeGraph](../../../AGENTS.md#code-navigation-with-codegraph) |
| [Expressions and object reuse, 23–89](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/AGENTS.md#L23-L89) | Name complex, reused or lifetime-sensitive expressions and multi-stage callbacks; keep short single-purpose expressions inline. Preserve evaluation count, order and lifetime. Keep state with its owner; reuse alone does not justify a singleton. | [Architecture and programming style] |
| [Reuse and dependencies, 103–129](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/AGENTS.md#L103-L129) | Try existing project behavior, standard library, native host SDK and present dependencies before the smallest new mechanism. Evaluate any new dependency against actual use, maintenance, adoption, licence and transitive size. Do not duplicate a mechanism or drop required correctness. See the register's package/configuration, import and CI rows. | [Architecture and programming style]; [Linting: Project adaptations](../../../docs/LINTING.md#project-adaptations) |
| [Local testing and debugging, 158–253](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/AGENTS.md#L158-L253) | Use owned fixtures and runs; preserve healthy infrastructure and persistent state. Keep complete permitted stdout and stderr separately, with actual exit status for first failures and reruns. Keep learner content, keys and external paths out of emitted diagnostics ([Architecture](../../../docs/ARCHITECTURE.md#code-rules-and-enforcement)). Exclude secrets, login URLs and other references prohibited by [WORKFLOW](../../../WORKFLOW.md) from commits and reports; retain the rest without truncation. Use safe correlated native diagnostics or the standard debugger on an owned process without weakening privileges. [Test stand](../../../docs/TEST-STAND.md) and WORKFLOW supersede template launch commands; preserve ordinary Playwright. No broad kill or restart. | [Storage and operation mechanisms]; [Test stand and running host](../../../AGENTS.md#test-stand-and-running-host) |
| [Backend rules, 255–299](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/AGENTS.md#L255-L299) | Keep pure behavior at its owner, thin adapters, typed constructor injection and storage-neutral service inputs. Use native repository/DAL boundary, trusted metadata, typed errors, verified config and partial/reverse cleanup; no raw DB bypass, auth bypass or production debug escape. Use typed fake ports for services, real temp store tests for repositories and native composition for adapters. Share meaningful fixtures without sharing the expected answers. Assert exact reason/code/path when the contract supplies them; trace requirements to Vitest cases, with the existing architecture linter for import rules, not source parsing in behavior tests or a new marker framework. Corroborate with pinned [imports] and [test traceability]. | [Storage and operation mechanisms]; [Folder map and imports](../../../docs/ARCHITECTURE.md#folder-map-and-imports) |
| [Forms and validation, 300–319](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/AGENTS.md#L300-L319) | Validate service inputs before repository calls or writes; declarative field and cross-field checks, normalization once where allowed, no coercion of strict records. Distinguish missing, null and invalid; preserve omitted values and follow the operation's unknown-field contract. Report required machine-readable field/nonfield diagnostics with nested paths; typed service context for async dependencies, no `any` or business logic in the router. Separate input DTOs from persisted schemas. First real inputs: roadmap Tasks 05/12, not Task 54. Corroborate with pinned [forms]. | [Storage and operation mechanisms] |
| [Listing, filtering and paging, 321–329](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/AGENTS.md#L321-L329) | Use typed allowlisted input, service-owned scope and filtering semantics, lawful repository snapshot, stable ordering/tie-breaker and canonical envelope. No ad hoc query strings or duplicate implementation. Task 05 uses DSH's in-memory snapshot contract, not the template SQL paging design. | [Storage and operation mechanisms] |

[forms]: https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/forms.md#L5-L10
[imports]: https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/imports.md#L18-L19
[test traceability]: https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/test-traceability.md#L1-L5
[Architecture and programming style]: ../../../AGENTS.md#architecture-and-programming-style
[Storage and operation mechanisms]: ../../../AGENTS.md#storage-and-operation-mechanisms

### Corroboration and limits

- [Ownership and execution, 5–10][forms]: GPT Assistant rejects unknown transport fields; DSH Gateway silently drops them before the handler. Keep native transport decoding. [DSH conventions](../../../docs/contracts/conventions.md), lines 99–104, distinguish `gateway/input-invalid` (string `limit`) from `dsh-learn/invalid-input` (numeric `limit: 0`). Persisted records remain strict and are not DTOs.
- [Import contracts, 18–19][imports]: supports inward dependencies and pure typed predicates, not a copied folder tree. [Folder map and imports](../../../docs/ARCHITECTURE.md#folder-map-and-imports) owns feature-first TypeScript.
- [Test traceability, 1–5][test traceability]: map the existing criterion to a named case and distinguish partial coverage from an actual test run. Keep existing identifiers; do not introduce new marker syntax.

## Mechanism-to-owner trace

For trigger-specific instructions, use [Storage and operation mechanisms]. Each row follows the [adaptation register](../map.md#adaptation-register); its ticket owns the disposition and pinned source ranges. The generation fence also maps the explicit [Task 54 acceptance criterion](../../dsh-learn-roadmap/issues/54-safe-storage.md#acceptance-criteria).

| Mechanism | Trigger | Disposition and evidence owner |
| --- | --- | --- |
| Native package and typed configuration | Add or change a native dependency or store config | Task 54 [01](01-package-native-sqlite.md): locked dependency/config, licence and packed activation evidence; only dependencies in use. |
| Exclusive process ownership | Open a profile database | Task 54 [02](02-lock-profile-database.md): take the native guard before open; contention and crash-release evidence per OS. |
| Startup checks and readiness | Compose a store or wait for availability | Task 54 [07](07-compose-private-store.md): fail closed per profile, absent route on failure, separate wait/retry timing. |
| Typed storage outcomes | Read through the repository | Task 54 [08](08-read-and-classify-records.md): classify missing, unreadable and unavailable without transport leakage. |
| Generation fence | Clean up or add a table, record kind or preservation reason | Task 54 [09](09-fence-unknown-generations.md): refuse cleanup and stamping on unknown generation; bump the generation and keep the check. |
| Durable writes and unknown-state refusal | Dispatch a durable write or see an uncertain result | Task 54 [10](10-write-confirmed-records.md): require acknowledgement; preserve failed or uncertain evidence and refuse blind retry. |
| Strict record validation | Read or introduce a persisted record type | Task 54 [12](12-validate-last-place.md) validates last place without coercion; [03](03-validate-course-record.md), [04](04-validate-plan-versions.md), [05](05-validate-published-lessons.md) and [06](06-validate-course-history-and-metadata.md) own other record families. |
| Repository/service dependency direction | Add service logic that reads or writes state | Task 54 [13](13-use-last-place-repository.md): typed port to the feature adapter; storage-neutral service inputs. |
| Transaction scope and cancellation | Add a confirmed operation with a deciding write | Task 54 [14](14-confirm-one-record-write-scope.md): one record, pre-dispatch cancellation, scope cleanup and unknown result. |
| Correlation and safe diagnostics | Diagnose a write or an unknown outcome | Task 54 [15](15-correlate-write-diagnostics.md): operation-local correlation and outcome, no payloads or paths. |
| Native composition and dependency injection | Wire a service port or pack a host adapter | Task 54 [11](11-wire-and-verify-packed-store.md): typed ports and native composition/packed evidence. |
| Feature events and after-commit dispatch | Notify a reader after a confirmed write | [16](16-track-post-commit-events.md): Task 54 provides acknowledgement; Task 05 owns delivery, each writer owns its invalidation, and roadmap Task 12 last-place writes emit no event. |
| Request/error adapter | Expose a real Gateway operation | [17](17-track-request-error-adapters.md): deferred to operation owners, first roadmap Tasks 05/12; transport errors stay separate from typed operation errors. |
| Forms and DTO inputs | Validate a real operation's decoded input | [18](18-track-input-forms.md): deferred to operation owners, first roadmap Tasks 05/12; persisted schemas stay separate. |
| Filtering and listing | Add literal search or paging | [19](19-track-filtering-and-listing.md): Task 05 owns snapshot ordering, paging and unreadable rows. |
| Composable specification | Find a second real use of an existing filter rule | [20](20-track-specification-predicates.md): Task 05 and the next actual owner may compose typed predicates; no framework now. |
| Ordered publication and recovery | Coordinate records, files or restart recovery | [21](21-track-ordered-recovery.md): deferred unchanged to Task 60; no emulated multi-record rollback. |
| Worker/operation context | Prepare work or own a queue across lifecycle events | [22](22-track-worker-operation-context.md): Task 17 owns preparation; Task 60 owns the write queue and restart recovery. |
| Fake and real test traceability | Add or change a requirement's regression evidence | [23](23-track-test-traceability.md): use cases from 13–15 and 11; no duplicate implementation or marker. |
| Unsupported infrastructure and transaction features | Encounter a template-only tool or transaction feature | [24](24-record-inapplicable-frameworks.md): Python, SQLAlchemy, Alembic, TaskIQ, Pydantic, pytest, GitLab commands and positional formatting do not fit the DSH SDK, TypeScript or the existing workflow; no fake transactions, copied tools or dependencies. |
| Scoped resource lifecycle | Acquire resources in composition or unwind partial startup | [25](25-track-resource-lifecycle.md): native evidence from 07 and 11, including reverse release. |
| Import contracts and CI gates | Change import direction, package or CI checks | [26](26-track-import-and-ci-gates.md): use current tooling; evidence from 01, 02, 11 and 12; no parallel CI framework. |

## Existing test trace

[Vitest configuration](../../../vitest.config.ts), lines 5–22, owns coverage thresholds and discovery. `node` discovers tooling, integration and host `.test.ts` cases; `client` discovers `.test.tsx` in jsdom; `stand` discovers its own `.test.ts` cases. No requirement marker is configured. Link each acceptance condition to the actual file and named case; state the boundary it checks and distinguish it from packed, native or platform evidence it cannot provide.

| Requirement | Named case | Boundary |
| --- | --- | --- |
| Startup failure settles readiness ([07](07-compose-private-store.md)) | [Integration: `a known opening failure settles concurrent callers without a route timeout`](../../../tests/integration/store-readiness.test.ts) | Readiness callers observe failure without waiting for route timeout; not packed native activation or a per-OS process lock result. |
| Reject mismatched persisted identity ([12](12-validate-last-place.md)) | [Host: `rejects a last place stored under a different course key`](../../../tests/host/reading/last-place-record.test.ts) | Strict record parser; not Gateway behavior or a repository write result. |

## Acceptance criteria

- [x] Each matrix row names the exact source heading, immutable link with line range, DSH rule/disposition and destination heading. Record verification of the cited GPT Assistant sections and other reference sections actually used; do not copy private text wholesale. No row in the adaptation register is omitted: map each to an explicit trigger and current or deferred owner, or to an inapplicable disposition with reason.
- [x] The guide has trigger-based pointers to [Architecture](../../../docs/ARCHITECTURE.md), [Linting](../../../docs/LINTING.md), [Integrations](../../../docs/INTEGRATIONS.md) and the [actual adaptation register](../map.md#adaptation-register). Verify the listed tests and trace conventions against actual Vitest configuration and examples; where unsupported, document the existing requirement-to-case mapping rather than adding a marker.
- [x] Check the resulting guide against current WORKFLOW and project rules for duplication and contradiction. Check links/anchors, Markdown and `git diff --check`; review the final diff to confirm there are no code, configuration, tooling, dependency or permission changes. Do not run a stand or invent application checks for documentation.

## Comments

- 2026-12-25 11:35 UTC — Owner requested documentation adaptation after Group 4. Dot directly read the complete pinned template and DSH Learn guide at `c28ebaf7fa48a5c8fc51e75954d7150260ee1f00`. This ticket proposes the adaptation for direct approval; it does not change the guide or the progress denominator.
- **Decided by Dot, 2026-12-25 UTC:** Dot directly approved the documentation-only plan and exact diff at `2fe67b35680a64691ac521e4bf211d1f513e1b96`. All original acceptance retained. Group 5 waits for direct reading of the final guide.
- 2026-12-25 UTC — Implemented in `9e90650a5aef8384552ef77e23b80cb457c3ea27`, with review fixes in `04fd282505d119fe8f342f1dad6c16309601d096`. The original reviewers rechecked only the corrections; no findings remain. Markdown, local links and anchors, diff checks and full message lint passed. No runtime, tooling, dependency or permission changes; no stand or Group 5.
- **Decided by Dot:** Directly verified the complete published guide, resolved ticket and source/owner matrix, Task acceptance and map at `79701d9e51447af10bedd0961f7a08ebbbd804dc`. Accepted the documentation and authorized Group 5 only. Progress at acceptance: 11 of 19 tickets resolved.
