# 04: Stream verified course-file bytes

**What to build:** Read a whole file or an exact byte selection from the owning course, ending the read if the learner disconnects, without weakening the existing full stored-text read.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D2/D4](../spec.md#L53-L55), [verified range and disconnect contract](../../../docs/contracts/reading.md#L1210-L1244); [shared storage owners](../../../docs/ARCHITECTURE.md#L64-L82), [buffered file read](../../../packages/learn/src/host/storage/read-course-file.ts#L15-L73), [owned placement](../../../packages/learn/src/host/storage/verified-course-file.ts#L27-L69), and [record-backed text integrity](../../../packages/learn/src/host/reading/storage/stored-text.ts#L52-L64).
- Storage receives profile/course-bound proof, immutable metadata including size, a whole or exact offset/length selection and cancellation. It reports the existing typed file errors and yields a cancellable bounded body after verification. Do not move HTTP headers, identity rules or range parsing into Storage. Keep the existing buffered read for its current text/recovery callers; reuse ownership and descriptor verification rather than a second path resolver.

## Screens and snapshot paths

None built; this is the owned Storage side of the [file contract](../../../docs/contracts/reading.md#L1193-L1244).

## Expected changes

New `packages/learn/src/host/storage/stream-course-file.ts`; `packages/learn/src/host/storage/verified-course-file.ts` only if sharing descriptor checks at their existing owner; new `tests/integration/course-file-stream.test.ts`. No changes to the HTTP adapter or feature composition. Use the existing test-owned temporary file/store boundary. Estimate: ~12–18 KB input, 5 code references, ~200–260 changed lines across up to 3 files.

## Acceptance criteria

- [ ] Open only the verified course-owned file and check identity/size and exact selection on the descriptor before returning bytes. Reject unreachable or altered placement with existing typed file reasons, not a fallback to raw paths.
- [ ] The stream is bounded for full and range delivery, respects cancellation/backpressure at the owned boundary and closes the descriptor on completion, failure and cancellation; an incomplete read never looks like a complete answer.
- [ ] Preserve existing full StoredText checksum/length verification and range policy. Test actual owned byte selection once against a temporary fixture and model the other product outcomes at the existing boundary, with no HTTP carrier, cryptographic primitive or filesystem vendor tests.
