# 11: Finish confirmed removal of only owned processing assets

**What to build:** Show removal consequences and then remove only this profile's owned processing environment; safe reentry after interruption does not ask again or clear unrelated state.

**Blocked by:** 02 (owned asset evidence), 03 (owned process retirement), 07 (confirmed removal and durable admission). No dependency on install, repair or update orchestration.

**Status:** superseded

**Inputs:** [Spec D3/D5](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L59-L67), [removal states](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L85-L87); [remove contract](../../../docs/contracts/creation-materials.md#L2717-L2729), [stop](../../../docs/contracts/creation-materials.md#L2833-L2859); [generation/ownership](../../../docs/contracts/entities/persistence.md#L55-L69).

**Screen and states:** No screen or board. Installed → `removing` → `not-installed`; interruption or stop leaves `removing`.

**Expected files:** `packages/learn/src/host/materials/service/remove-processing.ts`, `packages/learn/src/host/materials/service/remove-processing-assets.ts`, `tests/host/materials/remove-processing.test.ts`, `tests/host/materials/remove-processing-assets.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-02/08/12; `remove-processing`, stop while removing | Assert the authorized removal plan, actual owned effects and retry state with controlled process/engine evidence and temporary owned/foreign sentinels. |

## Acceptance criteria

- [ ] Preview shows freed space (unknown is not zero), consequences and the affected-courses field, empty until DSL-47. Nothing to remove is `already-applied`; stale or denied approval removes nothing.
- [ ] Only after a confirmed removal, stop owned processes and remove owned binaries, weights, images, partials and derived Qdrant data. Leave materials, results, lessons, code practice, Docker, foreign assets and retained cloud choices/consents untouched.
- [ ] Stop cannot reverse started deletion. On failure/interruption keep `removing` and resume without asking again; clear the pending change and return `not-installed` only after owned cleanup finishes. Unknown generation or unproved ownership forbids destructive cleanup.
- [ ] Controlled tests observe precise affected files and steps on retry. Do not exercise deletion against a Worker or the lasting stand.

## Comments

- 2026-12-28 — Group 2 Standards ST11/12-ERROR and Spec S11/12-SEAM closed on targeted recheck.
  ST11-STOP-SEAM was removed; 08 owns the removal no-op Stop. The initial corrected ticket's
  full check hit the existing archive-test timeout; its launcher-corrected diagnostic and the
  subsequent full integration and correction checks passed without a timeout or gate change.

### Ticket 11 self-check

| Rule | Code | Test |
| --- | --- | --- |
| D3 and removal 2719–2723, MENV-08/12: report release space without treating unknown as zero, local effects and preserved capabilities, empty affected courses before DSL-47, and rebuilding with possible cloud cost. Absent removal is `already-applied` without dialogue. | `removalDetail`, `inspect`, ticket 06's `projectProcessorsView` | `shows unknown space and starts owned removal only after both acknowledgements`; `does not continue on a stale preview or when the independent permission is denied`; `composes the real removal reply and compatible-version refusals at the tool adapter` |
| D3 and common order 2314–2322: exact native affirmative and separate permission, ordered consequences recheck, confirmation then acknowledged decision before destructive effects; `applied` means started. | `createProcessingRemoval` composes `createProcessingAdmission`; `inspect` compares file, image and profile evidence; the owned dispatcher supplies a profile lifetime. | `shows unknown space and starts owned removal only after both acknowledgements`; `does not continue on a stale preview or when the independent permission is denied`; ticket 07's native-question and admission regressions |
| Persistence 55–69 and ADRs 0001/0002: no prompt or partial cleanup for unknown generation or scope; do not continue on uncertain acknowledgement or lost authority. | `readRemoval` requires a classified compatible opening; `checkAssets`, `inspectRemovalFiles`, `Authority.verify`; `createProcessingAdmission` and `finish` use the authoritative reopen path. | `unknown generation or an unproved image prevents even the question`; `never starts deletion on an uncertain deciding write or invalidated authority`; `preflights the full scope and leaves unlisted Qdrant children and known files untouched`; `reopens after losing completion acknowledgement, then resumes only remaining effects` |
| D5/removal 2725–2729, MENV-02/08/12: retire only proved live or orphan processes, then remove exact binaries, weights, images, partials and derived data. No Docker, unrelated files, practice, materials, results, lessons, cloud selections or consent writes. | `retireProcesses` reuses ticket 03; `removeImages` uses conditional exact engine ownership; `inspectRemovalFiles` reuses ticket 02 identities and requires independently proved children; the sole completion write is scoped to the local environment. | `shows unknown space and starts owned removal only after both acknowledgements`; `removes exact derived files and their empty owned directory, not an unlisted sibling`; `resumes only remaining exact files after interruption and preserves other profile data`; `does not retry through a replaced path even under a still-owned parent`; `preserves both names of a hard-linked file despite the matching original identity` |
| D5/stop 2833–2859, removal 2727 and persistence 208: stop is a read for removing or no work, not rollback or interruption. Failure retains `removing`; resume exact acknowledged work without another question, skip proved absent entries, and clear the pending change only after completion. No event. | 08's `createProcessingStop`; `finish`, `inspect`, `inspectRemovalFiles` and existing profile read/acknowledgement ports | 08's `returns the current view without effects while pending is %j`; `keeps removing on unproved live/orphan process retirement and resumes`; `reopens after losing completion acknowledgement, then resumes only remaining effects`; `resumes only remaining exact files after interruption and preserves other profile data` |
| Additional scope and failure controls: refuse an unanchored path, missing engine proof, busy or unreadable profile; require confirmed image removal or absence and do not claim success when reopening fails. | `inspectRemovalFiles`, `checkImages`, `inspect`, `removeImages`, `finish` | `rejects an unanchored profile or a file outside the processing tree before removal`; `refuses to ask when no engine can prove the recorded image`; `preserves a busy profile or unreadable inventory without issuing a question`; `keeps files after uncertain image removal and completes on confirmed image absence`; `unavailable reopen after unacknowledged completion is not success` |

The service consumes exact retained file evidence or identities corroborated by the owner from
receipts; an installation directory name or an image digest alone is not that evidence. Exact
Qdrant entries must be supplied by the owning scope; unlisted contents survive and block removing
their directory. The trusted profile ports must bind these facts to the acknowledged plan and
profile admission, and the engine's remove operation must check ownership at the effect. No
native registration, persistence, inventory or startup recovery was added here. DSL-47 owns
knowledge-base records and active processing-job coordination (MENV-17/MAT-117); the removal seam
does not update them. Tests use controlled processes/engine and disposable temporary profile files,
not Docker, a Worker installation or a stand.

### Group 2 review corrections

| Finding and rule | Code | Test |
| --- | --- | --- |
| ST11/12-ERROR and S11/12-SEAM, D3 and persistence 67: a change returns the inner environment, and preflight refusal is typed with an optional known required version; never echo an untrustworthy version. | `createProcessingRemoval` passes only `view.environment` to admission; `ProcessingRemovalRefusal` is translated once by 12. | `composes the real removal reply and compatible-version refusals at the tool adapter` (known, invalid, missing version). |
| ST11-STOP-SEAM, D5: no duplicate removal Stop facade; removal remains live and the real Stop is a read. | `createProcessingRemoval` no longer exposes `stop`; 08 owns that no-op. | Removed the duplicate facade assertions; 08's `returns the current view without effects while pending is %j` still proves both idle/removal cases. |
