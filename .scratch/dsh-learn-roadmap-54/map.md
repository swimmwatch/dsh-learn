# Task 54: Storage implementation groups

Source: [specification](spec.md) and [Task 54](../dsh-learn-roadmap/issues/54-safe-storage.md). On 2026-12-25 UTC, Dot confirmed direct reading and automatic approval of the revised Task, specification, map, all 26 ticket documents and architecture at `95832cc9214ec2e87327acdc1e0238d87b19e767`. Revised Group 1 implementation and review are complete; the actual macOS/Windows matrix evidence remains pending in [26](issues/26-track-import-and-ci-gates.md). Preserve the failed dependency-only attempt locally. No later group has been started.

## Decided by Dot

- 2026-12-25 UTC — The original dependency-only ticket passed frozen install and archive checks but failed `pnpm run check`: Knip 5.88.1 attributes dependencies to the importing workspace and its ancestors (`dist/DependencyDeputy.js:131–152`), not to Learn from root archive tests. No implementation was committed or pushed. Keep the failed attempt and full logs local; do not retry that patch, suppress Knip, add a fake import or weaken checks. Verify the portable lock first; prepare its native gate/readiness without SQLite; then ship the exact native package, licence, archive test and first real lock-gated backend row together. Add schema dependencies only where a real schema first consumes them. At that first schema, extend the existing node project's discovery to cover `tests/host` if still missing, without changing coverage floors or CI framework. This corrects sequencing only; no specification, safety rule or acceptance criterion is relaxed.
- 2026-12-25 UTC — Group 2's integrated 07 used 300 changed lines in five files. With useful review regressions the combined 07 diff measured 323 lines in four files. Keep those tests and track the bounded correction separately in [27](issues/27-fix-private-store-review-regressions.md). No limit or coverage waiver. Group 2 stays open until 07 and 27 are verified; only the original reviewers recheck their findings. Dot reads this residual plan directly before code integration.

## Execution order

- **Decided by Dot, 2026-12-25 UTC:** Dot read the revised map and tickets 01 and 28 at `07c8e47642f013919aadc39f3ff4235372001d3a` and approved the split. Original 01 changed 200 lines in six files; the reviewed correction changed 139 lines in four files and needed a seventh file cumulatively. Tests, acceptance and limits are unchanged.

The decisions of 2026-12-25 at 08:26:57 UTC ([repository/service](spec.md#owner-decision-repository-and-service)) and 08:29:43 UTC ([transaction manager and adoption](spec.md#owner-decision-transaction-manager-and-adoption)) apply to this revision. They introduce no product operation. Groups 1–8 retain their order and the actual-use dependency sequence. Ticket 13 implements the read seam; 14 adds the bounded write-scope port and adapter with their first real service consumer, so no unused transaction code lands. Native composition follows in 11.

| Group | Tickets in parallel | Result at the end of the group |
| --- | --- | --- |
| 1 | [02](issues/02-lock-profile-database.md) | Real portable lock before any native SQLite dependency or row. |
| 2 | [07](issues/07-compose-private-store.md), [12](issues/12-validate-last-place.md); then targeted correction [27](issues/27-fix-private-store-review-regressions.md) | Resolved: native lock gate, profile isolation, readiness and first consuming schema. Targeted findings and the final shutdown regression were verified. |
| 3 | [01](issues/01-package-native-sqlite.md), [03](issues/03-validate-course-record.md); review correction [28](issues/28-fix-native-sqlite-activation.md) | Resolved: packed native backend behind its private gate and strict authoritative course record. Remount and alias regressions passed. |
| 4 | [04](issues/04-validate-plan-versions.md), [06](issues/06-validate-course-history-and-metadata.md); review correction [30](issues/30-fix-plan-and-history-invariants.md) | Resolved: strict plan, history and metadata validation, including first-plan and effective-change regressions. |
| After 4, before 5 | [29](issues/29-adapt-agent-guidance.md) | Resolved: reviewed agent guidance and source matrix. Dot directly verified the published guide; Group 5 is unpaused. |
| 5 | [05](issues/05-validate-published-lessons.md); review correction [31](issues/31-fix-published-lesson-invariants.md) | Resolved: strict lesson and composition records, including preparation identity and text provenance. |
| 6 | [32](issues/32-prove-portable-native-record-reopen.md), [08](issues/08-read-and-classify-records.md), [33](issues/33-classify-native-storage-open-failures.md) | Resolved: portable native reopen, typed record classification and safe opening diagnostics. Group review and targeted corrections complete; no production assembly. |
| 7 | [09](issues/09-fence-unknown-generations.md); review correction [34](issues/34-fix-generation-inventory-and-write-fence.md) | Resolved: safe generation initialization and write refusal, native SQLite fence evidence and live persisted-shape inventory. |
| 8 | [10](issues/10-write-confirmed-records.md), preservation slice [35](issues/35-preserve-unreadable-last-place.md), review correction [36](issues/36-fix-last-place-write-boundary.md) | Resolved: guarded single-record writes and last-place-only preservation with native acknowledgement and reopen evidence. |
| 9 | [13](issues/13-use-last-place-repository.md) | Resolved: internal last-place reads through a narrow repository, verified with a typed fake and native SQLite. |
| 10 | [14](issues/14-confirm-one-record-write-scope.md); review correction [37](issues/37-read-acknowledged-last-place.md) | Resolved: native acknowledged write scope, current reads after acknowledgement, cancellation and quarantine verified on temporary SQLite. |
| 11 | [15](issues/15-correlate-write-diagnostics.md) | Resolved: safe, correlated outcome diagnostics verified at the native write boundary. |
| 12 | [11](issues/11-wire-and-verify-packed-store.md), wiring slice [38](issues/38-wire-last-place-ports.md), diagnostics correction [39](issues/39-bound-storage-startup-diagnostics.md), ownership slices [40](issues/40-own-course-table-contracts.md) and [41](issues/41-compose-owned-course-inventory.md) | Resolved in step 5: native startup, both ports, table ownership and diagnostics verified; both original reviewers cleared their findings. Packed-product scenarios remain for step 6. |
| Final Task review | Proposed correction slices [42](issues/42-diagnose-existing-generation.md), [43](issues/43-type-dependent-storage-errors.md), [44](issues/44-report-required-version-on-read.md) and [45](issues/45-type-native-write-outcomes.md) | Keep step 5 open: three blocking findings. The local prototype passes, but must be split and each slice verified before integration. No step 6 or PR. |

Throughout the groups use only the existing native composition, temporary SQLite, Vitest, tooling and disposable-stand seams. No product test endpoint, model, UI, new framework or transport. Run applicable offline checks in step 5; execute the packed-product scenarios on the Task's isolated stand in step 6, not while implementing tickets. Earlier slices are verified independently and are not releases. Task 54 owns no screens, state IDs, components or snapshots. The [ticket limits](../../docs/agents/task-size.md#size) include tests: 40 KB document excerpts, 10 full code reads, 300 edited lines and 6 changed files; split before work if an estimate does not fit. Later tickets consume only the relevant contracts of their blockers, not their complete context.

## Acceptance trace

| Spec / Task acceptance | Tickets and evidence |
| --- | --- |
| 1 — Preserve foreign stores and distinguish unavailable routing | 01 (archive and real private row), 07 (Host lifecycle, reliable profile and 4-second wait), 11 (packed install/update/disable/re-enable/removal; compare both profiles and shared patch, effective routes and data; repeat with a shared override). |
| 2 — Durability and profile isolation | 03–06, 08–10 and 12 (record reads/writes), 11 (native package update, restart, workspace switch, distinct profiles and measured opens with final schemas). |
| 3 — Record isolation, write failures and service ports | 03–06 and 12 (strict schemas), 08 (classification and medium failures), 09–10 (fenced writes and preservation), 13–14 (fake ports, native adapters, cancellation and outcomes), 15 (safe correlation), 11 (wiring), 23 (trace evidence). |
| 4 — Generation fence | 09 (fresh/lower/higher/unreadable/missing cases, raw state unchanged where unsafe, inventory regression in `check`), 10 (fence enforced before writing). |
| 5 — Exclusive access | 02 (real process contention/crash release on three CI systems), 07 (lock gate/readiness, unload order and 5-second call-triggered retry), 01 (native SQLite row depends on that gate), 11 (two actual disposable DSH processes and uninterrupted foreign stores). |

Task 60 owns physical course files, multi-record publication, recovery and cleanup. This plan validates metadata, reports the fence and deletes nothing.

## Adaptation register

The owner's 2026-12-25 08:32:51 and 08:33:34 UTC corrections require one tracked owner per mechanism. Each link below leads to the result to verify and the immutable source sections. The two private source trees and the exact open PR head were checked for accessibility; design findings are attributed to Dot's direct source inspection. The pinned references substantiate the adaptation; implementation uses the ticket's bounded inputs and the installed DSH API, not full reference files or copied code.

The owner's 11:35 UTC correction adds [agent guidance and a source matrix](issues/29-adapt-agent-guidance.md) for every disposition below. Deferred mechanisms keep their existing owners and do not become runtime work in Task 54.

| Mechanism | Ticket | Disposition and evidence |
| --- | --- | --- |
| Native package and typed configuration | [01](issues/01-package-native-sqlite.md) | Task 54: pinned dependency, licence, locked config and packed native row; no unused dependency. |
| Exclusive process ownership | [02](issues/02-lock-profile-database.md) | Task 54: native guard before database open; real contention/crash release on three systems. |
| Startup checks and readiness | [07](issues/07-compose-private-store.md) | Task 54: fail-closed profile, missing route and separate wait/retry timing. |
| Typed storage outcomes | [08](issues/08-read-and-classify-records.md) | Task 54: classify missing, unreadable and unavailable without transport leakage. |
| Durable writes and unknown-state refusal | [10](issues/10-write-confirmed-records.md) | Task 54: acknowledgement, failed write evidence and separate preservation. |
| Strict record validation | [12](issues/12-validate-last-place.md) | Task 54: first real schema use and node-project discovery; 03–06 apply it to other record families. |
| Repository/service dependency direction | [13](issues/13-use-last-place-repository.md) | Task 54: typed repository and real feature adapter. |
| Transaction scope and cancellation | [14](issues/14-confirm-one-record-write-scope.md) | Task 54: one deciding record; abort, scope cleanup and unknown result. |
| Correlation and safe diagnostics | [15](issues/15-correlate-write-diagnostics.md) | Task 54: observable operation-local correlation without payloads. |
| Native composition and dependency injection | [11](issues/11-wire-and-verify-packed-store.md) | Task 54: both typed ports wired and verified through native composition and archive. |
| Feature events and after-commit dispatch | [16](issues/16-track-post-commit-events.md) | Native acknowledgement in 54; Task 05 owns delivery and each writer owns its invalidation. |
| Request/error adapter | [17](issues/17-track-request-error-adapters.md) | Deferred to real Gateway/operation owners, first Task 05 and Task 12. |
| Forms and DTO inputs | [18](issues/18-track-input-forms.md) | Deferred to each owning operation, first Task 05 and Task 12; storage records are not DTOs. |
| Filtering and listing | [19](issues/19-track-filtering-and-listing.md) | Deferred to Task 05: literal search, ordering, paging and unreadable rows. |
| Composable specification | [20](issues/20-track-specification-predicates.md) | Conditional: Task 05 and the next real reuse owner; no specification framework now. |
| Ordered publication and recovery | [21](issues/21-track-ordered-recovery.md) | Deferred unchanged to Task 60. |
| Worker/operation context | [22](issues/22-track-worker-operation-context.md) | Deferred to Task 17 for preparation life cycle and Task 60 for write queue/restart recovery. |
| Fake and real test traceability | [23](issues/23-track-test-traceability.md) | Evidence from 13–15 and 11; no duplicate implementation. |
| Unsupported infrastructure and transaction features | [24](issues/24-record-inapplicable-frameworks.md) | Not applicable: no copied frameworks or fake transaction capabilities. |
| Scoped resource lifecycle | [25](issues/25-track-resource-lifecycle.md) | Native evidence from 07 and 11, including partial startup and reverse release. |
| Import contracts and CI gates | [26](issues/26-track-import-and-ci-gates.md) | Existing tooling evidence from 01, 02, 11 and 12; no parallel CI framework. |
