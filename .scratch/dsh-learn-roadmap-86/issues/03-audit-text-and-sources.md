# 03: Audit text-step readability and saved sources

**What to build:** Evidence that the learner can read the existing text step, reach code and
source controls by keyboard and recover from local read failures without losing the right material.

**Blocked by:** None (can start immediately after Dot dispatches the audit group).

**Status:** ready-for-agent

## Inputs and exact states

- [Spec D3–D4](../spec.md#L113-L155), [matrix and ready roots](../map.md#L25-L41),
  [handoff evidence boundaries](../map.md#L75-L90).
- `TEXT-STEP`: `Sidebar … / 03 text`, `S3 — Текстовый шаг` incl. `Программа скрыта` at 1440,
  `Loading / text`, `Error / text / load` and `navigation-only` where indexed. Use the exact
  [state roots](../../design-preparation-2026-11-17/handoff-state-index.json). Code overflow,
  lazy highlighting, image delay/refusal and the saved-source dialog are separate installed
  witnesses of the existing step, not extra boards. C-04/C-07/C-14 changed portions only.

## Files and existing seam

Only this ticket and ignored receipts change. Relevant read-only sources are the
[Markdown boundary](../../../packages/learn/src/client/reading/safe-markdown.tsx#L33-L49),
[saved-source dialog](../../../packages/learn/src/client/reading/step-source.tsx#L80-L100) and
[link styling](../../../packages/learn/src/client/reading/lesson-styles.ts#L200-L206). Use the
[existing installed text appearance](../../../tests/e2e/text-step-appearance.ts#L21-L73) and
[source recovery/competing navigation](../../../tests/e2e/stand.spec.ts#L3552-L3578). The
[mounted source seam](../../../tests/client/step-source-image.test.tsx#L203-L245) proves Learn's
output, not computed paint; the [mounted stale reply](../../../tests/client/step-material.test.tsx#L628-L658)
does not convert past installed cancellation into installed suppression proof.

## Acceptance criteria

- [ ] Compare the present material and outline surfaces, markers, Next, relevant controls and
  local image states in the four applicable modes. Distinguish same-step reread or outline-only
  failure from new target loading/refusal. Preserve locality, active focus and bounded image layout.
- [ ] For DSL-82, measure native syntax in Base Light/Dark with the loaded SDK, actual colours,
  type and axe counts; measure short tokens individually. Use one Base Light 1440 outline-beside-
  material witness for the shared DSL-82/85 signature and account for both incomplete nodes.
- [ ] Establish Tab/ArrowRight and real horizontal motion before/after lazy highlighting at Claude
  Light 300, and clipped token readability/paint after scroll at Claude Light/Dark 480. At 300/480
  Base Dark and Claude Light/Dark check the actual DSL-85 `scrollable-region-focusable` node and
  continuity. Do not infer it is the earlier `pre` or count unresolved axe as passed.
- [ ] For DSL-84 Claude Light 640, record the exact «Скачать» link, winning ink/background and
  `4.5:1` threshold without rounding; confirm focus return. Do not attribute by matching alias alone.
- [ ] Record Learn/SDK/theme/unresolved ownership and exact not-run cells. No replay of the 22
  DSL-84 captures or DSL-85 pairs, no unsupported input substituting for a current visual pair.

## Comments

- 2026-12-30 UTC — **Not run on the current build.** The [shared G1 start](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#comments) failed before the scoped controls check. The Claude Light 640 «Скачать» link's historical `4.09:1` and focus-return result are not a current measurement or proof of ownership. All material/image and read-recovery observations, Base Light/Dark syntax (including the shared DSL-82/85 Base Light 1440 specimen and both incomplete nodes), Claude Light 300 lazy `<pre>` and Light/Dark 480 clipping remain open. The six scroll-focus cells at 300/480 remain separate from the `<pre>` report until the actual node is identified. No current contrast, focus, axe or pair result; ownership unresolved. See `g1-handoff-index.md` for the exact historical signatures.
- 2026-12-30 UTC — The [one corrected G1 attempt](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#comments)
  reached the browser but failed before material: the native-controls runner expects the legacy
  «Маршрут по кварталу» course, which the named `russian-reading` fixture does not seed. The
  timeout is a runner/fixture mismatch, not a new text-step or theme finding. Claude installation
  verified package files only. The 640 source link, focus return, contrast and axe were not run;
  all earlier gaps remain open. See `g1-retry.md` and `g1-retry/browser.{log,exit}`. No replay.
- 2026-12-30 UTC — **Partial; strict check failed.** The [compatible-fixture run](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#comments)
  measured the native saved-source dialog on an actual 640 px pane in Base and Claude Light/Dark
  on `4a6d44008e570dc3d7441658ddcfc77092294ceb`. The native skin activated and was restored.
  The saved-copy and keyboard focus-return assertions completed in all four modes (Escape in
  Light, close button in Dark); the reduced-motion held-read check preserved the newer input,
  focus and geometry after release. Base Light/Dark and Claude Dark scoped checks reported no
  failure. Claude Light axe reported one `color-contrast` violation for `Learn saved file download`,
  no incomplete checks: `#bf6446` on `#fff`, `4.09:1` reported, `4.096297269479:1` independently
  computed from the recorded pair, below `4.5:1`. The English specimen does not verify the exact
  Russian name or the winning declarations. Ownership remains unresolved. Browser exit `1`;
  `g1-compatible-fixture/browser.{stdout.log,stderr.log,exit}`. No full material/image or local
  refusal/retry matrix, syntax, short-node, lazy-code, clipping or scroll-focus checks completed.
- 2026-12-30 UTC — **Supplemental image witness passed; 03 remains partial/failed.** On
  `d3105a56b40afbdf5567e38edb499ca5afaaf37b`, the [existing legacy image rail](../../../tests/e2e/russian-design-reading.ts#L540-L557)
  passed once (browser exit `0`): 640 actual CSS px, light scheme, ordinary successful native GET
  and decoded 120×80 image, followed by controlled local refusal and successful Retry. Shared
  geometry, reading context and lower controls were retained. Native known-size loading and
  Base skin identity were not asserted; no board pair or source dialog replay. See
  `g1-remaining/legacy-image-t12.json` in the Task evidence directory.
- Source-only attribution for the earlier strict failure: the exact Claude Style `0.24.0` archive
  emits a global plain-anchor override using `--dsw-alias-link` (`#bf6446` in Claude Light), more
  specific than [Learn's primary-label link rule](../../../packages/learn/src/client/reading/lesson-styles.ts#L200-L206)
  when both match. The SDK modal supplies the body portal/card and consumes the layer-2 alias, white
  in that palette. This explains the measured pair without proving the runtime CSS winners or the
  Russian accessible name. Theme is the strongest candidate; **runtime ownership unresolved**.
  No evidence of a Learn/SDK defect and no correction or criterion change. See
  `g1-remaining-source-audit.md` for exact archive declarations and the open cases.
- 2026-12-30 UTC — **Operational contrast failed; exact attribution incomplete.** The current
  Claude Light 640 specimen was the Russian `Скачать: field-notes.pdf` link. On the exact installed
  skin the link was transparent, the first painted ancestor was the white card, and `#bf6446` on
  `#fff` measured `4.0962972694792:1` against `4.5:1`. The identified Claude stylesheet supplied
  the more specific matched ink candidate; duplicate protocol records left the exact foreground
  winner unset, and a background competitor remained unsupported. See `g1-operational/test-evidence/`
  and `claude-light-640-saved-link.json`. No repeat of focus, reduced-motion or image cases.
- 2026-12-30 UTC — **Scoped follow-up confirms the cause of the ink; contrast still fails.** On
  `5bcf4cb9e0f7868d7aac7194cb3f7f61aaa32859`, the retained profile and bare sample reproduced the
  Russian download link in Claude Light at 640 px. The settled foreground winner was the matched
  Claude Light plain-anchor rule from `dsh-claude-style-style` (`color: var(--dsw-alias-link)`),
  outranking the Learn primary-label rule. The transparent link painted `#bf6446` on the first
  opaque ancestor, the white modal card. The winning card declaration was
  `background: var(--dsw-alias-bg-layer-2)`; the browser recorded the native dialog selector shape,
  not the card stylesheet's package owner. Contrast was `4.0962972694792:1` against `4.5:1`.
  This pins the failing ink to Claude Style, not to the Learn declaration, and does not justify a
  Learn override. `g1-operational-followup-bare/03-saved-link/claude-light-640-saved-link.json`
  records both winners and source coordinates. Browser exit `1`; 03 remains open. No repeat of
  successful focus, reduced-motion or image checks; other material witnesses remain pending.

## Draft vendor report — Claude Style

**Draft only; not submitted.** Claude Style `0.24.0` Light: a plain download link on a native
dialog card has **4.0963:1** contrast (`#bf6446` on `#fff`), below **4.5:1** for this 16 px text.

- **Environment:** DSH `0.3.0-rc.4`, Chromium 146, Russian UI, a 640 CSS px Learn panel, and
  Claude Style `0.24.0` Light. Learn archive SHA-256:
  `f114f76a3916fe39a2a0de02f84934ff01ee83e3aff02719ea9b3b4e7b78a571`.
- **Reproduction:** In the standard disposable sample, open `Маршрут по кварталу` → `Содержание`
  → `1.1 Чтение схемы`. In Sources, open the older saved edition of `Полевые заметки: первая редакция`.
  Observe `Скачать: field-notes.pdf` at rest, without hovering. Expected: at least `4.5:1`.
  Actual: `4.0962972694792:1`; the link is transparent and the first painted ancestor is the
  opaque white modal card.
- **Winning declaration:** `color: var(--dsw-alias-link)` in the installed
  `dsh-claude-style-style` stylesheet (ord. 63, recorded declaration range `[0, 90800, 0, 90827]`).
  The matched Light plain-anchor rule outranks [Learn's `color: var(--dsw-alias-label-primary)`](../../../packages/learn/src/client/reading/lesson-styles.ts#L200-L206).
  The receipt stores the normalized selector shape, not the literal generated exclusion selector.
  The card's winning `background: var(--dsw-alias-bg-layer-2)` resolves to `#fff`; the card
  stylesheet's package ownership was not established. The installed theme's winning **ink** is
  established independently of that background attribution.
- **Evidence and source:** `g1-operational-followup-bare/03-saved-link/claude-light-640-saved-link.json`
  in the [Task evidence directory](../map.md#shared-run-and-evidence); the earlier axe evidence is
  `g1-compatible-fixture/browser.stdout.log`. No screenshot was taken in either witness; the
  scoped JSON and sanitized logs are the evidence. See [the exact npm release](https://registry.npmjs.org/dsh-claude-style/0.24.0),
  [its provenance statement](https://registry.npmjs.org/-/npm/v1/attestations/dsh-claude-style@0.24.0),
  [the attested source revision](https://github.com/Nwflower/dsh-claude-style/tree/c904b4bd5053e1f748b4a2df04bb91fc95cedbf2),
  and [the Learn anchor](../../../packages/learn/src/client/reading/step-source.tsx#L80-L99).
  The exact published archive contains the compiled rules and Light palette in `package/lib/client.js`.
- **Request for maintainer triage:** Review the Light plain-link ink against a white dialog card.
  This report does not propose a Learn-specific selector or assign the modal background to a package.
