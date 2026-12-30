# 04: Restore and reset a choice draft

**What to build:** The learner can reopen the same exercise with the saved choice and order, or start over without changing past results. The native read returns only the options for that shown variant and never reveals the key or substitutes an answer from an older version.

**Blocked by:** 03, DSL-12.

**Status:** ready-for-agent

## Inputs and boards

- The B/C contracts are defined in the spec; the grader is not called by draft saving. Apply the [per-file DSL-47 rule](../map.md#gated-groups) where this ticket overlaps.
- [Spec D](../spec.md#L58-L63), [DSL-12's ownership](../../dsh-learn-roadmap/issues/12-continue-where-left.md#L29-L41), [`saveDraft`](../../../docs/contracts/exercises.md#L20-L54), [`resetDraft`](../../../docs/contracts/exercises.md#L105-L151), [autosave](../../../docs/contracts/conventions.md#L468-L484), [record upgrades](../../../docs/contracts/entities/persistence.md#L135-L142) and [learning write order](../../../docs/contracts/entities/persistence.md#L186-L195).
- S5/S6 read and `selection-retained` receive data from this ticket. [Exact references](../map.md#design-evidence) include retained `6355b972-e08b-8059-8008-f1051e8aa63b` / `6355b972-e08b-8059-8008-f1051e8ac08f` and C-16. No visual or UI routing work here; missing desktop loading images belong to 07.

## Expected file writes after the gate

- Recheck and extend the DSL-12 `getStep`/choice content and draft owners. Known reconciliation paths: `packages/learn/src/host/reading/service/step.ts`, `packages/learn/src/host/reading/storage/step-content-record.ts`, the confirmed owner of `saveDraft`/`resetDraft`, and `packages/learn/src/host/{rpc.ts,types.ts}` only for required native registration/shape. No parallel draft store.
- Use one coordinated strict record inventory in existing storage. Confirm `packages/learn/src/host/storage/{native-domain.ts,record-formats.ts,generation-history.ts}` against both prerequisite results before edits there. Cover choice payload extensions and the Task's variant/submission/closed records with the confirmed version and generation rules; 05 consumes this inventory and owns the submission lifecycle. Names and generation of prerequisite-owned files are not fixed here.
- Use the native RPC seam in `tests/integration/library/native-rpc.test.ts` and the existing storage integration/tooling seam for the affected generation/record changes. Retain the current owner rather than creating duplicate scaffolding or altering shared Russian fixture/panel files. Pin the exact affected files to the resulting base before opening 04.

## Acceptance criteria

- [ ] `getStep` reads the permitted version and returns the shown variant, public fields and order without key, notes or comments before a result. For shuffle/subset, first read creates the variant; fixed full lists use no variant record. With a draft, its variant wins.
- [ ] The existing save path accepts and restores choice IDs including empty choice across reload/restart without spending an attempt. An unconfirmed save is not reported as saved, a stale revision cannot overwrite a newer draft, and a previous-version answer is not prefilled in the new form. Use the existing DSL-12 timing and conflict contract.
- [ ] «Начать сначала» uses the read revision, resets only the form and keeps attempts and points. Where a variant is due, variant precedes the draft; interruption preserves the prior draft/order (or gives the new empty form without a draft), and repeating the revision returns the confirmed form rather than drawing again.
- [ ] Choice record extensions follow the strict native generation/version fence without breaking the existing text kind or rewriting unreadable data. Distinguish unreadable draft/content and newer course as specified, and preserve native reset/diagnostic error behavior.

## Evidence

On the existing temporary-store and native RPC seams, witness public projection/order, confirmed read/save and reopen, stale two-window revision, repeated reset and interruption between its writes, unreadable records and newer format. Use the existing native generation witness only for changed inventory/shape. Panel evidence for in-memory input and recovery presentation stays with 06. Status: planned, not run.
