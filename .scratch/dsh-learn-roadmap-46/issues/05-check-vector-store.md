# 05: Prove the owned Qdrant server can store a trial point

**What to build:** Prove the authenticated, owned Qdrant can write, find and erase one trial point without reaching the learner's own server or course collections.

**Blocked by:** None (can start immediately). Use controlled process, credential and HTTP collaborators at the existing adapter seam.

**Status:** ready-for-agent

**Inputs:** [Spec D4/testing](../spec.md#L69-L74), [testing decisions](../spec.md#L94-L99); [Qdrant access and trial](../../../docs/contracts/creation-materials.md#L3401-L3415), [readiness/failures](../../../docs/contracts/creation-materials.md#L3465-L3474); [integration credentials](../../../docs/INTEGRATIONS.md#L31-L42).

**Screen and states:** No screen or board. `vector-store` `ready` only after live ownership/authentication and the isolated trial; failures carry a safe reason.

**Expected files:** `packages/learn/src/host/materials/service/vector-store.ts`, `packages/learn/src/host/materials/model/vector-store-config.ts`, `tests/host/materials/vector-store.test.ts`, `tests/integration/processing-vector-readiness.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-07/14/21; MAT-128/145 | Validate Learn's private config, authenticated call sequence, and readiness/error outcomes, not Qdrant itself; one ordinary real adapter path later. |

## Acceptance criteria

- [ ] Produce the exact owned launch configuration: loopback, owned data directory and private settings file, native credential ownership, telemetry off, no gRPC/CORS and a documented disk quota. Do not expose credentials or inherited settings.
- [ ] Require the owned child and `GET /collections` denying access without the key and accepting it with the key. Do not use `/readyz` to grant write access.
- [ ] Create/use only a dedicated trial collection, write/find/erase the trial point, and verify responses before reporting readiness. Controlled replies prove the sequence, including mismatched identity and disk/quota failure, without writes to course or foreign collections.
- [ ] Keep one ordinary real integration path for Learn's own trial on the exact pin, reporting platform and version only when eligible and authorized off the Worker; otherwise the required evidence is blocked.
