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
