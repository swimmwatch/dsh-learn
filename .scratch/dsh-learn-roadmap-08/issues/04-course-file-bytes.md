# 04: Stream verified course-file bytes

**What to build:** Read a whole file or an exact byte selection from the owning course, ending the read if the learner disconnects, without weakening the existing full stored-text read.

**Blocked by:** None (can start immediately).

**Status:** resolved

## Inputs and boundaries

- [Spec D2/D4](../spec.md#L53-L55), [verified range and disconnect contract](../../../docs/contracts/reading.md#L1210-L1244); [shared storage owners](../../../docs/ARCHITECTURE.md#L64-L82), [buffered file read](../../../packages/learn/src/host/storage/read-course-file.ts#L15-L73), [owned placement](../../../packages/learn/src/host/storage/verified-course-file.ts#L27-L69), and [record-backed text integrity](../../../packages/learn/src/host/reading/storage/stored-text.ts#L52-L64).
- Storage receives profile/course-bound proof, immutable metadata including size, a whole or exact offset/length selection and cancellation. It reports the existing typed file errors and yields a cancellable bounded body after verification. Do not move HTTP headers, identity rules or range parsing into Storage. Keep the existing buffered read for its current text/recovery callers; reuse ownership and descriptor verification rather than a second path resolver.

## Screens and snapshot paths

None built; this is the owned Storage side of the [file contract](../../../docs/contracts/reading.md#L1193-L1244).

## Expected changes

New `packages/learn/src/host/storage/stream-course-file.ts`; `packages/learn/src/host/storage/verified-course-file.ts` only if sharing descriptor checks at their existing owner; new `tests/integration/course-file-stream.test.ts`. No changes to the HTTP adapter or feature composition. Use the existing test-owned temporary file/store boundary. Estimate: ~12–18 KB input, 5 code references, ~200–260 changed lines across up to 3 files.

## Acceptance criteria

- [x] Open only the verified course-owned file and check identity/size and exact selection on the descriptor before returning bytes. Reject unreachable or altered placement with existing typed file reasons, not a fallback to raw paths.
- [x] The stream is bounded for full and range delivery, respects cancellation/backpressure at the owned boundary and closes the descriptor on completion, failure and cancellation; an incomplete read never looks like a complete answer.
- [x] Preserve existing full StoredText checksum/length verification and range policy. Test actual owned byte selection once against a temporary fixture and model the other product outcomes at the existing boundary, with no HTTP carrier, cryptographic primitive or filesystem vendor tests.

## Comments

### Implementer rule check

| Rule | Code | Test or existing evidence |
| --- | --- | --- |
| D4 / file contract checks 1–4: admission and range parsing stay outside common storage. | `openCourseFile` takes a bound placement and exact selection; no transport or composition files changed. | `rejects invalid bounds without substituting a complete body` checks the storage invariant, not HTTP policy. |
| D4 / file contract check 5 / owned placement: require the matching profile/course proof and canonical placement before opening; verify the descriptor against the owned regular-file identity. No raw path fallback. | `openCourseFile` calls `ownedCourseFile` and `placement.verify(opened)`, which matches the descriptor to the regular file checked at the path. | `refuses misplaced, lost or wrong-size course files before exposing a body` exercises different store proof at the same owned fixture path. |
| D4 / file contract 503: missing and wrong-size placement do not yield a body; preserve typed reasons. | `openCourseFile` validates the recorded byte count, compares both sizes, closes on verification failure and uses `fileAccessError`. | `refuses misplaced, lost or wrong-size course files before exposing a body` asserts `unreadable`, `altered` and `missing` outcomes; `invalid recorded byte size is classified as altered`. |
| D4 / file contract 200/206: whole or exact selection, within the verified size; inspect only a bounded prefix from the same descriptor. Each capability supplies one stream. | `fileBody.readPrefix`, `fileBody.stream`, positional `readExact`. | `reads a bounded prefix and the exact selected bytes from one owned file`; `rejects invalid bounds without substituting a complete body`; `an empty owned file produces no prefix or body bytes and closes`; `a second selection is refused without disturbing the first`. |
| File contract body failure and disconnect: do not advance a paused consumer; close on completion, failure, cancellation or explicit disposal; short reads fail instead of completing. | Pull-only `fileBody.stream`, `readExact`, shared idempotent `close` and signal-driven `stopBody`. | `disconnect stops a whole-file read that is paused between chunks`; `premature EOF fails the body rather than returning a partial selection`; `consumer cancellation releases a body before its first read`; normal completion in `rejects invalid bounds without substituting a complete body`. |
| D2 / buffered read / stored-text integrity: keep full text size, checksum and code-point length and existing range/recovery behavior. | `read-course-file.ts` and `stored-text.ts` unchanged; new stream path is separate and reuses the architecture's placement owner. | Existing `requires both the reference checksum and exact code point length on full read`; aggregate check retains old cases. |

Review correction: the fixture supplies a wrong recorded size and a never-created owned file instead of truncating and unlinking live files to model admission failures. The one post-open truncation stays: it checks our short-read classification after successful descriptor verification, not the pre-open case. The paused-disconnect test demonstrates abort between chunks, not absence of read-ahead. For the latter, [`fileBody.stream`](../../../packages/learn/src/host/storage/stream-course-file.ts#L68-L106) sets `highWaterMark: 0` and calls `readExact` for body bytes exclusively in `pull`. The approved seam does not expose descriptor reads; no timing probe, vendor stream test or new seam was added.

- 2026-12-27 — Group 1 recheck: no critical/major findings. Retain one Standards minor (real temporary-file short-read case, which tests our error after descriptor admission) and one Spec minor (no independent paused/no-read-ahead assertion; verified by source). Closing either via descriptor injection would add a test seam, not product behavior. The full corrected [group check](../map.md#group-1-outcome) passed with unchanged floors.
