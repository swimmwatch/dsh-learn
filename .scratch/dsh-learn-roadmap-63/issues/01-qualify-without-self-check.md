# 01: Qualify profiles without a local restriction self-check

**What to build:** An installed language earns readiness through its six controls. A ready profile stays ready on a Docker version change alone. The server and its client stop exchanging and persisting proof of Docker restrictions, while each container remains restricted and the release gate remains closed.

**Blocked by:** None (can start after plan approval; Task 56 is resolved).

**Status:** ready-for-agent

## Inputs

- [Task 63: Scope, states, contract and acceptance](../../dsh-learn-roadmap/issues/63-no-restriction-check-on-computers.md#L31-L77), and [Preparation decisions](../../dsh-learn-roadmap/issues/63-no-restriction-check-on-computers.md#L94-L102). [Spec: D1–D5, tests and scenario trace](../spec.md#L20-L50), PRD portions 23, 24, 26, 29 and 30.
- [Private transport and status types](../../../docs/contracts/exercises.md#L2515-L2564), [change types and status operation](../../../docs/contracts/exercises.md#L2634-L2684), [change operations and container](../../../docs/contracts/exercises.md#L2801-L2867), [outcome order](../../../docs/contracts/exercises.md#L2903-L2916), [errors and recovery](../../../docs/contracts/exercises.md#L2993-L3015), and [admission precedence](../../../docs/contracts/exercises.md#L1867-L1885).
- Start with [profile installation](../../../packages/learn/src/host/practice/service/runner/profile-state.ts#L14-L69), [Engine status](../../../packages/learn/src/host/practice/service/runner/engine-status.ts#L35-L62), [strict status decoding](../../../packages/learn/src/host/practice/service/runner/status-validation.ts#L43-L64), [change contract](../../../packages/learn/src/host/practice/service/runner/change-contract.ts#L1-L58), [state codec](../../../packages/learn/src/host/practice/service/runner/change-state-codec.ts#L35-L66), [recovery state](../../../packages/learn/src/host/practice/service/runner/restore-runner-state.ts#L8-L35), and [ordinary runner vs proof](../../../packages/learn/src/host/practice/service/runner/check-run.ts#L8-L50). Trace remaining proof-only callers from these owners, not unrelated implementation.
- [What to test](../../../AGENTS.md#L60-L68); [existing create expectations](../../../tests/host/practice/container-run.test.ts#L25-L69), [install/control cases](../../../tests/integration/practice/runner-install-profile.test.ts#L551-L669), and [native product case](../../../tests/integration/practice/runner-native-product.test.ts#L458-L520). Reuse typed status and recovery fixtures with substitutes.

## States and designs

Runtime: `downloading` → `control-runs`, then profile `ready` or `error`; retain `failed`/`stopped` and existing removal states. No panel screen IDs, design states, components or snapshot paths.

## Expected changed files

- Under [`runner/`](../../../packages/learn/src/host/practice/service/runner/): `profile-state.ts`, `verify-profile.ts`, `engine-status.ts`, `status-contract.ts`, `status-validation.ts`, `change-contract.ts`, `change-coordinator.ts`, `change-record.ts`, `change-state-codec.ts`, `pending-check-state.ts`, `restore-runner-state.ts`, and their direct client/dispatch/state wiring where it carries the removed shape.
- In the same directory: `check-run.ts`, `check-report.ts`, and direct Docker adapter/inspection links where proof-only and normal behavior share a seam. Remove unreferenced `first-proof-gate.ts`, `profile-proof.ts`, `proof-*.ts`, `boundary-fixture.ts`, `resource-fixture.ts` and related proof-only IPC/observation helpers. Do not infer removability from a name: preserve the ordinary report, control deadline, exact ownership and cleanup paths and their tests.
- Existing [runner integration tests](../../../tests/integration/practice/) for install, Engine status, recovery, typed status and IPC/dispatch (`runner-install-profile.test.ts`, `runner-engine-status.test.ts`, `runner-recovery.test.ts`, `runner-status-response.test.ts`, and affected fixtures); adapt `runner-native-product.test.ts` for the one later run. Remove `runner-verify.test.ts` and strictly proof-only cases. In [runner unit tests](../../../tests/host/practice/) update `runner-change-state.test.ts` and affected adapter fixtures, retain `container-run.test.ts` as the independent argument regression, and remove tests only of the deleted proof, such as `boundary-proof.test.ts`, `resource-proof.test.ts` and `proof-evidence.test.ts`.
- [Execution-server contract](../../../docs/contracts/exercises.md#сервер-выполнения): the internal transport/version note, status and change shapes and examples, `putChange` mapping, and server errors. Update the canonical wire contract in the same commit series as both peers; ticket 02 owns the higher-level usage and rules.

## Acceptance criteria

- [ ] With substituted Docker, first install goes from download directly to six expected controls, then `ready` with `verifiedAt`; an ordinary failed control uses the existing `error` path. No restriction probe is dispatched.
- [ ] Changing only the reported Docker version leaves the ready profile, `verifiedAt` and release gate unchanged and creates no change or container. Actual Engine unavailability follows the ordinary path. Keep ENV-34's existing requirements without adding a capability probe.
- [ ] The same typed route, both peers and canonical internal contract omit the two proof fields, `verify`, `verifying-isolation` and `isolation-not-verified`. Remove proof-only code/results and keep them out of the package. Old development state is rejected without overwriting bytes; remaining changes still stop and recover normally.
- [ ] Independent expected `create` arguments and limits cover all three base languages; missing options fail the project's tests, including any loss of the existing bounded Go behavior. Outcome precedence and exact owned cleanup remain covered, including a cleanup failure that does not change the outcome.
- [ ] The existing native integration is ready for one later run with one language, asserting six expected control outcomes, typed `ready` and exact owned cleanup. Preserve the normal checks; remove only assertions of the deleted proof. Run no real Docker in the ticket worktree.
