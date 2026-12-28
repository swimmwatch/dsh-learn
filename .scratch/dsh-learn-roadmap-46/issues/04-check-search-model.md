# 04: Prove and time the pinned model's embedding readiness

**What to build:** Classify the owned llama.cpp model as usable only after its authenticated identity and actual vector response check; record the local `search-text` observation.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Seam:** Use a controlled launcher and HTTP transport, not 03's concrete runner.

**Inputs:** [Spec D4/testing](../spec.md#L69-L74), [testing decisions](../spec.md#L94-L99); [model process](../../../docs/contracts/creation-materials.md#L3237-L3260); [weight pin](../../../docs/contracts/local-search-installation-plan.md#L42-L50); [Task testing](../../dsh-learn-roadmap/issues/46-processing-environment.md#L163-L166).

**Screen and states:** No screen or board. `search-model` `ready` only after a real check; malformed, failed or mismatched responses remain not ready; measured `search-text` is separate from eligibility.

**Expected files:** `packages/learn/src/host/materials/service/search-model.ts`, `packages/learn/src/host/materials/model/search-model-readiness.ts`, `tests/host/materials/search-model.test.ts`, `tests/integration/processing-model-readiness.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-07/14/21; MAT-46/142/145 | Assert exact launch options, authenticated request and response shape through controlled launcher/HTTP; keep the one ordinary real adapter path for later authorized verification. |

## Acceptance criteria

- [ ] The launch description uses the pinned local weight, model alias, embedding mode, `--pooling last`, loopback, `--offline`, no Web UI and an owner-only key file, not a key in arguments. Record the owned threads, context size and idle setting without asserting unsupported compatibility.
- [ ] `GET /v1/models` must deny no key and identify the expected model with the key. `POST /v1/embeddings` sends the contracted input and requires the expected count/order and finite vectors of length 2,560. Reject wrong body, wrong model and authentication failure without declaring readiness.
- [ ] Measure eight 700-character texts as the existing `search-text` check using the owned request; assert independent response and timing inputs with controlled transport/clock, not vendor speed.
- [ ] The one ordinary real adapter path checks Learn's call on the exact pin and records version, platform and timing only when eligible and authorized in a disposable environment off the Worker; otherwise this required evidence is blocked, not replaced by a fixture pass.
