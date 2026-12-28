# 02: Stage authorized, verified assets for a processing part

**What to build:** Stage assets of an authorized exact route without launching them, retaining resumable partials and admitting only verified, owned output. Returns owned staging/install evidence for update, resume and removal.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Seam:** Drive owned transfer and staging with exact pin-shaped fixtures; production pin selection belongs to 01.

**Inputs:** [Spec D2/D4](../spec.md#L48-L53) and [managed assets](../spec.md#L69-L74); [Task edge cases/test scope](../../dsh-learn-roadmap/issues/46-processing-environment.md#L89-L100), [testing](../../dsh-learn-roadmap/issues/46-processing-environment.md#L161-L167); [install checksum/resume](../../../docs/contracts/creation-materials.md#L2352-L2366) and [stop](../../../docs/contracts/creation-materials.md#L2851-L2855).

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
