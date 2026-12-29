# 09: Recheck or repair only unavailable processing parts

**What to build:** Give a reason when an installed part is unavailable and restore service without reinstalling working parts or offering cloud processing.

**Blocked by:** 02 (staging for a missing asset), 03 (owned restart and inspection), 04 and 05 (normal checks), 07 (admission of a repair).

**Status:** superseded

**Seam:** Does not require 08's initial-install coordinator; use these same narrower ports.

**Inputs:** [Spec D3](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L59-L67) and [D5](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L81-L84); [restore contract](../../../docs/contracts/creation-materials.md#L2476-L2488); [damaged Qdrant and disk outcomes](../../../docs/contracts/creation-materials.md#L3465-L3474); [Task rollback and edge cases](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap/issues/46-processing-environment.md#L78-L100).

**Screen and states:** No screen or board. `unavailable`/`partially-ready` → `ready`/`partially-ready` by recheck or confirmed repair; stop, failure or reopen leaves prior state and completed repairs intact.

**Expected files:** `packages/learn/src/host/materials/service/restore-processing.ts`, `packages/learn/src/host/materials/service/processing-recheck.ts`, `tests/host/materials/restore-processing.test.ts`, `tests/host/materials/processing-recheck.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-07/10/14/19/22–23; `restore-processing` | Verify repair/recheck externally visible state and exact owned process/storage effects with fake parts and temporary owned data. Rebuilding the course base is not included. |

## Acceptance criteria

- [ ] Name the unavailable part and reason. A responding owned part can return after authenticated recheck without a repair or new consent. Missing mandatory ISA or insufficient temporary free memory is not an implicit reinstallation.
- [ ] New actual repair needs confirmation and permission. `not-installed` is a precondition failure and all delivered parts ready is `already-applied`.
- [ ] Repair only the missing or unready parts. Check Qdrant data in place first; set aside only a confirmed damaged owned directory, preserving learner materials and not building a course base or calling cloud services.
- [ ] An interruption, error, or stop preserves the prior state and acknowledged repairs. A repeat continues with the remaining part, not a second repair of a completed part.

## Comments

- 2026-12-28 — Group 2 Standards ST09-STOP-RETRY closed on targeted recheck at `e16a3539`.
  A temporary read failure before a retry does not exhaust it; an unknown write outcome remains
  fenced. The last part acknowledgement and prior aggregate behavior are unchanged.

### Implementer self-check

| Rule | Code | Test |
| --- | --- | --- |
| D3 and restore contract: no installation means `environment-not-ready`; all checked parts ready means `already-applied` | `preview`, `request` | `a not-installed environment cannot request repair or use any repair effect`; `a responding unready Qdrant returns through the authenticated in-place check without asking or starting` |
| D3, MENV-10/19: name the part, fault, exact action and download; no cloud, alternative route or effects before consent, permission and deciding acknowledgement | `preview`, `describeRepair`, `createProcessingAdmission` from 07 | `declining DSH permission leaves the original state and downloads nothing; confirmation stages only the missing pin`; 07 `starts exactly one change after the ordered confirmation and deciding acknowledgements` |
| D3 and Task edge cases: conditions checked after the answer, only one profile change, and no new repair while a durable marker remains | `preview`, `request`, `createProcessingAdmission` | `a different exact pair or prerequisite after permission invalidates the shown repair`; `a reopened marker without a live attempt blocks cleanup and duplicate repair`; 07 `allows a second chat to decide while the first question is still open, then refuses the loser` |
| D5, MENV-07/14: only unready parts receive a real check; use the existing private runner for repair, not for read-only observation of a live process | `respondingParts`, `recheckProcessingPart`, `checkProcessingPart`, `start` | `a responding unready Qdrant returns through the authenticated in-place check without asking or starting`; `a stale, unowned, or dead listener cannot receive the local credential`; `model recheck reports the checked batch timing; cancellation cannot publish a ready result`; 03 `reuses live readiness and expires a lease before idle retirement; starts again on demand` |
| D5 and MENV-22/23: known missing instructions or temporary free memory are reasons, not reasons to redownload; only the checked native pair is eligible | `preview`, `nativeEligibility`, `missingAssets`, `check` | `reports %s on the installed part without offering repair`; `declining DSH permission leaves the original state and downloads nothing; confirmation stages only the missing pin` |
| Qdrant contract and Task edge cases: prove exact startup damage on existing data; recheck owning generation, empty process slot, receipt and physical directory; protect foreign and primary data, never rebuild a course base; disk failure is not damage | `execute`, `setAsideDamagedData`, `vectorObservation` | `sets aside Qdrant data only for exact confirmed corruption: %s` (owned, foreign, changed generation, disk full); `an unavailable directory is not moved without current process and physical proof: %s`; 03 `skips occupied ports without probing them or opening two children on the data directory` |
| D5 and Task rollback: record parts before final state, preserve prior aggregate on failure/stop and keep acknowledged work; chat cancellation is not stop | `run`, `repairPart`, `compensate` | `stop drains only the unacknowledged second part; a repeat does not touch the checked first part`; `stop during a ready acknowledgement preserves it and the previous aggregate`; `a known failed part write requires confirmed retirement: %s`; `a confirmed repair can succeed partially without touching a separate blocked part` |
| D5/D6 and restore contract: do not infer rollback from an unknown write, retry or clean on reopen without exact authority | `ownsPending`, `repairPart`, `compensate` | `an unknown part acknowledgement fences stop without undoing a possibly acknowledged repair`; `a reopened marker without a live attempt blocks cleanup and duplicate repair`; 07 `reopens and reads after %s loses its acknowledgement, without applying again` |

`createProcessingRestore(ports)` exposes `request(interaction, signal)` and the structural stop callable `compensate(operationId: string): Promise<Terminal>`. Ticket 08 supplies the corresponding pending ID and owns readback after an unknown result. At this service boundary, corruption evidence must come from an owner's in-place attempt; current generic Qdrant start failures alone authorize no move. Host composition, native persisted-record recovery (14), course bases (DSL-47) and real artifact/platform qualification are outside this ticket.

For group review: stop between the last part acknowledgement and the terminal write preserves the previous aggregate by D5; all delivered parts may nevertheless be checked. On explicit repeat, `already-applied` does not write or start anything. The test locks both rules; whether the eventual read view can reflect the checked parts without misrepresenting the preserved aggregate belongs to the group review.

### Group 2 review correction

| Finding and rule | Code | Test |
| --- | --- | --- |
| ST09-STOP-RETRY, D5/D6: retry a known unwritten Stop settlement at the same ordered authority, not the repair or compensation. Unknown remains fenced. Keep the prior aggregate and checked parts; later `already-applied` writes nothing. | `settle`, `observeSettlement`, `compensate`; re-read the exact pending ID inside profile order and share any in-flight retry. | `a known unwritten Stop can settle only the exact repair in an open profile: %s` (same/different authority, already closed or closes during recheck); existing unknown part acknowledgement and prior aggregate cases. |
| Residual ST09-STOP-RETRY, D6: a transient `read-failed` before settlement does not attempt a write and must not consume the exact retry. After readback recovers, only the terminal write runs; an unknown outcome of an actual write remains fenced. | `settle` distinguishes a failed authority read from a write refusal; `observeSettlement` keeps the exact retry available. | The `temporarily unreadable pending repair` case of `a known unwritten Stop can settle only the exact repair in an open profile: %s`. |
