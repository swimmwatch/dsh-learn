# 04: Audit study acknowledgement and progress

**What to build:** Evidence that a learner can distinguish saving, saved, refusal and an
unknown study outcome and read course progress separately from points in the existing UI.

**Blocked by:** None (can start immediately after Dot dispatches the audit group).

**Status:** ready-for-agent

## Inputs and exact states

- [Spec D1–D3](../spec.md#L79-L129), [progress/overlay scope](../map.md#L21-L29),
  [DSL-11 visual references](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L269-L297)
  and [native T5 study/check-status receipt](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L454-L467).
- `STUDIED`: `Pending / mark-studied`, `Saved / material studied`, `Error / text / mark-failed`.
  `REQ-STATUS`: `Overlay / Request status unavailable` at panel 300/480/640/1440, overlay
  268/440 px as indexed. The desktop raster's missing title is not a requirement. Use only the
  study/progress parts of C-13 (`e24280e9-9035-8039-8008-eaad05c12691`) and the exact existing
  marks on library, About, program and lesson. No new threshold, exercise feedback or result logic.

## Files and existing seam

Only this ticket and ignored receipts change. Reuse the existing Russian fixture and DSL-11
native mark/lost-ack workflow, not an invented request responder. Read Learn's [study view](../../../packages/learn/src/client/reading/step-material.tsx#L152-L262)
and [same-operation recheck](../../../packages/learn/src/client/library/window.ts#L970-L1007) only
for attribution, with [mounted step consumer](../../../tests/client/step-material.test.tsx) if a
later eligible fix changes visible output. The coordinator keeps native writes separate from
synthetic presentation and the ordinary read baseline shared with 01–03.

## Acceptance criteria

- [ ] Record the applicable study/overlay states in Base/Claude Light/Dark, using existing
  exact originals. Observe a genuine native mark and its progress effect with unchanged points;
  synthetic projections do not prove that the mark was saved or counted.
- [ ] On lost acknowledgement the existing dialog retains meaningful title, neutral text and
  keyboard focus. «Проверить статус» checks the same operation without resending the mark. A read
  refusal uses local Retry; record any scope not witnessed without claiming it.
- [ ] Observe solid-track contrast, fill, readable metrics and stable placement on affected
  consumers; reuse 01/02 captures on the same baseline where they already prove the presentation.
  Do not repeat a whole host-restart or scoring check to certify a colour.
- [ ] Preserve the actual outcome, unresolved axe or ownership and exact missing inputs. Keep
  the confirmed native effect separate from composition evidence.

## Comments

- 2026-12-30 UTC — **Not run on the current build.** The [shared G1 start](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#comments) failed before the browser. The prior [DSL-11 native mark and lost-acknowledgement receipt](../../dsh-learn-roadmap-11/map.md#t5-product-and-design-check--not-accepted) is historical: its dedicated product runner stayed local. No native mark, same-operation lookup, refusal/Retry, unchanged-points readback or study/progress paint observed here. All applicable widths and modes remain open. The five rev 2351 desktop study/status originals and exact C-13 rev 2351 have no independently verified permitted paths here; the older C-13 is not a substitute. See `g1-visual-inputs.md`. No synthetic write or replay.
- 2026-12-30 UTC — **One native saved mark passed; 04 remains open.** On Base Light 640, the
  operational test sent exactly one authenticated POST for the current unmarked theory step and
  edition. The correlated native response was HTTP `200` and acknowledged the mark. The lesson
  advanced `0/6 → 1/6`; fresh reads confirmed the same studied edition, course progress `1%` and
  unchanged points `0`. Evidence: `g1-operational/test-evidence/`, `native-study-*.json`. Do not
  replay this write. Pending, known refusal, lost acknowledgement and keyboard status recheck,
  other modes/widths, track appearance and exact visual pairs remain open. No native write-control
  rail was available for a lost-acknowledgement test in this scope.
