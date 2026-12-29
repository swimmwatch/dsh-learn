# 05: Prove the owned Qdrant server can store a trial point

**What to build:** Prove the authenticated, owned Qdrant can write, find and erase one trial point without reaching the learner's own server or course collections.

**Blocked by:** None (can start immediately). Use controlled process, credential and HTTP collaborators at the existing adapter seam.

**Status:** superseded

**Inputs:** [Spec D4/testing](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L69-L74), [testing decisions](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L94-L99); [Qdrant access and trial](../../../docs/contracts/creation-materials.md#L3401-L3415), [readiness/failures](../../../docs/contracts/creation-materials.md#L3465-L3474); [integration credentials](../../../docs/INTEGRATIONS.md#L31-L42).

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

## Comments

- 2026-12-28 — Group 1: No blocking finding. The deferred endpoint minor and the blocked
  exact-pin real adapter evidence are unchanged; controlled Qdrant tests were not a real run.

### Implementer self-check

| Rule | Code | Test or evidence |
| --- | --- | --- |
| D4, MENV-14/21, MAT-128/145, 3405–3413: native loopback, owned paths, no gRPC/CORS or external snapshots, telemetry off, no inherited settings | `describeVectorStoreConfig`; `prepareVectorStoreLaunch` uses the caller's qualified private working directory and port. Ticket 03 owns the closed `env`, including `QDRANT__TELEMETRY_DISABLED=true`, private directory qualification and lifecycle. | `prepares only the private owned Qdrant settings for the assigned loopback port`; `rejects invalid launch facts without touching credentials or settings`. The process environment is tested by ticket 03, not inferred from the config overlay. |
| D4, 3412: enforce an explicit disk usage threshold, not a byte quota | `MAX_DISK_USAGE_PERCENT`: 90% of the filesystem hosting the owned data. Qdrant seeds it on first start and retains it in that owned store; 05 does not rewrite it or change other stores. | Launch settings assert `quotas.enabled: true` and `max_disk_usage_percent: 90`; failure test maps 507 and ENOSPC-form 500. |
| 3408, Integrations 31–42: the only credential is Learn's native scoped record, generated only if absent, never an argument, environment default, status value or diagnostic | `CREDENTIAL_RECORD`, `loadOwnedKey`, `prepareVectorStoreLaunch`, `writeOwnedSettings`, `failureResult`; POSIX file created with 0600 and atomically published, other platforms depend on the qualified private parent. | `creates a Qdrant key only when the owned native record is absent`; `preserves a malformed occupied native record and never stages it`; `never probes with a missing or unreadable credential`; `writes the runtime settings through the private native file path, not through arguments`; private settings write failure and credential admission cancellation. |
| D4, 3409, 3465: owned live endpoint, unauthenticated GET 401 then authenticated GET 200 with a valid list; no public health, redirects, foreign calls or unsafe cleanup | `checkVectorStoreReadiness`, `checkedResult`, `directHttp`: caller re-proves listener identity before every HTTP call and before ready; requests use literal loopback without the global proxy agent. | `refuses a child identity mismatch`; `never sends the key to a port that accepts the unauthenticated request`; rejected credentials, invalid endpoint, malformed lists, redirect/large-reply refusals and late cancellation. |
| MENV-07, MAT-128, 3415, 3465: create or reuse only the dedicated collection, verify completed write, exact find, completed delete and absence before ready | `runTrial`; only `dsh_learn_trial` and synthetic point 1 are addressed, never course collection paths; if interrupted, the next ownership-proved check overwrites only that synthetic point. | `uses direct loopback HTTP for the owned authenticated write, query and verified deletion`; `requires an acknowledged collection and completed point update`; `requires the exact found point and confirmed empty readback`. The existing-collection controls do not re-create it. |
| 3465–3474: auth, unavailable/damaged runtime, wrong or malformed trial result, and disk failures cannot count as ready or expose bodies | `checkedResult`, `failureResult`, `runTrial`: stop on non-200 or unverified response; no fallback or repair dispatch. Course search/rebuild/delete and damaged-directory recovery stay with their owning tickets. | `maps a rejected point write to a safe storage failure`; auth refusal, remote server failure, malformed/oversized replies, unacknowledged writes, wrong point and still-present point controls. |
| D4 and testing 94–99, parent Testing 161–167, acceptance 4: controlled tests do not count as real Qdrant readiness | The same `checkVectorStoreReadiness` direct HTTP path is available for the ordinary pinned run after authorization. No vendor or model check, new live gate, or platform support claim. | **BLOCKED**: no established eligible pair and no authorized compatible disposable environment off the Worker. Only controlled loopback HTTP and temporary settings ran here; no Qdrant binary, actual vendor version or platform readiness observed. |

Wire and settings provenance: Qdrant [`v1.21.0` config](https://github.com/qdrant/qdrant/blob/v1.21.0/config/config.yaml), [overlay loading](https://github.com/qdrant/qdrant/blob/v1.21.0/src/settings.rs), [REST authentication](https://github.com/qdrant/qdrant/blob/v1.21.0/src/actix/auth.rs), [query route](https://github.com/qdrant/qdrant/blob/v1.21.0/src/actix/api/query_api.rs) and [collection creation/alias enforcement](https://github.com/qdrant/qdrant/blob/v1.21.0/lib/storage/src/content_manager/toc/create_collection.rs); native credential contract checked in the installed 0.3.0-rc.4 `dsh-credentials` declarations. No current credential values were read.

Group 1 review: ST03–05-ENDPOINT deferred. No production container route is approved; the native Qdrant description stays loopback-only. A later authorized container composition must pass the runner's container-side bind and map the private settings/data mounts together, without relaxing the published host loopback. Endpoint helper duplication is unchanged; no live Qdrant run was authorized or attempted.
