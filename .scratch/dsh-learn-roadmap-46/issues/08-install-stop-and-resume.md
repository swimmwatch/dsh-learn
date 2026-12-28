# 08: Install, stop and continue the authorized pair

**What to build:** Execute the acknowledged paired install one part at a time, expose checked outcomes, and explicitly stop or resume without losing the checked part or compatible partial download.

**Blocked by:** 01 (paired plan), 02 (verified staging), 03 (owned start/stop), 04 and 05 (real readiness adapters), 07 (authorized change handoff). The lifecycle is tested at the feature boundary; no native store registration or tool mount.

**Status:** ready-for-agent

**Inputs:** [Spec D3/D5](../spec.md#L55-L67), [lifecycle states](../spec.md#L76-L87); [install](../../../docs/contracts/creation-materials.md#L2335-L2370), [stop](../../../docs/contracts/creation-materials.md#L2833-L2859); [Task state table](../../dsh-learn-roadmap/issues/46-processing-environment.md#L68-L87).

**Screen and states:** No screen or board. `not-installed` → `installing` → `ready` or `partially-ready`; explicit stop → `stopped`; `removing` is unaffected by stop.

**Expected files:** `packages/learn/src/host/materials/service/install-processing.ts`, `packages/learn/src/host/materials/service/processing-part-install.ts`, `packages/learn/src/host/materials/service/stop-processing.ts`, `tests/host/materials/install-processing.test.ts`, `tests/host/materials/stop-processing.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-01/03/06/07/14/22; `install-processing`; `learn_stop:processing-environment` | Check order, owned effects and deciding state with typed ports. Dispatch stop/compensation to the operation owner; do not copy update, restore or removal logic. |

## Acceptance criteria

- [ ] An acknowledged complete pair uses the approved plan, verified artifacts and owned adapter for each part. Report `ready` only after both checks; partial progress and failures persist by part and one ready part does not promise semantic search.
- [ ] The work survives the agent turn. Explicit stop stops owned installation work before writing `stopped`/clearing pending, retaining complete checks and compatible partial bytes. For restore/update, dispatch to their owned compensation before publishing the prior state. Repeating when idle changes nothing and cannot cancel removal.
- [ ] Continuing the same authorized stopped or partial install checks the applicable basis and does not ask a second question or reinstall checked parts. A changed or no-longer-eligible pair does not resume as if it were the same.
- [ ] Controlled tests show the normal start/stop/continue path and interruption before/after each owned write, including a readiness confirmation racing with stop. Reopen dispatch integration is 14; the currently unconfirmed live environment stays blocked.
