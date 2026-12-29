# 08: Install, stop and continue the authorized pair

**What to build:** Execute the acknowledged paired install one part at a time, expose checked outcomes, and explicitly stop or resume without losing the checked part or compatible partial download.

**Blocked by:** 01 (paired plan), 02 (verified staging), 03 (owned start/stop), 04 and 05 (real readiness adapters), 07 (authorized change handoff). The lifecycle is tested at the feature boundary; no native store registration or tool mount.

**Status:** superseded

**Inputs:** [Spec D3/D5](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L55-L67), [lifecycle states](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L76-L87); [install](../../../docs/contracts/creation-materials.md#L2335-L2370), [stop](../../../docs/contracts/creation-materials.md#L2833-L2859); [Task state table](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap/issues/46-processing-environment.md#L68-L87).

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

## Comments

- 2026-12-28 — Group 2 Spec S08-STAGE closed on targeted recheck at `e16a3539`. Resume reuses
  only verified placements and rejects changed executable or weight files without launching them.
  The controlled tests are not evidence of a compatible real installation.

### Ticket 08 self-check

| Rule | Code | Test |
| --- | --- | --- |
| MENV-01/03/06/22, D3 and install 2337–2350: one profile, approved whole pair, no learner-supplied route, no effects without the exact acknowledged authority. No offer when eligibility is unconfirmed; refusal, no answer, permission, and contention remain owned by 01/06/07. | `readActive`, `matches`; `ProcessingInstallEffect` from `createProcessingAdmission` only after acknowledgement; `planProcessingEligibility` stays unchanged. | `cannot start bytes for an unacknowledged or different basis and cannot publish an orphan as stopped`; existing 07 `does not dispatch a deciding write if the caller stops after the confirmation acknowledgement`. |
| MENV-07/14, D5, install 2352–2360 and Task rows 74–75: stage the exact program pins and model weights, check owned runtime in order, keep placement with its check under one basis/version acknowledgement, never call a staging result ready. Additional unsupplied parts are untouched. | `stagePart`, `installProcessingPart`, `runNext`; process idle and protocol checks remain with 03–05. | `stages and checks one exact part at a time, acknowledging both before ready`; `persists integrity failure without launching the bad file and still checks the other part`. |
| D5, install 2352 and Task row 75: part-specific failure persists; a single checked part is usable but cannot enable semantic search; only full success publishes `ready`. | `run`, `recordPart` then `finish`; `projectProcessorsView` from 06 retains the two-check requirement. | `does not turn a verified transfer or a single checked part into semantic readiness`. |
| D3/D5, install 2364–2366 and Task rows 76–77: the confirming turn does not cancel; explicit Stop drains owned installation before clearing pending, retains acknowledgements and compatible incomplete bytes. Same eligible basis resumes without a question or reinstalling checked parts; absent/changed eligibility cannot reuse approval. | `createProcessingInstall` uses the opening lifetime, `finishStop`, `resumeProcessingInstall`, `partMatches`; the admission host rechecks the fresh eligible basis and dispatches without a turn signal. | `resumes only the exact authorized pair, keeping the checked store and compatible partial model bytes`; existing 07 `dispatches acknowledged work outside the profile order even after the caller turn ends`. |
| Stop 2833–2859, D5 and Task rows 81/84/85–87: exact owner only, no second confirmation, repair/update compensate and publish through their own narrow callbacks, no work for removal or idle, then read the current view; no events. | `createProcessingStop`, `ProcessingStopPorts`; 09/10 own state/data preservation and 11 owns removal. 12 owns the existing tool framing. | `delegates restoring the exact repair before returning the current processor view`; `returns the current view without effects while pending is %j`; `preserves an unknown update stop acknowledgement after readback and does not retry compensation`. |
| Stop 2853–2857, D6/native write scopes: late readiness cannot overwrite Stop; a native acknowledgement already in flight can win and preserves the confirmed receipt. A failed or uncertain write is not a stopped outcome, and reopen is authoritative. | `runNext`, `finishStop`, `stopLive`; writes conditional on pending operation identity and basis, and unknown acknowledgements remain fenced. | `drains an unacknowledged process before Stop and rejects its late readiness`; `preserves a check whose in-flight acknowledgement wins, without starting the next part`; `treats Stop during the final acknowledged ready write as idle after publication`; `leaves pending and prior checks when the stopped write is $ack.kind`; `leaves a lost $boundary acknowledgement to reopen without repeating effects`. |
| D6 and Stop 2853–2855: withdrawal before admission or store close cannot write through a closed opening; a dispatch racing with inspection still belongs to the exact pending operation; unsafe retirement or unreadable storage cannot claim Stop. | `inOrder`, `createProcessingStop`, `createProcessingInstall.stop`, `retire`. | `does not dispatch when the caller cancels %s Stop admission`; `does not write Stop from an opening that closes during a check`; `stops acknowledged work dispatched while Stop was reading its pending authority`; `does not proceed after readiness failed and does not clear pending while process inactivity is unproved`; `preserves storage unavailability at Stop %s`. |
| D5 restart and install 2368–2370: reopen reconciliation, downstream preparation/base building and turn narration are outside this ticket. Read/write and compensation ports do not register storage or tools, create bases, publish a panel event, or start a real model. | `createProcessingInstall`, `createProcessingStop`; 14 owns reopen dispatch, DSL-47 downstream bases, and the unchanged tool/skill owners consume the view. | `cannot start bytes for an unacknowledged or different basis and cannot publish an orphan as stopped`; `leaves a lost $boundary acknowledgement to reopen without repeating effects`. |

Evidence is controlled: inert archive bytes, typed process and write results, and the existing profile queue. No supported exact live pair or authorized off-Worker environment is established; live verification and native storage/tool composition are not evidence from this ticket.

### Group 2 review corrections

| Finding and rule | Code | Test |
| --- | --- | --- |
| S08-STAGE, D5/D6 and install/Stop: acknowledge each verified publication before further work. Stop preserves executable placement independently of unfinished weights and readiness. Exact resume reuses only the accepted basis, pin, slot and verified physical placement; invalid evidence authorizes no launch or replacement. | `installProcessingPart`, `placementIdentity`, `runNext`; existing `recordPart` and snapshot carry private stage evidence. `finishStop` retains unknown acknowledgement fencing. | `stops between model assets and resumes only a %s verified executable` over a durable snapshot (retained, missing, replaced, foreign path and wrong pin); known unwritten, unavailable and lost stage acknowledgement regressions. |
| ST08/10-ASSET-PIN: exact digests remain enforced by 02; this correction does not move 02's validation or open Group 1 files. | `imageDigest`, typed `stageProcessingArtifact`; 02 owns alignment of route-to-stage mapping if needed by future composition. | Existing `selects only the immutable digest of the controlled container pin: %s` and ticket 10's controlled exact-digest case. |

Ticket 14 binds the existing typed stage/readiness records to the profile's durable owned-artifact
evidence. The new checkpoint is not a native schema change or a public `ready` state.

| Residual finding and rule | Code | Test |
| --- | --- | --- |
| S08-STAGE, D5/D6 and install 2360: an unchanged placement directory or stored download pin is not evidence that its files are unchanged. Compare decoded archive members to the verified source stream (weights to the weight pin) at publication; keep regular-file identity and content digests in private part-stage evidence. Reprove before fresh or resumed launch; invalid evidence permits neither launch nor removal. | `publishAsset`, `observeContent`, `reuseAsset`, `stagePart`; `recordPart` retains the internal manifest in the existing stage record. | `stops between model assets and resumes only a %s verified executable` (unchanged, leaf replacement, alias and missing manifest); `does not launch or delete weights changed in place after verified publication`; `cannot attest changed bytes as verified merely because the archive was verified`. |
