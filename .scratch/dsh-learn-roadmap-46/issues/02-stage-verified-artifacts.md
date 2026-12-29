# 02: Stage authorized, verified assets for a processing part

**What to build:** Stage assets of an authorized exact route without launching them, retaining resumable partials and admitting only verified, owned output. Returns owned staging/install evidence for update, resume and removal.

**Blocked by:** None (can start immediately).

**Status:** superseded

**Seam:** Drive owned transfer and staging with exact pin-shaped fixtures; production pin selection belongs to 01.

**Inputs:** [Spec D2/D4](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L48-L53) and [managed assets](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L69-L74); [Task edge cases/test scope](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap/issues/46-processing-environment.md#L89-L100), [testing](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap/issues/46-processing-environment.md#L161-L167); [install checksum/resume](../../../docs/contracts/creation-materials.md#L2352-L2366) and [stop](../../../docs/contracts/creation-materials.md#L2851-L2855).

**Screen and states:** No screen or board. Part `installing`/`failed`; `downloadedBytes` changes. Staged bytes are not `ready`.

**Expected files:** `packages/learn/src/host/materials/service/processing-artifacts.ts`, `packages/learn/src/host/materials/service/processing-download.ts`, `packages/learn/src/host/materials/service/processing-asset-layout.ts`, `tests/host/materials/processing-artifacts.test.ts`, `tests/host/materials/processing-download.test.ts`.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-03/07/18/24; MAT-148; install/stop integrity rules | Verify Learn's exact request, staged output and errors with a temporary owned directory and controlled transport/installer. No vendor binary or image execution. |

## Acceptance criteria

- [ ] Transfer or extraction consumes an already authorized pin/route; the download address, hash or image digest, and owned target cannot be supplied by the learner or inferred as a fallback.
- [ ] Interrupted downloads retain partial bytes for the same pin and resume without reusing them for a different pin. A completed bad checksum is erased and no staged artifact can become launchable.
- [ ] Verified native output stays within owned profile storage, not a course directory or foreign installation. Unsafe archive paths/links and disk-full or interrupted staging do not publish partial executables or overwrite a working asset.
- [ ] For an explicitly approved controlled container route use only the exact image digest and owned placement; verify the request with an installer double, not a production container fallback. Return only the owned asset/staging evidence required by callers.

## Comments

- 2026-12-28 — Group 1: Standards ST02-ERROR and ST02-PUBLISH closed, including the follow-up
  ownership case. Spec S02, S04 and S05 closed on targeted rechecks; the last checked fix is
  `692edbafe1a2c3943bd05b976823049042e8f038`. ST02-OWNDRY remains deferred as noted below.

### Ticket 02 self-check

| Rule | Code | Test |
| --- | --- | --- |
| D2, D4, MENV-03, MENV-18, MAT-148, install 2354/2360: consume the exact authorized native pin only; no selection, version substitution, publication of a new pin inventory, or learner download fields | `stageProcessingArtifact`, `stageNative`, `validateNativeProcessingPin`, `requestDownload` | `stages bytes from the exact authorized URL without claiming readiness`; `does not open a transfer or placement for a malformed native pin` |
| D4, MENV-07, install 2352/2360, Task line 94: check length/checksum of the complete file before the staging reader sees bytes; bad complete bytes are erased and never launch | `verifyDownload`, `withProcessingDownload`, `stageNative`; no launcher or readiness interface | `erases a complete bad checksum before the archive reader can see any bytes`; `rehashes the saved prefix and never publishes bytes altered between attempts` |
| D4, Task 94/164, install 2364/2366, stop 2853/2855: owned progress, explicit operation stop and verifiable resume of the same pin; byte count, not readiness | `appendDownload`, `partialName`, `withProcessingDownload`, `validResponse` | `resumes saved bytes with the exact remaining interval after explicit stop`; `preserves a short but valid prefix when the transport ends early`; `checks a complete file kept after stop without downloading it again` |
| D4, install 2360 and stop 2853: no restoration from a different pin or an aliased file, and no append to a mismatched interval | `partialPlacement`, `retireStalePartials`, `validResponse`, `DiscardPartial` | `never reuses an older partial after the authorized pin changes`; `does not resume or erase a hard-linked partial`; `discards the partial on … and makes no implicit retry` |
| D4, Task 164/166 and AC 3: inside the owned profile, no foreign link/path, leave previous working assets in place, never publish interrupted or incomplete staging | `retainDirectory`, `processingAssetLayout`, `portableArchiveParts`, `stageNativeFiles`, `inOwnedStage` | `passes only verified bytes to the archive reader and stages files inside the profile`; `refuses an aliased processing directory before a transfer touches foreign files`; `rejects unsafe archive entry … without replacing a working asset`; `keeps the working asset and no partial executable when staging is …`; `does not treat an empty archive or a missing decoder as an installed asset` |
| D2/D4, MENV-18/24, Task 166, install 2354/2360 and AC 4: distinguish the explicitly authorized hypothetical container path, pass the immutable digest and owned placement only, neither infer a fallback nor claim readiness | `stageContainer`, `stageProcessingArtifact` | `hands only the explicitly authorized immutable image and owned placement to the installer`; `refuses a tagged image or mismatched installer evidence without publishing` |

The structural `profile` argument is the already held and verified directory proof. The caller serializes the admitted change and owns persisted part states, the deciding record and removal. The private download slot is per asset; `search-weights` is the model file, not another environment part. A stage is unpublished until an exclusive placement is filled and promoted; a hard restart can leave an unpublished `pending` placement for the later recovery owner. The raw weights are copied once into the candidate directory, so resource planning must account for both copies while staging. The port sends only the pinned address and refuses automatic redirects; production transport and read-only archive parsing must be wired and verified separately. A controlled image receipt is not a Docker ownership or readiness claim.

Other cited clauses stay with their assigned seams: 01 owns compatibility/selection, 03–05 own process isolation and readiness, 06/07 own the offer and authorization, 08/10/11/14 own stopping, runtime data, removal and restart coordination. The prerequisites for the required real readiness/disposable-chat checks are not established; no real source fetch, vendor process, installation, or stand was attempted by this ticket. No screen applies. Controlled tests use temporary profile assets and transfer/installer edges; none tests vendor behavior.

Coverage follow-up: `refuses to append or erase a partial … after transport starts` covers disappearance or replacement between open and write, `discards an overlong saved file without making a request` covers damaged on-disk framing, and `retains the resumable prefix but does not expose a transport diagnostic` covers an ordinary transfer failure. `refuses an installer stage whose directory became an …` and `does not replace or clean a foreign publication slot` cover the delayed ownership checks before promotion and cleanup.

### Group 1 review corrections

| Rule / finding | Code | Controlled regression |
| --- | --- | --- |
| DSL-90 T5/D4; S02 unknown transfer size | `responseFraming`, `appendDownload`, `ensureVerified`: a null pin length is not an operational gate. Require any applicable framing independently from the checksum; a stored full hash match can be reused. | `resumes an unknown-size pin with observed length …`; `requires a valid checksum even when an authorized pin has no length`; existing length/range/integrity controls. |
| D4, install 2360 and stop 2853; ST02-PUBLISH | `withProcessingDownload` clears only after `inOwnedStage` acknowledges `publish`; a final stop, a failed promotion and unknown promotion leave the verified download. | `reuses verified bytes after … without another transfer` (archive completion, rename failure, and lost rename acknowledgement are distinct boundaries). |
| D4, Task 164; ST02-ERROR | `ProcessingAssetFailure.code` distinguishes `disk-full`, `integrity`, `ownership`, `cancelled`, `transfer-unavailable` and other `unavailable` effects; native diagnostic text and causes are not returned. | Full disk and cancellation while staging, complete bad checksum, foreign placement controls, `retains the resumable prefix but does not expose a transport diagnostic`. |
| D4, stop 2853, AC 2–3; S04 owned paths | Fixed directories and partial files require an exclusive, bounded local receipt binding the held parent, name and physical identity. The in-memory stage retains only directories it created. Selecting a different pin retires only previous downloads with valid receipts; an unproved name-shaped file or directory stays untouched. | `preserves a regular sentinel at an unproved processing location`; `preserves an unproved regular file occupying the exact pin in proven downloads`; `never reuses an older partial after the authorized pin changes`; prior alias, replacement and hard-link cases. |
| Stop/resume; S05 | `requestBody` and `downloadAndPublish` observe stop across awaited effects. Refused or missing range replies preserve the exact partial; only definite integrity or incompatible framing allows owned discard. | `retains a proven prefix when a range request is …`; `discards the partial on … and makes no implicit retry`. |

ST02-OWNDRY deferred: the retained chain and receipts belong to this staging layout under the caller's held profile; the common storage implementation is private and is not imported. Receipts do not replace the profile lock or a later publication/removal record. A crash before ownership evidence is recorded may leave unproved entries; the downloader refuses rather than adopts or erases them.

Separate controls verify that an opened receipt still matches its observation, that a new stage never adopts an unrelated archive directory, and that corrupt complete bytes retained by a stop are rejected without another request. The unknown-size control also exercises a separately framed HTTP response.

### Targeted re-review corrections

| Rule / finding | Code | Controlled regression |
| --- | --- | --- |
| D4/D6, AC 3; ST02-PUBLISH/OWNERSHIP | `pendingAsset` retains exclusive creation and physical identity for archive directories and files. Cleanup unlinks only still-proved files and removes only empty proved directories. Unlisted entries, replacements and ambiguous subtrees remain, including in an installer stage; `withProcessingDownload` retains the verified bytes after staging failure. | `preserves an … and the verified download when staging fails` (unexpected directory, unlisted nested entry, and replacement for a staged file). |
| D4/D6, AC 2; S02 residual | `readAssetFraming` binds a separately observed HTTP total to the exact owned partial, never changing the descriptive pin. `requestBody` sends an open-ended range if no total was observed, or the exact remaining interval otherwise. Check returned `Content-Range` against the requested start and any known total. If the origin ignores the range or explicitly refuses it with `416`, compare the replay to the saved prefix before appending, without truncating it. SHA-256 is mandatory before staging. | Exact range assertions with and without initial `Content-Length`; conflicting total and ambiguous receipt refusals; ignored/refused range, conflicting replay, and full replay interrupted by stop, stream failure or short EOF. |

Final S02 control: `appendDownload` rejects an overlong full replay without retiring the saved partial or its framing. `preserves the framed prefix when a full replay overruns before or after appending` proves the next exact range in both cases and completes only after checksum verification. Direct transfer corruption and checksum mismatch retain their existing handling.
