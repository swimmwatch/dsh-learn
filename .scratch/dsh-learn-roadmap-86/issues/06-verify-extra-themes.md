# 06: Verify extra-theme candidates and approval

**What to build:** A verified, explicitly approved set of representative extra themes, or a
precise record of why one cannot be exercised, without delaying Base and Claude Style.

**Blocked by:** None (can start independently when dispatched).

**Status:** ready-for-agent

## Inputs, states and files

- [Spec D6](../spec.md#L185-L194), [exact preparatory candidate sources](../map.md#L54-L73),
  [approval and reuse rule](../../../docs/agents/design-acceptance.md#L60-L66).
- Palette, hard-edge/border and glass/wallpaper witnesses cover only representative changed
  `LIB-LIST`, `NAV-PROGRAM` or `TEXT-STEP` cells selected from the approved stage-2 matrix;
  record the exact applicable state/width before the later run. No new boards or full extra matrix.
- Expected change: this ticket approval/disposition and task-local evidence, no product file,
  test, dependency manifest or lockfile. No theme installation by this ticket. Any approved
  representative run uses the existing disposable browser seam during the later check.

## Acceptance criteria

- [ ] For each representative type, verify exact release/source, compatible load contract for the
  pinned DSH/SDK (including prerelease semantics), modes and applicable licences for assets and
  wallpaper. Declared range and registry `latest` alone are not verified compatibility.
- [x] Reuse approval only for the same compatible release/source; otherwise ask the owner only
  after verification and record the precise approval or exact incompatibility/missing approval.
  Silence is not permission. Record unresolved conditions as `not run` and let Base/Claude proceed.
- [ ] Pass the eligible exact cases and source evidence to 08 for later scoped checks, including
  glass against the actual composited background. Unknown or unapproved cases are not counted
  as accepted, and no package is added or installed here.

## Comments

- 2026-12-30 UTC — G2 source-only receipt: `g2-source-research.md` under the [Task evidence directory](../map.md#shared-run-and-evidence).
  The pinned DSH `0.3.0-rc.4` loader's `includePrerelease: true` rule includes that runtime in all
  three declared ranges. Source-level API checks do not prove archive parity, runtime load or
  effective appearance.

| Witness | Exact registry release and source revision | Source result and open inputs |
| --- | --- | --- |
| Palette | [`dsh-theme-gruvbox@0.2.0`](https://registry.npmjs.org/dsh-theme-gruvbox/0.2.0), `a7935b9ed50a4b2e9e1bc0ec4e255dbdddb487f1` | Four dark variants, no Light. Project and palette are documented as MIT; individual icon/screenshot provenance not verified. |
| Hard angles | [`dsh-theme-brutal-garden@1.3.0`](https://registry.npmjs.org/dsh-theme-brutal-garden/1.3.0), `300dccb79ff0b8165badfc21ba13d6eae5802ead` | Light/Dark. Port and upstream MIT notices both apply to their respective material. Source reports testing on `0.4.0-rc.2`, not this runtime. |
| Glass | [`dsh-skin-liquid-pistachio@3.0.2`](https://registry.npmjs.org/dsh-skin-liquid-pistachio/3.0.2), `213df669da94523532b5d175cd900b2c354555fa` | Light/Dark; crystal and frost variants. Repository MIT; source wallpapers are outside the package's `files` list. Exact wallpaper choice, packaged contents and asset rights remain unverified. |

**Disposition: all three not run; no eligible approved case for 08.** No approval was requested,
and no archive, install, execution or browser observation was made for these candidates. A future
run needs archive/source verification, relevant asset and compatibility evidence, explicit approval
of the same release/source before install, and an exact state and width. Measure glass against the
actual composited background. This disposition does not hold Base/Claude.

### Conditional minimum shortlist for an owner decision

The recorded loader semantics establish **engine-range admission**, not complete load
compatibility. Source provides registration/override hooks for the palette and layered themes;
exact archive/source correspondence, all dependencies and effects on `0.3.0-rc.4`, and applicable
asset rights remain open. No release is verified and approved for a runtime check yet.

- **Palette first:** keep only Gruvbox `0.2.0` Dark Medium (`gruvbox-dark`) for one representative
  changed cell. The [exact port license](https://raw.githubusercontent.com/newbeebird/dsh-theme-gruvbox/a7935b9ed50a4b2e9e1bc0ec4e255dbdddb487f1/LICENSE)
  is MIT; the project credits the original palette as MIT. Do not copy unverified icons or images.
- **Sharp edges, if needed:** keep only Brutal Garden `1.3.0` Light for one representative changed
  cell. Retain the distinct applicable permission notices from the
  [port](https://raw.githubusercontent.com/baracamera/dsh-theme-brutal-garden/300dccb79ff0b8165badfc21ba13d6eae5802ead/LICENSE),
  [upstream](https://raw.githubusercontent.com/baracamera/dsh-theme-brutal-garden/300dccb79ff0b8165badfc21ba13d6eae5802ead/LICENSE-BrutalGarden)
  and [NOTICE](https://raw.githubusercontent.com/baracamera/dsh-theme-brutal-garden/300dccb79ff0b8165badfc21ba13d6eae5802ead/NOTICE).
  Three separately loaded layers may apply only partially; author testing on `0.4.0-rc.2` does
  not establish compatibility here.
- **Glass: defer Liquid Pistachio `3.0.2`.** Project MIT does not establish exact wallpaper rights.
  The source wallpapers are outside the manifest's `files` list and their presence in the archive
  is unverified. The declared Schemastery peer's actual resolution is also unverified. Do not name
  a glass check until the exact authorized wallpaper, selected appearance and composited backdrop
  are established.

**Question to put to the owner once verified, separately for each exact release/source:** “Approve
one disposable check of this theme, in the specified mode, state, and panel width: yes or no?”
Recommend Gruvbox alone first; add Brutal Garden only to cover the distinct sharp-edge case.
No response or missing prerequisite means `not run`; this note requests no installation approval.
Full source links and prerequisites: `g2-owner-shortlist.md` in the Task evidence directory.

### Exact archive verification for the two shortlisted releases

2026-12-30 UTC — Read-only comparison of the two exact npm archives against their registry
`gitHead` source archives. Both computed SHA-512 digests matched npm `dist.integrity`. Every
shipped regular file matched the corresponding source byte-for-byte, including manifest, client
code, embedded CSS, patch, licenses and media. Four repository-only files in each source archive
were not shipped; neither npm archive contained a package-only file. Full SRI and member hashes
are in `g2-archive-verification.md` and `g2-archive/comparison.txt` under the Task evidence directory.
This verifies file correspondence, not publisher signature or runtime compatibility.

| Candidate | Verified archive and declared load contract | License and proposed single cell, if later eligible |
| --- | --- | --- |
| [Gruvbox `0.2.0`](https://registry.npmjs.org/dsh-theme-gruvbox/0.2.0), [source `a7935b9ed50a4b2e9e1bc0ec4e255dbdddb487f1`](https://github.com/newbeebird/dsh-theme-gruvbox/tree/a7935b9ed50a4b2e9e1bc0ec4e255dbdddb487f1) | **15/15 matched**; `engines.dsh >=0.2.1-0` includes `0.3.0-rc.4` under the pinned loader rule. No npm dependencies or peers. Requires the host's locale, settings, theme, React and slot contracts; declarations and relevant APIs were inspected, not mounted. | The archive carries the port's MIT license; the [original palette project's README](https://raw.githubusercontent.com/morhetz/gruvbox/master/README.md#license) declares MIT/X11. Icon/preview/screenshot rights are unverified; do not reuse those assets. **First choice:** Dark Medium (`gruvbox-dark`), ready All Courses (`LIB-LIST`), 640 CSS px panel; exercise ordinary label/surface palette roles, card separation and pager readability. |
| [Brutal Garden `1.3.0`](https://registry.npmjs.org/dsh-theme-brutal-garden/1.3.0), [source `300dccb79ff0b8165badfc21ba13d6eae5802ead`](https://github.com/baracamera/dsh-theme-brutal-garden/tree/300dccb79ff0b8165badfc21ba13d6eae5802ead) | **26/26 matched**; `engines.dsh >=0.3.0-rc.1` includes `0.3.0-rc.4` under the pinned loader rule. No npm dependencies or peers. The host theme contract and relative async loader exist; the token, geometry and component chunks are present, but may apply only partially. Author testing was on `0.4.0-rc.2`. | Pack includes both MIT notices and `NOTICE` for the ported palette, geometry and component treatments. Icon/screenshot rights are unverified; do not reuse those assets. **Second choice only if needed:** Light, ready Python course Program (`NAV-PROGRAM`), 640 CSS px panel; exercise the distinct corners, borders and control separation of module/lesson rows. |

Both proposed cells are planned witnesses in the [existing stage-2 matrix](../map.md#matrix-and-fixture),
not observed extra-theme results. Engine-range admission, exact archive/source correspondence,
available public contract declarations and the applicable code/ported-material notices are now
established. Actual injections, chunk loading, selector effects and effective host compatibility
remain unobserved, and no image-specific clearance is claimed. No theme was approved, installed
or run. Both remain `not run` and are not handed to 08 as eligible. Liquid Pistachio remains
deferred; neither its archive nor wallpaper was examined in this step.

**Owner question once the still-required applicability checks are satisfied:** “Approve one
disposable check of the exact verified Gruvbox `0.2.0` archive, Dark Medium, ready All Courses,
640 CSS px — yes or no?” If the distinct geometry case is still needed, ask separately the same
question for the exact Brutal Garden `1.3.0` archive, Light, ready Python Program, 640 CSS px.
Recommend Gruvbox first; do not ask for bundled approval or treat silence as permission.

### Approved Gruvbox attempt — failed before activation

- 2026-12-30 UTC — The owner approved exactly Gruvbox `0.2.0` from
  `a7935b9ed50a4b2e9e1bc0ec4e255dbdddb487f1`, Dark Medium, ready All Courses, actual 640 CSS px.
  The scoped install of the verified local archive on the retained `43186` stand exited `0`;
  installed manifest and all 15 files matched. The one bare start emitted `stand ready`, with
  the owned listener and HTTP `401` verified. Its exit was not recorded: the capture shell
  failed with `127` after launch. No second start.
- The stock `dsl86-gruvbox-dark-medium` browser selection exited `1` (one failed, one stock skip).
  A modal mask intercepted `Open right sidebar` in `openLibrary`, before selection of a theme
  or opening the Learn pane. Activation, ready list, actual width, next/previous, contrast, axe,
  geometry and the screenshot were **not observed**. This is a setup failure, not a measured
  failure of Gruvbox's pager, a Learn defect, or a pass. The test did not change System mode.
- Removed only the newly installed Gruvbox via the scoped native command (exit `0`); the package
  is absent, the prior selection was verified, and the guarded stop and post-stop port check
  completed successfully. See `g2-gruvbox-640.md` and `g2-gruvbox-640/` in the Task evidence directory.
  No image, retry, extra candidate, or 08 handoff. Brutal Garden remains not run; Liquid Pistachio
  remains deferred. No runtime criterion closed.

### Dark Medium result at 640 CSS px

- 2026-12-30 UTC — The first correction reused the known onboarding Close action. That passed;
  the browser still exited `1` before activation because the test expected the built-in System
  palette token to have a specific parseable representation. No appearance change was made.
  `g2-gruvbox-640-onboarding.md` preserves this result and the successful removal/stop.
- After correcting only that test precondition, the single approved visual cell was reached on
  the same stand. The exact archived package installed (exit `0`, 15/15 matched). Active
  `gruvbox-dark` markers and `#282828` verified the Dark Medium palette. Ready All Courses
  paged `1 → 2 → 1` at 640 CSS px, offsets `0/5/0`, 17 total; pane, header, pager and first
  row geometry were unchanged in the retained samples. Observed contrast passed for the title
  (`10.747:1`), caption (`5.304:1`), page number (`10.747:1`), Next arrow (`10.747:1`), and
  keyboard focus (`7.526:1`). These are this cell's samples, not a full matrix pass.
- **The browser command still failed (exit `1`)**: the capture guard could not verify that only
  allowlisted fixture content was visible. It saved no screenshot. This guard failure does not
  identify unsafe data or establish a product defect. No separate axe receipt was retained;
  do not infer axe acceptance. No repeat or capture bypass. System restoration was verified;
  removed only Gruvbox, verified it absent, and stopped the owned stand (both exit `0`, port free).
  See `g2-gruvbox-640-system.md` and `g2-gruvbox-640-system/`. 06 remains open; other candidates
  and final acceptance remain held.

### Capture refusal disposition and 08 handoff

- The saved browser log identifies the **pre-capture** `safe()` rejection, not a failed screenshot
  call or the post-capture mutation check. [The guard](../../../tests/e2e/dsl86-g1-audit.ts#L1289-L1371)
  combines viewport/pane identity, forbidden elements, fixture text/search, and ancestor/descendant
  paint into one boolean. No per-condition evidence was stored. The previously retained dimensions
  and pagination verify the ready pane but do not distinguish these conditions. The known source
  fixture does not establish that the entire historical crop belonged to it. Refusal cause beyond
  that boolean is **unresolved**; no unknown content was inspected and the guard was not changed.
- 06 requires exact source, applicable rights, compatible load, explicit approval and an eligible
  case handoff. It does not require a separate screenshot or axe replay. **Handoff candidate for
  08 only:** the exact approved Gruvbox `0.2.0` archive from the source above, Dark Medium, ready
  All Courses, actual 640 CSS px. Effective activation, native `0/5/0` pagination, stable measured
  geometry, the five contrast samples and System restoration are supported by the retained JSON.
  The command's exit `1` and missing screenshot/standalone axe receipt remain unchanged. The
  prior audit is not final visual or accessibility acceptance; any applicable missing evidence
  belongs to the single integrated check after DSL-12 and DSL-21, subject to safe capture.
- The approval decision is recorded: Gruvbox only. Brutal Garden remains `not run` (runtime
  applicability and same-release approval not established); Liquid Pistachio remains deferred
  (exact licensed wallpaper and effective glass background not established). These representative
  type gaps remain open, do not hold Base/Claude, and are not passed by the Gruvbox result.
