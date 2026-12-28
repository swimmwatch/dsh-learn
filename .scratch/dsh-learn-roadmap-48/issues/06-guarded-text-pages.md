# 06: Authorize each first and offset page of stored text

**What to build:** A known-local or demonstrably consented chat can read a version in fragments. An unproved recipient or consent cannot receive even the first fragment, including on an offset page after a model switch.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** resolved

**States/boards:** Eligible known-local/matching external, `consent-required`, `entity-not-found`, `content-unavailable`; `nextOffset`/`resultNumber`. No screen/state ID or board.

**Inputs:** [Spec D4](../spec.md#L57), [Task disclosure cases](../../dsh-learn-roadmap/issues/48-add-materials.md#L163-L176), [area boundary](../../../docs/contracts/creation-materials.md#L13-L16), [read text](../../../docs/contracts/creation-materials.md#L319-L353), [consent record](../../../docs/contracts/entities/materials.md#L456-L490) and [provider notice lookup](../../../packages/learn/src/host/reading/index.ts#L46-L60).

**Expected changes:** New `packages/learn/src/host/materials/service/{read-material-page,authorize-material-output}.ts`, new `packages/learn/src/host/materials/tools/material-recipient.ts`, new `tests/host/materials/read-material-page.test.ts`. Plan: about 15 KB, 6 code inputs, 265–315 changed lines / 4–5 files.

## Acceptance criteria

- [ ] Gate initial and every offset release on native current-recipient evidence: known-local or matching current consent for exact external recipient, purpose and bytes/content scope. No guessed locality, consent lifetime, new grant action or provider-label shortcut.
- [ ] Unknown, absent, expired, revoked or mismatched evidence returns literal `dsh-learn/consent-required` with `purpose: 'material-processing'`, label or `null` and no protected data in either response form. Receipt of learner input or provider notice does not grant consent.
- [ ] Default version/offset/limit follow the contract; use real placements, version gaps, framed limit and `nextOffset`. Preserve typed missing/unavailable outcomes and `resultNumber` changes without reconstructing from memory.

**Verification:** Existing typed read/tool seam with synthetic authorized and refused cases, including recipient/consent changes between offsets. If installed trust evidence is absent, keep native refusal and report it; a fake is not proof of native eligibility. Cached `more` is ticket 11.

## Comments

- 2026-12-28 — Resolved in G2: `f78524d1`, corrected at `fecdb0a4`. The same Spec
  reviewer closed terminal-page result identity. Installed native APIs did not prove
  current recipient locality or applicable consent; the default refuses without loading data.
  Allow cases use trusted synthetic inputs only. `more` remains in 11.

Implementer self-check at the unregistered typed tool seam. Each test below is in
[read-material-page.test.ts](../../../tests/host/materials/read-material-page.test.ts).
The pinned Agent model selection describes the next step's choice, not delivery locality or
an already-prepared call. The native tool step describes tool entries, not recipient and consent
evidence. The default therefore refuses before consulting storage. Only the trusted test
substitutes demonstrate positive releases. Ticket 11 owns guarded overflow continuation and
ticket 19 owns tool registration/adapter composition. No screen or board applies.

| Rule | Code | Test |
| --- | --- | --- |
| D4, Task 48 disclosure, MAT-102/133/134: provider notice or already-sent learner input is not current-recipient evidence; do not infer locality | [`bindMaterialTextRead`](../../../packages/learn/src/host/materials/tools/material-recipient.ts), [provider notice lookup](../../../packages/learn/src/host/reading/index.ts#L46-L60) | `refuses the native path when the caller has only a provider notice` |
| D4, MAT-96/112/138 and `ConsentRecord`: local proof requires no consent; otherwise only current matching material-purpose evidence for the exact external identity and version-result content scope counts | [`authorizeMaterialOutput`](../../../packages/learn/src/host/materials/service/authorize-material-output.ts) | `known-local evidence releases the current version and preserves the stored place and pin`; `refuses … on both initial and later releases` |
| D4, Task 48 disclosure and MAT-100/112: re-read evidence after storage on every first or offset page; no consent creation, lifetime invention, handler fallback or old snapshot authority | [`bindMaterialTextRead`](../../../packages/learn/src/host/materials/tools/material-recipient.ts) | `refuses … on both initial and later releases`; `reads authority after storage, without disclosing stale or changed result content` |
| D4 and disclosure boundary: typed `consent-required` with purpose and safe label or null; no data in the typed details, rendered refusal or raw failure fallbacks | [`bindMaterialTextRead`](../../../packages/learn/src/host/materials/tools/material-recipient.ts), [`CourseToolError`](../../../packages/learn/src/host/library/tools/course-tool-error.ts) | `refuses … on both initial and later releases`; `validates fragment offsets, version and limit before repository work, and sanitizes failures` |
| Text input: current or newest version by default, requested existing version exactly, offset 0, limit 20/range 1–50, no sorting, search or course fallback | [`readMaterialPage` and `materialPageWindow`](../../../packages/learn/src/host/materials/service/read-material-page.ts) | `known-local evidence releases the current version and preserves the stored place and pin`; `selects latest when no version is current, respects an explicit version, and keeps all gaps`; `validates fragment offsets, version and limit before repository work, and sanitizes failures` |
| Text response, MAT-04/41/49/86/87 and KB-13: use stored order, version, locations and flags; expose all version gaps with null search metadata and no images | [`materialPageWindow`](../../../packages/learn/src/host/materials/service/read-material-page.ts) and [`fitPage`](../../../packages/learn/src/host/materials/tools/material-recipient.ts) | `known-local evidence releases the current version and preserves the stored place and pin`; `selects latest when no version is current, respects an explicit version, and keeps all gaps` |
| D4, MAT-23: retain data-only framing, measure the complete escaped answer against 40,000; return correct next offset or null and no unguarded course continuation for a single oversize page | [`boundedToolPage`](../../../packages/learn/src/host/library/tools/course-tool-answer.ts) and [`fitPage`](../../../packages/learn/src/host/materials/tools/material-recipient.ts) | `bounds the framed response including JSON escaping, and never caches an oversized answer` |
| D4 and text repeat contract: a later page exposes the newly confirmed result after fresh proof. An empty terminal page from a formerly offered offset carries the confirmed version/result and restart-at-zero hint in the existing trusted lead, not in new JSON fields. A refusal has no identity or text. | [`materialPageWindow`](../../../packages/learn/src/host/materials/service/read-material-page.ts), [`fitPage` and `bindMaterialTextRead`](../../../packages/learn/src/host/materials/tools/material-recipient.ts) | `identifies a shorter authorized result at a formerly offered terminal offset`; `renders a new result number after a fresh authorized offset read`; `reads authority after storage, without disclosing stale or changed result content`. |
| Text errors and MAT-125: missing placement/version is distinct from missing, altered or erased result; unavailable content is not guessed, and only validated identifiers survive error reporting | [`readMaterialPage`](../../../packages/learn/src/host/materials/service/read-material-page.ts), [`CourseToolError`](../../../packages/learn/src/host/library/tools/course-tool-error.ts) | `keeps canonical missing, erased and mismatched read outcomes at the tool boundary`; `redacts a malformed composite version suffix …` |
| Text operation is read-only and does not ask a question or emit an event | [`MaterialTextReadPorts`](../../../packages/learn/src/host/materials/service/read-material-page.ts), [`MaterialOutputEvidence`](../../../packages/learn/src/host/materials/service/authorize-material-output.ts) | All tool-seam tests supply only placement, stored snapshot and synchronous read-only evidence |
