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
- [ ] Reuse approval only for the same compatible release/source; otherwise ask the owner only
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
