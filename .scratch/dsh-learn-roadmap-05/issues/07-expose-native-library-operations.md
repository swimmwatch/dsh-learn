# 07: Expose both library operations in the native archive

**What to build:** From the installed product archive, the generated Client can reach the same authenticated DSH Learn service for a real list page and a real change subscription, with typed errors where our operation rejects the input or the store is unavailable.

**Blocked by:** [04 — canonical page](04-query-canonical-page.md), [05 — diagnostic wait](05-derive-diagnostic-wait.md), [06 — confirmed invalidations](06-replay-confirmed-invalidations.md).

**Group:** 3

**Status:** ready-for-agent

## Inputs

- [Spec D1–D2/D7/D10 and tests](../spec.md#implementation-decisions) (48–50, 60, 66–74, 81–83); [list errors](../../../docs/contracts/reading.md#listcourses) (186–198), [watch input/errors](../../../docs/contracts/reading.md#watchchanges) (23–57), [input and access](../../../docs/contracts/conventions.md#проверка-входа) (99–124, 177–192); Task 54 [17](../../dsh-learn-roadmap-54/issues/17-track-request-error-adapters.md#dsh-learn-adaptation) and [18](../../dsh-learn-roadmap-54/issues/18-track-input-forms.md#dsh-learn-adaptation) (13–19 each). LIB-25–28, owner-only RPC, no additional access policy.
- [RPC build](../../../docs/RPC-BUILD.md#grow-the-fixture-not-the-product-archive) (7–16, 20–28), [Task 45](../../dsh-learn-roadmap/issues/45-package-rpc-storage.md#comments) (158–161), [Host RPC](../../../packages/learn/src/host/rpc.ts) (6–23 plus 02), [type declarations](../../../packages/learn/src/host/types.ts) (4–20, 53–67 plus 04), [manifest](../../../packages/learn/package.json) (12–47), [build](../../../scripts/build.ts) (56–87), [archive verification](../../../tests/tooling/package.test.ts) (187–241, 402–426), and 04–06 handoff interfaces. Installed Gateway `0.3.0-rc.4`, `README.md:39,58–66,91–93`.

**Design:** None; wire and package use the `LIB-LIST` and `LIB-ERROR` contract. 08 owns the actual Client registration lifecycle.

**Expected changes:** `packages/learn/src/host/{index.ts,rpc.ts,types.ts}`, `packages/learn/package.json`, existing product archive contract, `tests/integration/library/native-rpc.test.ts` and the closest RPC build/package documentation where needed. Read the actual packing validator before changing it; touch it only if its existing allowlist needs both generated exports. No checked-in generated files. Forecast: about 23 KB docs, 8 code inputs, about 300–340 changed lines in 6–7 files across one archive/transport boundary.

**Test seam:** One ordinary native composition integration invokes both actual generated operations; reuse the build/pack seam for surface and exclusion checks, and use typed substitutes for our error mapping. Task 45 already tested native malformed shape and physical reconnect. No new custom Client transport or stand matrix.

## Acceptance criteria

- [ ] The existing native Gateway service exposes `listCourses` and `watchChanges`, and the ordinary generated Client receives a canonical real page and the normal stream opening via the real Host composition. The existing same-process authoring and sign functions are not Remote methods.
- [ ] A verified adapter mapping keeps native `gateway/input-invalid` (e.g. string limit or unknown enum) distinct from our typed `dsh-learn/invalid-input` (e.g. zero limit with the `limit` issue, or a semantic cursor violation); unopened list store maps to `dsh-learn/storage-unavailable`. Do not add a competing decoder or recast silently dropped surplus fields.
- [ ] The built archive declares usable `./typert`, `./remote` and referenced public type/declaration targets for these two methods. Exclude fixture code, sample data and private protocol build inputs, and retain valid Host/package layout and owner access. Existing build and pack gates validate actual output, not stale generated files.
