# 09: Read a static page and mark an original course's missing parts

**What to build:** Show only the accessible main text with actual headings; an original course does not silently follow lesson links or claim to have original exercise checks.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** ready-for-agent

**States/boards:** Static main text, `no-access`, `image-not-analysed`, `speech-not-analysed`, `source-checks-missing`. No screen/state ID or board.

**Inputs:** [Spec D2](../spec.md#L53), [HTML contract](../../../docs/contracts/creation-materials.md#L2967-L2977), [source course](../../../docs/contracts/creation-materials.md#L2998-L3005), [Task 04 chosen parsers and bounds](../../dsh-learn-roadmap/issues/04-material-processing-design.md#L160-L165), [Task fixtures](../../dsh-learn-roadmap/issues/48-add-materials.md#L171-L174).

**Expected changes:** `packages/learn/package.json`, `pnpm-lock.yaml`, new `packages/learn/src/host/materials/model/{read-static-page,original-course-gaps}.ts`, new `tests/host/materials/read-static-page.test.ts`. Plan: about 11 KB, 5 code inputs, 240–290 behavior lines / 5 files plus mechanical lock entries. Acquisition owner alone changes package and lock.

## Acceptance criteria

- [ ] Select `main`, `role=main`, sole `article`, then Task 04's readability fallback. Preserve main text and real headings, code and local places, exclude navigation/comments/script and never execute or fetch subresources.
- [ ] Login/payment/JS-only/no substantive text yields `no-access` with the contracted remedy; media are explicit gaps. HTML processing receives no permission to follow links.
- [ ] For an original course append the `no-access` gap for unadded lessons and `source-checks-missing` for original checks regardless of the supplied file/page's reader. Keep linked binary documents eligible for their respective reader, not HTML fallback.

**Verification:** Use saved synthetic page inputs and the existing ready-text seam; preserve Task 04's chosen `linkedom`/Readability pins and do not replay vendor probes.
