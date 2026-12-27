# 03: Admit and answer course-file requests

**What to build:** Return only the course file the admitted owner may read, with correctly scoped bytes, ranges, and protective headers.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D4 and adapter checks](../spec.md#L55), [HTTP contract](../../../docs/contracts/reading.md#L1193-L1244), [route admission and file responses](../../../docs/contracts/conventions.md#L649-L703), [download filename](../../../docs/contracts/conventions.md#L722-L729), [CourseFileRecord](../../../docs/contracts/entities/course.md#L572-L602). See [Preparation native API evidence](../../dsh-learn-roadmap/issues/08-text-step.md#L166-L169); re-read installed public declarations, not the running profile.
- [Existing verified metadata read](../../../packages/learn/src/host/reading/storage/course-file-repository.ts#L46-L64), [audience, role and size](../../../packages/learn/src/host/reading/storage/course-file-record.ts#L5-L39), [07 diagnostic/active course facts](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L30-L68). Supply one canonical server link projection, for 01/02 via 06. Handler consumes typed course/file facts and cancellable owned byte capability described in the [map](../map.md#groups-and-blocking-edges); no direct unsafe pathname I/O, runtime mount, Connection override or compiled artifact edit.

## Screens and snapshot paths

None built; the file result is consumed by [09](09-source-and-image.md#screens-and-snapshot-paths).

## Expected changes

New `packages/learn/src/host/reading/http/course-file.ts`, `packages/learn/src/host/reading/http/course-file-policy.ts` (response selection as needed), `packages/learn/src/host/reading/storage/course-file-access.ts`, `packages/learn/src/host/reading/model/file-link.ts`, `tests/host/reading/course-file-http.test.ts`. 04 alone owns descriptor I/O; 06 alone owns native registration/integration checks. Estimate: ~25–32 KB input, 7 code references, ~340 changed lines across 5 files.

## Acceptance criteria

- [ ] Require native owner before path/query checks, then active same-course browser-audience file and diagnostic gate (icon exception); indistinguishable `404` for missing, foreign, server-only or excluded illustration files. Other typed access and content failures use the contracted status and details; do not replace platform admission.
- [ ] Whole/ranged GET and bodyless HEAD implement documented `200/206/304/416`, three single range shapes, multiple-range and stale `If-Range` fallback, access-before-conditional handling, `ETag` and correct length/range headers.
- [ ] Closed verified MIME decisions and safe download names use the agreed response policy; emit `nosniff`, full CSP including `sandbox`, and cache/range headers as contracted. No protected-header exception for PDF; links expose no internal paths or checksums.
- [ ] Abort stops consumption and cleans up through the verified byte port; after body begins a read failure terminates it. Test the owned handler using typed substitutes for the principal, metadata and byte port, not a second actual HTTP or vendor integration.
