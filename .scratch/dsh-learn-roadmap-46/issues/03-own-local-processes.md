# 03: Start and retire only owned local processing processes

**What to build:** Keep an owned process private and available on demand, reuse it when appropriate, and release it safely at idle or after an orphaned run without touching other services.

**Blocked by:** None (can start immediately).

**Status:** superseded

**Seam:** Exercise the runner with controlled launch descriptions and readiness callbacks; 04 and 05 own the vendor-specific calls.

**Inputs:** [Spec D4](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L69-L74), [start failures](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L81-L84); [closed process](../../../docs/contracts/creation-materials.md#L3011-L3017), [network and process environment](../../../docs/contracts/creation-materials.md#L3028-L3048), [orphan and idle](../../../docs/contracts/creation-materials.md#L3224-L3235), [Task tests](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap/issues/46-processing-environment.md#L161-L167).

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

## Comments

- 2026-12-28 — Group 1: Standards ST03-DEADLINE and Spec S03 closed on targeted recheck with
  the owning startup signal and a bounded polling path for the documented model-loading case.

### Implementer self-check

| Rule | Code | Test |
| --- | --- | --- |
| D4; process boundaries 3011–3017; MENV-14/18, MAT-54: launch only the addressed staged asset on demand, with an explicit argument list, private working directory and loopback port. | `ProcessingProcess.#start`, `#tryPorts`, `processLaunch` | `starts the staged executable only on demand with private directories and no inherited environment` |
| Closed environment 3028–3048; MENV-21, MAT-145: no inherited proxy/vendor values or uncontrolled homes; use only the qualified Windows system directory and the fixed Qdrant telemetry setting. | `privateDirectories`, `processEnvironment`, `processLaunch` | `starts the staged executable only on demand with private directories and no inherited environment`; `retires the exact recorded orphan before opening the same directory again on Windows` |
| Closed environment 3045–3047; D4, MENV-18: approved exact container only, isolated qualified network, read-only root, no capabilities or extra privileges, limits, private mounts and loopback-only publication; Docker Desktop must prove the boundary. | `canLaunch`, `containerArgs` | `does not start a container with %s or fall back to another route`; `a hypothetical approved container gets closed settings and publishes only to loopback` |
| D4; Task tests 164/166: skip pre-existing and racing foreign listeners; never call readiness or write to them. Never treat a public health response as authentication. | `#tryPorts`, `#attempt`, `#proveReady`, `#guardedEndpoint` | `skips occupied ports without probing them or opening two children on the data directory`; `a late occupant during preparation is skipped before admitting a child`; `a live listener without authenticated proof does not grant use`; `does not publish an operation result after its listener stops belonging to the child` |
| D4, orphan 3235; Task tests 164/166: exact persisted and observed incarnation before retirement, not PID/port/path or container name alone; Windows uses a pinned handle; refuse without proven exit and keep unresolved evidence. | `sameProcess`, `retireProcess`, `#retireCurrent` | `retires the exact recorded orphan before opening the same directory again on Windows`; `does not terminate or clear ownership when %s`; `distinguishes confirmed absence from failed termination and keeps the failed identity` |
| D4, orphan 3235: one child per physical data slot (including aliases); an unknown launch must not free a new start on reopen. | `#acquireSlot`, `#dispatch`, `#releaseInactiveSlot` | `a second runner addressing the same physical data directory cannot admit or retire the first`; `a lost dispatch acknowledgement leaves the launch fence intact on reopen` |
| Idle 3234; D5 start failures 81–84; MENV-14, MAT-54: reuse a live proved child and stop only after idle, or cancel explicitly; no added install or deletion effects. | `withProcess`, `#ensureReady`, `#armIdle`, `stop` | `reuses live readiness and expires a lease before idle retirement; starts again on demand`; `stop aborts pending readiness and prevents late success before retiring the exact child` |
| Start failures 81–84; MENV-23, Task tests 164/166: temporary free memory is distinct from eligibility, and illegal-instruction exit is a missing requirement, not a repair or alternate provider. | `#checkMemory`, `isIllegalInstruction`, `#exitFailure`, `#ensureReady` | `temporary free-memory failure neither prepares nor launches and can retry the same installed asset`; `maps a %s illegal-instruction child exit without repair or fallback`; `an illegal-instruction exit between leases is not treated as a restartable loss` |
| D4/D5: reject missing platform prerequisites, unknown resources, unproved launch/stop and a startup deadline without credential preparation or dependent work where the applicable boundary refused. | `#start`, `#dispatch`, `#listener`, `#proveReady` | `refuses %s without preparing a launch`; `refuses %s without preparing secrets`; `does not trust a launch acknowledgement with a %s`; `a readiness deadline stops a still-pending listener without making a protocol call`; `unproven live listener revokes endpoint proof and retains the process slot when stop is not proven` |
| D4/D5: bounded selection and late cancellation, definite launch failure distinct from unknown, and loss/failed authentication before user work. | `#tryPorts`, `#dispatch`, `#ensureReady`, `#proveReady` | `exhausts the port budget without using an absent or repeated occupied port`; `an aborted lease never allocates a process; cancellation during fence write never dispatches`; `an unavailable launch is sanitized and clears only a definitely unstarted launch fence`; `retries a definite bind collision and waits for the replacement listener before proof`; `a late authenticated refusal uses another port only after the candidate has retired`; `an already absent child is replaced; caller diagnostics do not escape the lease` |

The runner defaults to a 30-second startup signal, three port candidates and ten minutes of idle time. It accepts a typed, authorized platform port, not a PID-only implementation. Composition must qualify directories and selected assets, bind the exclusive physical slot under the profile lock, supply bounded cancellable platform observations, and stop only on the same proven OS handle/container ID. `observe` must establish both listener ownership and the loopback binding; control of a PID alone is not network evidence. A launch with unknown acknowledgement is preserved, not reissued. No production platform adapter or default container route is installed here. Workers' file/job protocols and cancellation deadlines, selection and checksum/install handling, the vendor-specific key or config files and authenticated HTTP proofs, higher-level state/recovery, and live pinned-adapter/onboarding acceptance belong to their respective tickets. Controlled tests do not establish native filesystem isolation, platform support, vendor readiness, or off-Worker live evidence.

### Group 1 review corrections

| Rule / finding | Code | Controlled regression |
| --- | --- | --- |
| D4 live proof and startup lifetime; ST03-DEADLINE | `#proveReady` checks the startup signal after the last awaited listener observation; `#ensureReady` checks the same signal before authorizing a lease. A deadline still leads to owned retirement. | `does not grant a lease when the startup deadline expires during the final observation`. |
| D4 model may still be starting after listen; S03 runner | `#proveReady` polls only the adapter's typed `loading`, under the original startup signal, on the same verified candidate. It never grants a lease on loading; loss of listener ownership ends that attempt. | `waits for a transient readiness result on the same owned child before granting a lease`; `does not retry transient readiness after a late loss of the owned listener`; existing terminal-readiness refusal. |
