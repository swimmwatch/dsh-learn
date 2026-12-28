# 03: Start and retire only owned local processing processes

**What to build:** Keep an owned process private and available on demand, reuse it when appropriate, and release it safely at idle or after an orphaned run without touching other services.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Seam:** Exercise the runner with controlled launch descriptions and readiness callbacks; 04 and 05 own the vendor-specific calls.

**Inputs:** [Spec D4](../spec.md#L69-L74), [start failures](../spec.md#L81-L84); [closed process](../../../docs/contracts/creation-materials.md#L3011-L3017), [network and process environment](../../../docs/contracts/creation-materials.md#L3028-L3048), [orphan and idle](../../../docs/contracts/creation-materials.md#L3224-L3235), [Task tests](../../dsh-learn-roadmap/issues/46-processing-environment.md#L161-L167).

**Screen and states:** No screen or board. Checked part remains installed when idle; start failure becomes `unavailable` or a missing-requirement reason, not a new unconsented installation.

**Expected files:** `packages/learn/src/host/materials/service/processing-process.ts`, `packages/learn/src/host/materials/service/processing-process-ownership.ts`, `packages/learn/src/host/materials/service/processing-process-environment.ts`, `packages/learn/src/host/materials/service/processing-process-launch.ts`, `tests/host/materials/processing-process.test.ts`, `tests/host/materials/processing-process-ownership.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-14/18/21/23; MAT-54/145 | Assert Learn's child/engine arguments, environment, port and identity decisions via controlled platform and process ports, including Windows termination and Docker Desktop restrictions for hypothetical approved inputs. |

## Acceptance criteria

- [ ] Launch on demand with the exact staged asset, minimum owned environment, private directories, loopback and free port; trap vendor variables/proxy never reach the child. Hypothetical approved container invocation retains the closed settings and loopback restriction.
- [ ] Require an owned/live child and the caller's authenticated identity proof. Skip a foreign occupied port, and never write to it, accept a public health response as proof, or let two processes open the same Qdrant data directory.
- [ ] On reopen retire only an orphan whose stored and observed process identity agree, not a matching PID or port alone; use controlled identity and stop cases, never stop a foreign process.
- [ ] Reuse/start/idle/explicit stop preserve installed assets. Temporary free-memory failure leaves installed work intact; illegal-instruction exit maps to a missing requirement without an offer to repair. Control platform-specific branches without retesting vendor binaries.
