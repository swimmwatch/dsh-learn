# 03: Admit and answer course-file requests

**What to build:** Return only the course file the admitted owner may read, with correctly scoped bytes, ranges, and protective headers.

**Blocked by:** None (can start immediately).

**Status:** resolved

## Inputs and boundaries

- [Spec D4 and adapter checks](../spec.md#L55), [HTTP contract](../../../docs/contracts/reading.md#L1193-L1244), [route admission and file responses](../../../docs/contracts/conventions.md#L649-L703), [download filename](../../../docs/contracts/conventions.md#L722-L729), [CourseFileRecord](../../../docs/contracts/entities/course.md#L572-L602). See [Preparation native API evidence](../../dsh-learn-roadmap/issues/08-text-step.md#L166-L169); re-read installed public declarations, not the running profile.
- [Existing verified metadata read](../../../packages/learn/src/host/reading/storage/course-file-repository.ts#L46-L64), [audience, role and size](../../../packages/learn/src/host/reading/storage/course-file-record.ts#L5-L39), [07 diagnostic/active course facts](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L30-L68). Supply one canonical server link projection, for 01/02 via 06. Handler consumes typed course/file facts and cancellable owned byte capability described in the [map](../map.md#groups-and-blocking-edges); no direct unsafe pathname I/O, runtime mount, Connection override or compiled artifact edit.

## Screens and snapshot paths

None built; the file result is consumed by [09](09-source-and-image.md#screens-and-snapshot-paths).

## Expected changes

New `packages/learn/src/host/reading/http/course-file.ts`, `packages/learn/src/host/reading/http/course-file-policy.ts` (response selection as needed), `packages/learn/src/host/reading/storage/course-file-access.ts`, `packages/learn/src/host/reading/model/file-link.ts`, `tests/host/reading/course-file-http.test.ts`. 04 alone owns descriptor I/O; 06 alone owns native registration/integration checks. Estimate: ~25–32 KB input, 7 code references, ~340 changed lines across 5 files.

## Acceptance criteria

- [x] Require native owner before path/query checks, then active same-course browser-audience file and diagnostic gate (icon exception); indistinguishable `404` for missing, foreign, server-only or excluded illustration files. Other typed access and content failures use the contracted status and details; do not replace platform admission.
- [x] Whole/ranged GET and bodyless HEAD implement documented `200/206/304/416`, three single range shapes, multiple-range and stale `If-Range` fallback, access-before-conditional handling, `ETag` and correct length/range headers.
- [x] Closed verified MIME decisions and safe download names use the agreed response policy; emit `nosniff`, full CSP including `sandbox`, and cache/range headers as contracted. No protected-header exception for PDF; links expose no internal paths or checksums.
- [x] Abort stops consumption and cleans up through the verified byte port; after body begins a read failure terminates it. Test the owned handler using typed substitutes for the principal, metadata and byte port, not a second actual HTTP or vendor integration.

## Comments

Self-check at the owned [handler test seam](../../../tests/host/reading/course-file-http.test.ts). Tests use Fetch values in process, typed facts, and synthetic bytes. The installed WebServer and Typert public declarations (DSH `0.3.0-rc.4`) establish the `resource(Request, peer?)` and `peer.principal.kind` shape; they do not prove a running integration. Native registration, admission integration, and public wire declarations remain with 06; physical descriptor verification with 04; client source/image handling with 09.

| Rule | Code | Test |
| --- | --- | --- |
| D4 / conventions 661–664: native admission is upstream; reject a missing or nonowner Peer before address or store use | `createCourseFileHandler` | `requires the admitted owner before validating the file address or consulting the store` |
| Reading 1205 / conventions 665: exact route and lowercase UUIDs, never pathname/filename metadata as an input | `filePath`, `address`, `isCourseId` | `rejects invalid route and query shape before storage` |
| Reading 1206/1231: optional `download=1`; product `400` carries structured issues | `address`, `problem` | `rejects invalid route and query shape before storage`; owner-admission case |
| Reading 1222/1234: absent and draft course return `404 course-not-found` before file lookup | `bindCourseFileAccess`, `selectCourseFile`, `accessProblem` | `stops at a missing or unreadable course without consulting file records`; `rejects a draft before looking up file facts` |
| Reading 1236 / conventions 270: deleting course returns `410`, listing only safe cleanup status | `readCourse`, `accessProblem` | `HEAD returns safe product metadata and no error body` |
| Existing 07 facts: unreadable authority stays unavailable, with classified record reason | `bindCourseFileAccess` uses Reading's shared `readCourseState` and `readCourseDiagnostic`; the workflow `selectCourseFile` owns when to check each fact | `stops at a missing or unreadable course without consulting file records`; `uses the installed course diagnostic facts only after file ownership` |
| Reading 1223/1235 / COURSE-46: same-course, same-file, browser audience; indistinguishable `404 entity-not-found` for missing, foreign, server-only. Ordinary browser dataset and answer roles do not require material or image evidence. | `selectCourseFile`, `isBrowserCourseFile` | `masks missing, foreign and excluded file facts alike`; `does not request owning-use evidence for server-only file records`; `links an ordinary browser %s without material or image evidence`. |
| Conventions 705–720 and durable `step-media`: only proven structured images are supported here. Unclassified media, slides and illustrations receive the same `404`; MIME alone proves no permitted use. | `isBrowserCourseFile` shares scoped use checks with link projection; no slide or illustration role is invented. | `withholds unclassified step media rather than relying on its declared image type`; `serves an owned structured image through the ordinary step-media role`; indistinguishable `404` cases. |
| [Material erasure](../../../docs/contracts/entities/materials.md#L119-L131): neither an old link nor retained metadata/bytes authorizes serving from the first erased record. Both material file roles require trusted ownership and a non-erased state. | `bindCourseFileAccess` accepts typed same-opening use evidence; `isBrowserCourseFile` checks the role, course, file and state for both request and link. Tickets 05/06 supply the production evidence, not this slice. | `withholds a retained %s at the first erased record, even with its former link`; indistinguishable `404` cases include absent and mismatched evidence. |
| Reading 1224/1233 / NAV-48: diagnostic `403` after file authorization; icon exception only | `selectCourseFile` | `diagnostic gating precedes a conditional response except for the course icon` |
| CourseFileRecord 572–602 / existing file repository: immutable metadata keyed by course and file; only then verify same-profile placement by capability | `bindCourseFileAccess`, `readCourseFileMetadata` | `binds exact readable records and the same profile proof only when opening bytes` |
| Reading 1225/1237: unavailable placement or bytes return `503 content-unavailable` with ID and reason, including a different size | `fileAccessFailure`, `serve`, `accessProblem` | Placement outcome cases; `refuses verified length disagreement before conditional reuse`; `cleans up a pre-body prefix failure and maps only typed product details` |
| Reading 1238: unavailable store returns `503 storage-unavailable` with reason only | `fileAccessFailure`, `accessProblem` | `maps an unavailable profile and typed backend read failure without exposing diagnostics` |
| Reading 1214 / conventions 697: ordinary `200`, multiple ranges and stale `If-Range` use whole descriptor and exact length | `rangeForRequest`, `selectFileResponse`, `serve` | `uses a whole response when no applicable single range is requested` |
| Reading 1207/1215 / conventions 697: closed, open-ended, suffix `206`, exact offset/length and range header | `byteInterval`, `selectFileResponse`, `serve` | `delivers exactly the selected bytes for` |
| Reading 1216/1220: exact `ETag` can yield bodyless `304` only after admission, course/file/diagnostic and placement | `serve`, `selectFileResponse` | Exact validator case, diagnostic-gate case, indistinguishable `404` cases and size disagreement case |
| Reading 1210/1217: HEAD ignores ranges and never streams; unsatisfied range returns bodyless `416` with `bytes */size` | `rangeForRequest`, `serve` | `HEAD ignores Range and releases its opened file without streaming`; `returns a bodyless 416 for` |
| Conventions 698: after access, media is decided from bounded bytes, not declared MIME; only closed inline formats, SVG as image, no inline HTML in Task 08 | `setFilePresentation`, `binaryType`, `textType` | `uses verified bytes and protects the` representation cases; `selects a closed MIME for` cases. |
| Conventions 699 / spec D4: all product responses get `nosniff` and full sandbox; PDF is a download with the same protection | `courseFileHeaders`, `setFilePresentation` | Representation cases including PDF; `HEAD returns safe product metadata and no error body` |
| Conventions 697/701 / Reading 1214: private revalidation, range advertisement and immutable file-ID validator | `courseFileHeaders`, `selectFileResponse` | Whole response, range and matched validator cases |
| Conventions 700/722–729: explicit and forced attachments, sanitized name, UTF-8 parameter and ASCII fallback | `safeCourseFileName`, `attachment`, `setFilePresentation` | `explicit download uses a localized basename and an independent ASCII fallback`; unknown and PDF representation cases |
| D4/map 21 / browser-only fields: one server open/download projection lists only approved fields and does not reveal path, checksum or server-only files | `projectCourseFileLink` | `projects only approved link fields from verified metadata and owns the download address` |
| Reading 1240/1244 / conventions 703: request abort reaches the same verified file, disposal before transfer, and body failure terminates streaming | `createCourseFileHandler`, `serve` | Probing abort, verified read owner and post-bytes failure cases |
| Reading 1242/1244: read-only per request; do not introduce a writer or global stream queue | `CourseFileFacts`, `bindCourseFileAccess`, `serve` | Exact readable records and verified read owner cases, using read-only substitutes |

- 2026-12-27 — Group 1 standards/spec recheck closed all findings for 03. The Reading workflow owns admission, and the handler and FileLink require the same trusted use evidence for structured images and non-erased material. The full corrected [group check](../map.md#group-1-outcome) passed. 05/06 must supply the actual same-opening evidence before mounting a route; no media exception or PDF header weakening.
