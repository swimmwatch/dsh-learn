# 16: Prove the production archive excludes the sample

**What to build:** Inspect a real production archive offline using existing package tests; verify the fixture and its internal/sample command do not leak into the product. No runtime or packaging framework change.

**Blocked by:** [14](14-seed-disposable-course.md) (the fixture package/content identities are established there; 15 adds only stand-local command behavior).

**Status:** resolved

**Kind:** Offline archive evidence only, D7/T5 (story 14).

**Inputs:** [D7](../spec.md#L40), [T5 and existing archive seam](../spec.md#L52-L54), [Task sample acceptance](../../dsh-learn-roadmap/issues/60-write-and-recover.md#L128); [existing archive test](../../../tests/tooling/package.test.ts#L187-L228); [product manifest](../../../packages/learn/package.json#L12-L53); 14's [fixture package name](../../../tests/fixtures/sample-course/package.json#L2), [Loader ID](../../../tests/fixtures/sample-course/cordis.patch.yml#L1-L4), and [sample text and course identities](../../../tests/fixtures/sample-course/sample.ts#L20-L40).

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `tests/tooling/package.test.ts`, this record. Append assertions to the existing pack check; do not repack in a duplicate test.

- [x] Use the existing package test/check to verify our archive configuration: no fixture plugin, fixture dependency/content or public sample operation. Failure points to our manifest/build inputs or fixture placement, not the packer. Add a narrow assertion only where existing validation does not already catch the leak.
- [x] Run the existing package check after all slices merge, including 15, without installing to a profile or starting DSH. Report the exact archive/build identity separately during the deferred live check.

**Decided by Dot:** 2026-12-26 12:42 MSK — apply the [standing test rule](../map.md#decided-by-dot-test-scope) and reuse the required archive check. Do not pack a second time in a duplicate test or test package tooling.

## Comments

| Rule | Code | Test |
| --- | --- | --- |
| D7/T5, Task sample acceptance: no fixture plugin or dependency | [Learn package exports, files and dependencies](../../../packages/learn/package.json#L12-L53) and [fixture Loader ID](../../../tests/fixtures/sample-course/cordis.patch.yml#L1-L4). | `the archive keeps the SQLite route private and the disposable sample out`: [existing file and patch checks](../../../tests/tooling/package.test.ts#L195-L228); [fixture path and `dsh-learn-sample-course-fixture` marker](../../../tests/tooling/package.test.ts#L230-L250) also catch an allowlisted fixture or a manifest dependency. |
| D7/T5, Task sample acceptance: no sample course or content | [Product-only Host and Client build inputs](../../../scripts/build.ts#L36-L70); [fixture course and content](../../../tests/fixtures/sample-course/sample.ts#L20-L40) and [revised short lesson](../../../tests/fixtures/sample-course/publication.ts#L25-L28). | In the same archive case, [independent literal markers](../../../tests/tooling/package.test.ts#L230-L250) cover the course identity, title and distinctive text from both placements, including the revised short lesson. The same scan decodes `\uXXXX` escapes. |
| D7/T5: no sample command or public operation to write the sample | [Stand-local request](../../../scripts/stand/sample-course-ipc.ts#L4), [Host-only injection](../../../packages/learn/src/host/index.ts#L49-L56), [undecorated internal methods](../../../packages/learn/src/host/rpc.ts#L10-L22) and [public exports](../../../packages/learn/package.json#L12-L24). | The same archive case rejects `change-sample` in all entries and [checks public declarations and Web bundle](../../../tests/tooling/package.test.ts#L251-L257) for the internal publication/readback methods. Reuse [existing Remote export and artifact assertions](../../../tests/tooling/rpc-fixture-package.test.ts#L139-L145); the internal service itself is not forbidden in the Host implementation. |
| T5: reuse the existing archive seam, not a second pack test | [Existing build and test in the required gate](../../../package.json#L19-L25). | The [same real archive](../../../tests/tooling/package.test.ts#L187-L196) feeds all ticket assertions in `pnpm run check`. No added pack invocation, packer test or runtime/configuration change. |
| T5: package check on the merged Group 8 tip, then exact installed build identity separately | [Existing package command](../../../package.json#L25) and [deferred Linux stand evidence](../map.md#deferred-product-evidence--not-an-implementation-ticket). | `pnpm run check:package` passed (exit 0) on merged `f8a72f3d2573a6a628a3614476338f02143042d7`; integration evidence is in `.local/task-runs/dsh-learn-roadmap-60/group-8-merge/package.{stdout,stderr,exit}`. The correction uses the real archive case in `pnpm run check` for the added markers, not another standalone pack. Step 6 installed identity and CI are separate. |

- 2026-12-26 (UTC) — Implementation `624be63338a01da326390babe81a3fbe42cbe8c2`. The first aggregate failed formatting before packaging; the rerun passed, including 11/11 existing package tests. Both original reviewers verified the added markers on `ce2ea69b996fe9d8893cb62fd05fac014f15270d`. Its full check passed 618 node/client + 41 offline and 807/807 branches, including 11/11 package tests in the same archive run. No installed-product claim.
