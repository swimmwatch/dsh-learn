# 10: Update beside the serving pair and verify the copy

**What to build:** Show the exact update consequences and, only after approval, prepare and verify a separately staged successor while the old version serves. Switch only after proof and preserve the previous version on interruption.

**Blocked by:** 01 (eligible pinned successor), 02 (verified staging), 03 (separate owned process/data directory), 04 and 05 (successor checks), 07 (approved change). Initial-install coordination is not required for this update slice.

**Status:** superseded

**Inputs:** [Spec D3](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L59-L67), [update lifecycle](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L82-L87), [D6](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L89-L92); [update contract](../../../docs/contracts/creation-materials.md#L2592-L2604); [stop](../../../docs/contracts/creation-materials.md#L2843-L2855); [ADR 0002](../../../docs/adr/0002-local-material-processing-and-rebuildable-search.md#L7-L11).

**Screen and states:** No screen or board. `ready`/`partially-ready` → `updating` → checked state; stop/error/restart returns to the previous version/state without deleting its data.

**Expected files:** `packages/learn/src/host/materials/service/update-processing.ts`, `packages/learn/src/host/materials/service/processing-update-staging.ts`, `packages/learn/src/host/materials/service/copy-owned-qdrant-points.ts`, `tests/host/materials/update-processing.test.ts`, `tests/host/materials/copy-owned-qdrant-points.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-07/11/14; `update-processing` and its stop/rollback | Assert which versions and directory serve, point/vector copy, count and trial-search proof, permitted switch and cleanup through controlled adapters and owned staging fixtures. |

## Acceptance criteria

- [ ] No installed source gives `environment-not-ready`; no newer pinned version gives `already-applied`. If a pinned successor exists but its route is unproven, do not offer or use it. Show previous/next versions, download and temporary space for two copies before consent.
- [ ] Stage the verified successor separately; old Qdrant still serves while Learn copies points with vectors to the new owned store, compares counts and verifies a trial search. No direct old-directory reuse, new embeddings or writes to foreign stores.
- [ ] Switch only after the new parts and copied data pass and the result is acknowledged; retire only the owned old version after switch. Unknown durable outcomes require reopen/readback before deciding cleanup.
- [ ] Stop, failure and restart before a confirmed switch keep the earlier data/version and discard only verified unfinished staging. Controlled tests cover count/search disagreement and interruption. Course-index rebuilding and operation effects remain DSL-47.

## Comments

- 2026-12-28 — Group 2 Standards ST10-IDENTITY and the update side of Spec S12-REASON closed on
  targeted recheck. Exact authority compares by value; the adapter explains both insufficient
  space and a pinned successor without an approved route. Current data remain untouched on refusal.

### Implementation self-check

| Rule | Code | Test |
| --- | --- | --- |
| D3 and update contract: no installed source → `environment-not-ready`; no newer pin → `already-applied`; an unproved or substituted route gets no offer | `inspectProcessingUpdate` reads the canonical successor and the paired eligibility result; it has no selection fallback | `distinguishes no source, no successor, and a newer pin with no proved route`; `does not offer a substitute and captures private pin changes in the consent basis` |
| D3, MENV-11, ADR 0002: disclose exact previous/next versions, download, estimated two-copy data cost and additional temporary space; unknown is not zero; a weight change discloses the rebuild consequence | `inspectProcessingUpdate`, `describeUpdate`, `exactSum`; no rebuilding or other course effects | `describes exact versions, incremental and two-copy cost before approval`; `mentions the rebuild consequence of changed weights without promising to start it` |
| D3/common changes and D6: use only the acknowledged change from consent, separate approval, fresh ordered conditions and the deciding record; ending the chat turn does not cancel it | `admit-processing-change.ts` (07), update `run`, `readOperation`, `finish`; the consent basis includes exact pins and footprint; effects receive their own cancellation signal | 07's `starts exactly one change after the ordered confirmation and deciding acknowledgements`, `dispatches acknowledged work outside the profile order even after the caller turn ends`; 10's `does not prepare or remove anything without the matching decided operation`, `abandons unpublished staging if the authoritative operation changes or cannot be read` |
| D5, MENV-07/14: stage exact verified assets in a separate empty owned slot, use the owned search-model and authenticated Qdrant checks, and leave the old slot serving until acknowledgement | `prepareUpdate`, `stageModel`, `stageAsset`, `scopedStore`: adapters from 02–05; separate physical proof; one short lease per point request | `only switches after staged checks and copied-data proof, then retires the earlier slot`; `uses the exact qualified container digest when it is already part of the approved pair`; `reports an unchecked model and keeps the previous pair`; `does not migrate through a ... vector process`; `records a verified-artifact failure on its staged part without exposing the private error` |
| D5 and update contract: copy owned points with original vectors and payloads, including empty collections, never re-open the old data directory or generate embeddings; exact counts and trial lookup required | `copyOwnedQdrantPoints`, `copyCollection`, `proveTrial`; source is read-only and no embedding port participates in copy | `moves each page with its original vectors and payloads and searches using a copied vector`; `preserves an empty owned collection without performing a trial against a nonexistent point`; `never writes a page with a missing or invalid vector`; `fails closed on a repeated scroll cursor before writing the repeated page`; `rejects a source count that changed while reading ...`; `keeps the previous data when the staged store reports ...` |
| D6 and ADR 0002: hold candidate checks separate from the serving record; verify exact authority and physical placement again before switching; retire the owned earlier slot only after acknowledgement, retaining it if retirement cannot be proved | `finish`, `settleSwitch`, `retireUpdatePlacement`; the deciding scope atomically publishes the checked pair; unrelated parts and shared assets stay untouched | `only switches after staged checks and copied-data proof, then retires the earlier slot`; `refuses to publish a successor whose physical placement changed after copied-data proof`; `does not switch if the serving proof becomes unreadable between copy and final commit`; `never rolls back a switch acknowledged after stop or removes the old data without proven exit` |
| D5/D6 and stop contract: cancel and drain, confirm owned inactivity, discard only verified unfinished staging, then restore prior state/version and clear pending; keep profile-owned compatible partials; repeat is harmless | `stop`, `rollback`, `retireUpdatePlacement`; exact operation and physical ownership constrain compensation; 08 supplies explicit stop dispatch; stage removers never own shared pin-keyed partials | `drains an interrupted check before stopping and restoring the previous state`; `does not switch after a definite failed write; can retire staged ...`; `does not prepare or remove anything without the matching decided operation`; existing 02 staging/partial tests own exact download retention |
| D6/native write scope: unknown acknowledgement grants neither cleanup nor retry; reopen/read exact authority before selecting the abandoned or retired slot; unproved, aliased or current data cannot be removed | `settleSwitch`, `recover`, `retireUpdatePlacement`; no second store/transaction and no cleanup from absence of `pendingChange` alone | `preserves both copies on unknown acknowledgement, then follows reopened ... authority`; `retains the candidate if reopen cannot prove ownership or if its directory aliases current`; `refuses to stage into an occupied successor or without a proved source`; `does not stage artifacts when a new reservation lacks separate ownership`; `does not remove an obsolete slot if current becomes ... during teardown`; `never rolls back by retiring the current slot, even if a pending record names it twice` |

Controlled typed service and owned runtime ports only. Actual native profile reopen and adapter composition are ticket 14; the tool mount is ticket 15. Production course search, knowledge-base indexing/rebuilding and course-operation effects remain DSL-47. No vendor programs, installs, live endpoints or model/stand runs; real evidence remains blocked on a documented eligible pair and authorized compatible environment off the Worker.

### Group 2 review corrections

| Finding and rule | Code | Test |
| --- | --- | --- |
| ST10-IDENTITY, D6: a reordered reconstruction of the same typed operation retains authority, but a change to any slot, state, version, route or pin cannot authorize switching or retirement. | `finish` compares the complete immutable operation by value, not JSON field order. | `compares reconstructed update authority by value: %s`, including a changed pin with the same operation ID. |
| S12-REASON / MENV-11: a ready profile with insufficient space for two copies needs its own actionable precondition, not a generic status read. | `inspectProcessingUpdate` classifies its checked temporary-space shortage; 12 translates the closed reason, not the diagnostic string. | `explains disk shortage for two copies without asking to replace the ready pair`. |
| ST08/10-ASSET-PIN: route adapters use the existing 02 stage validator; this correction does not extract a new cross-owner mapper. | `routeFor` in staging; 02 remains the common pin and digest enforcement owner and can align mapping if needed by future composition. | `uses the exact qualified container digest when it is already part of the approved pair`; ticket 08's immutable-digest cases. |

| Residual finding and rule | Code | Test |
| --- | --- | --- |
| S12-REASON, update 2598–2600 and common changes 2326: an installed, ready pair does not make the pinned successor eligible. Explain the missing approved successor route without offering a substitute. | `inspectProcessingUpdate` supplies the closed route refusal as well as the existing independent disk refusal. | `explains no approved route for the pinned successor without asking to replace the ready pair`; the disk-shortage case still proves its independent detail. |
