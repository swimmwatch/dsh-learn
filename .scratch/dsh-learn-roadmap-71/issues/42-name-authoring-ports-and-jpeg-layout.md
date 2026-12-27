# 42: Name the remaining Authoring interfaces and JPEG layout

**Status:** ready-for-agent

**Blocked by:** [02](02-own-course-change-contract.md), [07](07-name-admission-format-bounds.md), [24](24-name-startup-recovery-phases.md), [27](27-prune-publication-fixtures.md)

**Second-pass findings:** AC-AU-1/2/3, minor (checklist 6/7/9/16/20). JPEG validation and traversal still spell one frame layout twice; the touched marker interval has unnamed endpoints. Authoring storage types select collaborator roles by parameter index, and the existing icon/save stages still take five or six positional values after the outer workflow change. No runtime defect was found.

## Expected write set

- `packages/learn/src/host/authoring/tools/course-icon-format.ts` (reuse exact frame layout and name the existing marker interval only).
- `packages/learn/src/host/authoring/storage/course-inventory.ts` and `packages/learn/src/host/authoring/storage/bind-authored-publication.ts` (named internal collaborator types only).
- `packages/learn/src/host/authoring/service/update-course.ts` (name the existing internal icon and save stage inputs).

## Acceptance criteria

- [ ] Preserve every JPEG read, accepted/rejected format, boundary and guard order. Keep the range endpoint distinct from the equal-valued baseline marker identity and use the exact same layout for validation and traversal.
- [ ] Use existing named types or a narrow local structural collaborator without broadening the storage shape, inventing an adapter or changing a public interface. Preserve publication admission, lock, phase/cancellation, first confirmed write, readback and event order.
- [ ] Verify existing JPEG and metadata-update owned fixtures and unchanged aggregate, including exact reopen and ordered/cancelled outcomes. No vendor or real fault reenactment. Same reviewer checks only these findings and changed lines.
