# 04: Prove and time the pinned model's embedding readiness

**What to build:** Classify the owned llama.cpp model as usable only after its authenticated identity and actual vector response check; record the local `search-text` observation.

**Blocked by:** None (can start immediately).

**Status:** superseded

**Seam:** Use a controlled launcher and HTTP transport, not 03's concrete runner.

**Inputs:** [Spec D4/testing](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L69-L74), [testing decisions](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L94-L99); [model process](../../../docs/contracts/creation-materials.md#L3237-L3260); [weight pin](../../../docs/contracts/local-search-installation-plan.md#L42-L50); [Task testing](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap/issues/46-processing-environment.md#L163-L166).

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

## Comments

- 2026-12-28 — Group 1: Spec S03 closed on targeted recheck. Controlled results do not replace
  real exact-pin adapter evidence, which remains blocked pending an eligible pair and an
  authorized compatible disposable environment off the Worker.

### Ticket self-check

[`search-model.ts`](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/packages/learn/src/host/materials/service/search-model.ts) owns the launch description and the authenticated HTTP exchange. [`search-model-readiness.ts`](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/packages/learn/src/host/materials/model/search-model-readiness.ts) owns the control input, proof validation and timing conversion. The installer supplies the verified artifact paths; authorized composition supplies an owner-only key file and direct loopback transport. Ticket 03 owns process isolation, free-port selection, ownership evidence and lifetime. This adapter does not read ambient settings or launch a process. Only the exact artifact check below can qualify the real pair.

| Rule | Code | Test |
| --- | --- | --- |
| D4, MENV-14/21, MAT-145, model process and weight pin: no ambient proxy or vendor settings; bind the owned loopback port, load only the verified local weight, disable Web UI and use offline mode; pass an owner-only key file path, not its contents. | `describeSearchModelLaunch`; closed environment and key file permissions are caller preconditions. | `uses the installed weight and private key file with explicit CPU and offline settings`; `uses the controlled launcher's private authenticator over loopback HTTP` (fixture only). |
| MAT-46/142, model process: owned CPU launch, 4 threads, 4,096 context tokens, and 600 seconds before model sleep, not evidence of minimum requirements or platform support. | `describeSearchModelLaunch`, `MODEL_ALIAS` (`SearchModel.modelName`); no eligibility logic. | `uses the installed weight and private key file with explicit CPU and offline settings`. |
| D4, MENV-07/14/21: live bound ownership before sending any HTTP request and after the batch. No public health proof; no off-loopback request or redirect. | `requireOwned`, `checkSearchModelReadiness`, `probeIdentity`, `checkControlBatch`. | `fails closed when proof of ownership is lost after … requests`; `does not attempt HTTP for invalid port …`; `refuses a host other than the owned numeric loopback address`; controlled loopback HTTP test (redirect is not followed). |
| Model process, MENV-07: verify `401` without a key, then `200` with the exact Bearer key and the expected single model alias. A loading, unauthenticated, malformed or foreign response cannot run inference. | `probeIdentity`, `checkSearchModelIdentity`. | `proves model identity before the authenticated control batch and measures seconds per text`; `does not send credentials after …`; `stops before embedding on …`; `refuses to contact the endpoint without an owned key`. |
| MENV-07, MAT-142, model process: require a successful authenticated `/v1/embeddings` response from the same model with exactly one full finite float vector of length 2,560 at each corresponding index. Failed, malformed, missing, duplicated, reordered or mismatched data stay unavailable. | `checkControlBatch`, `checkSearchModelVectors`. | `rejects embeddings with …`; `rejects an infinity parsed from a syntactically valid JSON number`; `does not publish speed or readiness when the embedding reply is …`. |
| D4, MAT-46, model process L3260 and `ProcessingSpeed`: independently time only the authenticated exchange for eight synthetic 700-character fragments (`encoding_format: 'float'`); report seconds per text, not vendor timings, and no fabricated reading on a bad clock. | `searchModelControlTexts`, `checkControlBatch`, `searchModelSpeed`. | `proves model identity before the authenticated control batch and measures seconds per text`; controlled loopback HTTP test (ignores vendor metadata); `discards the unusable observation from …`. |
| D4 and spec testing: cancel without making later requests or publishing late evidence, and report only safe reason codes, never vendor bodies, addresses, vectors, credential values or thrown causes. | `requireOwned`, `checkSearchModelReadiness`, `checkControlBatch`. | `late cancellation after a valid vector reply cannot publish readiness or leak its cause`; `a transport rejection returns only the static reason`. |
| Spec testing L99, Task testing L165–L166 and the ordinary real adapter criterion: same call against the exact `b13683` + verified Qwen weight with observed platform, version, vector result and timing in an approved disposable off-Worker environment. | `describeSearchModelLaunch` and `checkSearchModelReadiness` are the ordinary composition path; no live-test auto-run or vendor-only probe. | **BLOCKED**: [pin inventory and route decision](../../../docs/contracts/local-search-installation-plan.md#выбор-маршрута-пары) establish no eligible pair, and no compatible approved off-Worker environment is available. The integration fixture proves only Learn's call; no vendor binary or model ran. |

CLI and authenticator details were checked against the exact [b13683 manual](https://github.com/ggml-org/llama.cpp/blob/b13683/tools/server/README.md) and [listener source](https://github.com/ggml-org/llama.cpp/blob/b13683/tools/server/server-http.cpp). These are contract sources, not runtime evidence.

### Group 1 review corrections

| Rule / finding | Code | Controlled regression |
| --- | --- | --- |
| D4 `/v1/models` proof; S03 model adapter | `probeIdentity` classifies only the pinned anonymous `503` with the exact loading envelope as `loading`, after confirming ownership again. The runner owns retry and deadline. Anonymous `401`, the authenticated exact model listing and the control embeddings are still required; no retry of authentication, arbitrary HTTP failures or inference. | `recognizes the pinned pre-authentication loading reply without sending a key or a batch`; `does not send credentials after an undocumented service failure`; `proves model identity before the authenticated control batch and measures seconds per text`. |

The exact [instance startup source](https://github.com/ggml-org/llama.cpp/blob/b13683/tools/server/server.cpp) starts HTTP before `load_model` and sets `is_ready` afterward. The [HTTP middleware](https://github.com/ggml-org/llama.cpp/blob/b13683/tools/server/server-http.cpp) checks `is_ready` before the API key. Live evidence remains blocked as above; only controlled replies were used.
