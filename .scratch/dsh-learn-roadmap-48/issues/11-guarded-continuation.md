# 11: Recheck authorization on stored-text continuation

**What to build:** A stored-text continuation uses the existing answer framing and snapshot lifetime, but it does not reuse an old release decision and cannot be consumed through the ordinary course cursor path.

**Blocked by:** [06](06-guarded-text-pages.md).

**Status:** resolved

**States/boards:** `more`, valid/expired or wrong-scope cursor, eligible recipient or `consent-required`; no screen/state ID or board.

**Inputs:** [Spec D4](../spec.md#L57), [area boundary](../../../docs/contracts/creation-materials.md#L14-L16), [read continuation](../../../docs/contracts/creation-materials.md#L327-L351), [framing and snapshots](../../../docs/contracts/tools.md#L121-L164); [existing course cursor](../../../packages/learn/src/host/library/tools/course-answer-cursor.ts#L1-L49) and [unguarded path](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L230-L278).

**Expected changes:** `packages/learn/src/host/library/tools/{course-answer-cursor,course-tool-answer}.ts`, new `packages/learn/src/host/materials/tools/material-continuation.ts`, new `tests/host/materials/material-continuation.test.ts`. Plan: about 12 KB, 7 code inputs, 220–280 changed lines / 4 files. Do not edit the registry or Host composition.

## Acceptance criteria

- [ ] Reuse existing same-conversation snapshot/lifetime and framed answer limit. Distinguish purpose/scope so an ordinary course `more` cannot emit material fragments, and a cross-chat, expired or wrong-kind cursor cannot replay them.
- [ ] Recheck ticket 06's current-recipient/consent boundary immediately before each material `more`. A previous allowed page cannot permit output after revocation, expired consent or recipient change.
- [ ] On refusal return the exact `consent-required` details with no content in typed answer, rendered text, error or fallback, while an eligible same-snapshot continuation keeps its original order. Existing ordinary course continuation outcomes do not change.

**Verification:** Existing answer/cursor seam and synthetic storage, clock and recipient facts; one independently asserted normal and refused replay. No separate cursor store, network or live model.

## Comments

- 2026-12-28 — Resolved in G3: ticket head `742d0ef3`; the same Standards reviewer
  closed the rendered-first-frame test finding on `185c84e7`. Per-page authorization,
  expiry and purpose isolation share the existing cursor owner. Native authorization
  remains fail-closed when proof is absent; the positive cases are synthetic.
  Native tool registration stays in 19.

Implementer self-check at the agreed typed answer and tool adapter seams. No screen or board applies.
Ticket 06 could not establish native recipient/consent proof; without an injected trusted proof
lookup both adapters still refuse. Allow cases use synthetic inputs only. Ticket 19 owns wiring
the two unregistered handlers to a live caller and the existing shared answer owner.

| Rule | Code | Test |
| --- | --- | --- |
| Tools framing §§121–164, MAT-23: retain the 40,000-character limit, JSON escaping, data markers and cursor footer; a single oversized fragment can use `more` | [`splitAnswer`, `materialTextOverflow`, `materialMore`](../../../packages/learn/src/host/library/tools/course-tool-answer.ts), [`fitPage`](../../../packages/learn/src/host/materials/tools/material-recipient.ts) | `replays a bounded material snapshot in order under fresh local and external proof` |
| Material read §§327–339, 349: prefer whole-fragment offset pages, preserve the original order and result pin within a continuation; independent offset reads retain the fresh result/restart contract | [`fitPage`](../../../packages/learn/src/host/materials/tools/material-recipient.ts), [`materialPageWindow`](../../../packages/learn/src/host/materials/service/read-material-page.ts) | `replays a bounded material snapshot in order under fresh local and external proof`; `bounds a whole-fragment offset page including JSON escaping`; `renders a new result number after a fresh authorized offset read` |
| Tools snapshot §128: reuse the one-hour same-conversation snapshot and reject a foreign, expired or wrong-kind cursor as `entity-not-found`/`answer-page`; no new expiry on replay | [`CourseAnswerSnapshots`](../../../packages/learn/src/host/library/tools/course-answer-cursor.ts), [`more`, `materialMore`](../../../packages/learn/src/host/library/tools/course-tool-answer.ts) | `rejects crossed kinds and conversations and does not extend the snapshot lifetime`; `denies foreign, expired, unknown and disposed answer pages` |
| D4, material disclosure boundary and §345: check known-local or exact current consent immediately before each valid `more`. Bind proof to the stored result's full data scope and current external recipient/purpose; expired, revoked, missing or different proof cannot replay even a cursor already read successfully | [`bindMaterialContinuation`](../../../packages/learn/src/host/materials/tools/material-continuation.ts), [`materialReleaseRefusal`](../../../packages/learn/src/host/materials/tools/material-recipient.ts), [the 06 data scope and authorization rule](../../../packages/learn/src/host/materials/service/authorize-material-output.ts) | `replays a bounded material snapshot in order under fresh local and external proof`; `rechecks exact current proof on every cached frame without returning any refusal data`; `refuses … on both initial and later releases` |
| D4, material disclosure boundary and §§345–351: no authority retained, no consent creation, no provider inference, no fallback. Refusal returns only `consent-required` with `material-processing` and a safe recipient label or null; no fragments, metadata or data scope | [`AnswerScope`](../../../packages/learn/src/host/library/tools/course-answer-cursor.ts), [`bindMaterialContinuation`](../../../packages/learn/src/host/materials/tools/material-continuation.ts), [`materialReleaseRefusal`](../../../packages/learn/src/host/materials/tools/material-recipient.ts), [`CourseToolError`](../../../packages/learn/src/host/library/tools/course-tool-error.ts) | `rechecks exact current proof on every cached frame without returning any refusal data`; `refuses the native path when the caller has only a provider notice` |
| Ordinary course continuations cannot read material and otherwise keep their answers and outcomes | [`more` and `materialMore`](../../../packages/learn/src/host/library/tools/course-tool-answer.ts) | `rejects crossed kinds and conversations and does not extend the snapshot lifetime`; all [ordinary course answer regressions](../../../tests/host/library/course-tool-answer.test.ts) remain unmodified |

The named material cases are in [material-continuation.test.ts](../../../tests/host/materials/material-continuation.test.ts)
and [read-material-page.test.ts](../../../tests/host/materials/read-material-page.test.ts). The initial
regression failed on the old `needs-continuation` result, then passed with the scoped answer cursor.
The replay tests take over the earlier oversized-page sentinel assertion; the independently
bounded offset-page test still covers the 06 framing rule.

G3 review: `replays a bounded material snapshot in order under fresh local and external proof`
now parses **every rendered** data line, starting at `text`, concatenates the decoded pieces,
and checks the exact independent answer (all fragment metadata, literal text and empty fields).
The original consent/refusal and ordinary-cursor tests still apply; the guard did not change.
