# 06: Connect the owned reads to native DSH

**What to build:** Make the published text and pinned source reads available from the registered Host, and give the admitted owner the actual course-file response over native HTTP.

**Blocked by:** 01, 03, 04, 05 (which requires 02).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D1–D4 and D7](../spec.md#L52-L58), [normal adapter checks](../spec.md#L60-L63), [Host import/adapter boundaries](../../../docs/ARCHITECTURE.md#L64-L90), [RPC build and package](../../../docs/RPC-BUILD.md#L5-L16) and [native test boundary](../../../docs/RPC-BUILD.md#L43-L49).
- [Current Host composition](../../../packages/learn/src/host/index.ts#L33-L122), [typed program adapter](../../../packages/learn/src/host/rpc.ts#L80-L125), [publication inventory](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts#L13-L37), [native RPC fixture](../../../tests/integration/library/native-rpc.test.ts#L68-L142) and [temporary native store](../../../tests/integration/fixtures/native-store.ts#L12-L49). Native file registration evidence is in [Preparation](../../dsh-learn-roadmap/issues/08-text-step.md#L168-L169); recheck the installed public route and Peer declarations for the matching SDK.
- Bind the same verified file/metadata ownership, published-history evidence and ready-profile lifetime to step, source and file workflows, including disposal during body reads. Bind the 05 source readers into the existing preservation/ownership inventory rather than introducing a second cleanup authority. Use the same `dshLearn` service and `dsh-learn/types` entry; one canonical wire declaration per contract. No direct file store or RPC loopback from HTTP. Resolve shared planned changes in this ticket only.

## Screens and snapshot paths

None built; this is the native boundary the Client consumes.

## Expected changes

Edit `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts`, `packages/learn/src/host/types.ts`, `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/authoring/storage/publication-inventory.ts`, and `tests/integration/library/native-rpc.test.ts`; add `tests/integration/reading/native-course-file-http.test.ts`. Conditional only if required by actual SDK/archives: `packages/learn/package.json`, `packages/learn/cordis.patch.yml` and the existing lockfile if a documented dependency entry changes. Do not mount a second WebServer or hand-edit generated files. Estimate: ~30–38 KB input, ~10 code references, ~330–380 changed lines; seven core files are one coordinated composition change.

## Acceptance criteria

- [ ] The actual mounted readiness/profile scope binds 01/02/03/04/05, including source ownership facts for the existing recovery checks, without moving feature decisions into `apply`, bypassing the store fence, adding a write, or replacing 07/13 projection owners.
- [ ] `getStep` and `getSource` are registered on the existing generated typed RPC with public request/response declarations, typed error paths/codes and no server-only fields; one normal composed flow verifies both and the generated/package checks retain prior methods.
- [ ] One ordinary authenticated native GET/HEAD prefix resource with a disposer serves the file through the owned handler/stream. Use one real normal authorized HTTP response to assert our fixture bytes and required headers (not an in-process `readResource` substitute, and not a carrier proof matrix). 03/04 already own all failure permutations through substitutes/temporary storage.
- [ ] No stand-only production hook, redundant host service, test gate waiver or PDF CSP exception. If native manifest/entry wiring changes, hand off the activation check to the existing later workflow gate.
