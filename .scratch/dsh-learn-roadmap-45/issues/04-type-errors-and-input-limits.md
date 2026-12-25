# 04: Expose the service and typed input failures

**What to build:** Let later adapters use one running `dshLearn` service and one public typed error contract; callers can distinguish all applicable input-limit violations without a store or product operation.

**Blocked by:** 03 — Build and verify the product archive with the native pipeline.

**Group:** 4 (parallel with 05; only product and its tooling tests).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshot paths: N/A.

**Budget:** 5 expected changed files, about 220 edited lines; at most 10 complete code reads and 40 KB of document inputs.

## Inputs

- [Spec](../spec.md#implementation-decisions) (35–37) and [testing](../spec.md#testing-decisions) (56–57); [Task call contract](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) (57–71) and [owner answer](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#owner-answers) (138).
- [Technical design §4](../../dsh-learn/technical-design.md#4-разделение-ответственности-и-взаимодействие): native RPC and common server logic. [Input checks](../../../docs/contracts/conventions.md#проверка-входа) (99–145), [RPC limit](../../../docs/contracts/conventions.md#технические-пределы) (172), [details](../../../docs/contracts/conventions.md#подробности-ошибок) (258–278, 323).
- Baseline `src/host/index.ts:1–7` (moved by 01), new public entry from 03; installed `dsh-typert-protocol/lib/types/index.d.ts:108`, `types.d.ts:84`, `remote-error.d.ts:12`; `dsh-api-gateway/src/index.ts:774–804`.

## Expected changes

- `packages/learn/src/host/index.ts`, `packages/learn/src/host/types.ts`, `packages/learn/src/host/input-limits.ts` (new), `tests/tooling/input-limits.test.ts` (new), `tests/integration/host-service.test.ts` (new, public Host `apply`/built entry).
- Do not edit the fixture, transport policy, shared build or manifest. Keep DSH Gateway wire validation before native admission as documented; denial is before invocation. DSH Learn's own checks preserve the application order. No product method calls the limit checker yet.

## Acceptance criteria

- [x] Host starts `dshLearn` with namespace `dsh-learn` without a store. It adds no product Remote method, policy, route or persistence.
- [x] The public type entry augments `RemoteErrorDetailsMap` with exactly the nine initial codes and specified details. No request or response types are exported from the package root.
- [x] Tests check multiple violations in one response (`path`, `reason`, `limit`), whitespace-only input, unmodified values and rejection above 4 MiB. No stand is started.

## Comments

- 2026-12-24 — Integrated `0baecd5` in the five ticket files. Built Host lifecycle and input checks passed offline. The request ceiling is inclusive at 4 MiB, measured as UTF-8 bytes of the serialized request after wire validation. Pinned Gateway source confirms wire validation before native admission and denial before dispatch. No stand, model call, product Remote method, policy, route or store was added.
- 2026-12-24 — Independent Standards and Spec reviews covered `379705c...e31893a`, including the documentation and installed Gateway contract. Neither found critical or major issues. `114c82c` corrected the README registration and verification notes, coverage wording, and the documented distinction between native admission and Learn's checks. The same reviewers checked only `e31893a..114c82c`; no findings remained.
- 2026-12-24 — Integrated `pnpm run check` passed (139 regular and 26 offline stand tests). `pnpm run check:package` printed `dsh-learn-0.0.0.tgz is complete`, exit 0. The archive has 11 files including the Host JavaScript and public declaration with the error map, without fixture or protocol files.
