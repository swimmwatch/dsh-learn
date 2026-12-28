# 09: Read a static page and mark an original course's missing parts

**What to build:** Show only the accessible main text with actual headings; an original course does not silently follow lesson links or claim to have original exercise checks.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** resolved

**States/boards:** Static main text, `no-access`, `image-not-analysed`, `speech-not-analysed`, `source-checks-missing`. No screen/state ID or board.

**Inputs:** [Spec D2](../spec.md#L53), [HTML contract](../../../docs/contracts/creation-materials.md#L2967-L2977), [source course](../../../docs/contracts/creation-materials.md#L2998-L3005), [Task 04 chosen parsers and bounds](../../dsh-learn-roadmap/issues/04-material-processing-design.md#L160-L165), [Task fixtures](../../dsh-learn-roadmap/issues/48-add-materials.md#L171-L174).

**Expected changes:** `packages/learn/package.json`, `pnpm-lock.yaml`, new `packages/learn/src/host/materials/model/{read-static-page,original-course-gaps}.ts`, new `tests/host/materials/read-static-page.test.ts`. Plan: about 11 KB, 5 code inputs, 240–290 behavior lines / 5 files plus mechanical lock entries. Acquisition owner alone changes package and lock.

## Acceptance criteria

- [ ] Select `main`, `role=main`, sole `article`, then Task 04's readability fallback. Preserve main text and real headings, code and local places, exclude navigation/comments/script and never execute or fetch subresources.
- [ ] Login/payment/JS-only/no substantive text yields `no-access` with the contracted remedy; media are explicit gaps. HTML processing receives no permission to follow links.
- [ ] For an original course append the `no-access` gap for unadded lessons and `source-checks-missing` for original checks regardless of the supplied file/page's reader. Keep linked binary documents eligible for their respective reader, not HTML fallback.

**Verification:** Use saved synthetic page inputs and the existing ready-text seam; preserve Task 04's chosen `linkedom`/Readability pins and do not replay vendor probes.

## Comments

- 2026-12-28 — Resolved in G2 at `402a7059`, sole package/lock writer. Both review axes
  reported no finding on the parser or its pins. The required mounted-package activation
  exited 0 with HTTP 401. Stopping the isolated stand was refused by its ownership guard
  (including a scoped retry); no second start or reset. See the Task record.

Implementer self-check. All inputs in [read-static-page.test.ts](../../../tests/host/materials/read-static-page.test.ts) are saved, owned synthetic fixtures. No integration with acquisition, format dispatch, tool registration or plugin activation is claimed. Ticket 19 must dispatch confirmed binary files to their readers, call the static reader only for confirmed HTML (or `null` for allowed-without-bytes), and append original-course gaps once, after format dispatch.

| Rule | Code | Test |
| --- | --- | --- |
| D2, HTML steps 2–3, MAT-163: `main`, `role=main`, sole `article`, then Readability; only actual headings establish places, including before/after heading boundaries | [`semanticMain`, `readabilityMain`, `locate`](../../../packages/learn/src/host/materials/model/read-static-page.ts) | `prefers main, removes page chrome and keeps actual headings and code`; `selects … without inventing a place from the page title` |
| HTML steps 2–3, Task 04 evidence: remove scripts, styles, chrome, forms, comments and explicitly hidden markup; parsed content is inert; no network, resource loading, execution or address input | [`prune`, `readStaticPage`, `pagePieces`](../../../packages/learn/src/host/materials/model/read-static-page.ts) | `prefers main, removes page chrome and keeps actual headings and code`; `retains lists, a whole table, and media text without opening embedded sources` |
| HTML step 4, D2: Markdown paragraphs, headings, lists, standalone code and tables; image alternative text and captions are ready text, not recognition; separate image and speech gaps | [`explicitBlock`, `pagePieces`, `locate`](../../../packages/learn/src/host/materials/model/read-static-page.ts) and [G1 fragments](../../../packages/learn/src/host/materials/model/ready-fragments.ts) | `prefers main, removes page chrome and keeps actual headings and code`; `retains lists, a whole table, and media text without opening embedded sources`; `keeps complex visible blocks and their media while dropping empty blocks and widgets` |
| HTML step 5, Task 04 bounds: denied authorized response, sign-in or purchase gate, script-only/empty page, or fewer than 200 visible characters means `no-access` with the file/paste remedy; menu text does not deny access | [`requiresAccess`, `readStaticPage`, `noAccess`](../../../packages/learn/src/host/materials/model/read-static-page.ts) | `reports no access for … without returning closed content`; `accepts 200 code points even when the visible text needs no section`; `a paywalled landmark does not publish even a substantial preview`; `does not invent ready text from a response without substantive main text`; main fixture includes menu sign-in text |
| Original course MAT-18/22/24/165 and D2: do not traverse lesson links; always append two separately named `unknown` gaps regardless of format, leaving reader-specific gaps intact | [`appendOriginalCourseGaps`](../../../packages/learn/src/host/materials/model/original-course-gaps.ts), [`readStaticPage`](../../../packages/learn/src/host/materials/model/read-static-page.ts) accepts HTML text rather than a source/opener | `adds original-course gaps to a saved overview without opening any lesson`; `appends both original-course gaps after an independent file reader’s gaps` |
| HTML step 1: a linked file remains eligible for its own reader; this ticket adds no dispatch or conversion of binary documents | [`readStaticPage`](../../../packages/learn/src/host/materials/model/read-static-page.ts), [`appendOriginalCourseGaps`](../../../packages/learn/src/host/materials/model/original-course-gaps.ts) | Original course tests exercise the HTML seam and independent file-result seam, including a binary lesson link that returns only its visible label |
| Task 04 web fixture decision: exact ISC `linkedom` 0.18.12 and Apache-2.0 `@mozilla/readability` 0.6.0; no new renderer or vendor trials | [Plugin manifest](../../../packages/learn/package.json), [pnpm lock](../../../pnpm-lock.yaml), [public parser imports](../../../packages/learn/src/host/materials/model/read-static-page.ts) | `selects Readability fallback without inventing a place from the page title` exercises the installed adapter end to end; installed package manifests and README/type contracts verified |
