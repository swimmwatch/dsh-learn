# 03: Read the description and topics safely

**What to build:** On the real About page the learner can read the stored description and all topics, understand the current formal result and diagnostic wait, and follow safe links. Missing prose does not hide the rest of the course.

**Blocked by:** [02 — Read the confirmed course and show its summary](02-read-confirmed-summary.md).

**Group:** 3 (parallel with 04)

**Status:** resolved

## Inputs

- [Spec stories 7–15, D3/D6 and AC4–AC7](../spec.md#user-stories) (23–31, 49, 64, 75–78), [Task state and data rules](../../dsh-learn-roadmap/issues/06-course-about.md#business-logic) (50–65, 79–98, 137–138), [CourseDescription](../../../docs/contracts/entities/common.md#coursedescription) (1064–1075), [topics](../../../docs/contracts/entities/course.md#coursetopic) (702–713) and [metrics](../../../docs/contracts/entities/common.md#coursemetrics) (1150–1163).
- ABOUT-06–15 in [About rules](../../../docs/business-logic/library-and-navigation.md#22-правила) (186–195), [COURSE-35/36](../../../docs/business-logic/course-structure.md#L379-L380), [Q39 and captions](../../../docs/business-logic/owner-questions.md#вопрос-39) (223–229; [caption values](../../../docs/business-logic/plan-and-modules.md#готовность-и-подпись-модуля), 296–312), [LIB-48/54–56](../../../docs/business-logic/library-and-navigation.md#12-правила) (57–62), [PASS-04/05/13](../../../docs/business-logic/attempts-scores-progress.md#порог-и-формальное-прохождение) (184–195) and [PRD §11](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (scenarios 14–17; 442–445).
- [Task 08 text and link boundary](../../dsh-learn-roadmap/issues/08-text-step.md#scope) (32–39, 52–56, 92); [DESIGN Markdown/status](../../../DESIGN.md#components) (314–325, 344–350); [glossary](../../../GLOSSARY.md#language) (59–65, 107–117). Use 02's rendering seam and canonical facts. Prefer native MarkdownText and verify the installed public interface before implementing the smallest necessary adaptation. Do not rely on a dropping-HTML default for About's visible-text requirement.

## LIB-ABOUT design

Build the ready description, ordered topics and result/diagnostic content. The null/partial-description, threshold and diagnostic variants reuse the ready page; they have no board ID. Read C-13 and C-14 as component references. Paths relative to the [capture root](../../dsh-learn-roadmap/screens.md#where-the-designs-are).

| State | Board ID | Snapshot path |
| --- | --- | --- |
| `01 Normal / Course 300 / About / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b2c` | `V300-01/cce83b1c-a731-8066-8008-f1042ed81b2c.png` |
| `01 Normal / Course 480 / About / Full content` | `6355b972-e08b-8059-8008-f104ef885052` | `V480-01/6355b972-e08b-8059-8008-f104ef885052.png` (geometry; text from 640) |
| `01 Normal / Course 640 / About / Full content` | `6355b972-e08b-8059-8008-f1051e8c6755` | `V640-01/6355b972-e08b-8059-8008-f1051e8c6755.png` |
| `01 Normal / Course 1440 / About / Full content` | `f8154918-27cf-80ee-8008-f1980f3efcbe` | `V1440-01/f8154918-27cf-80ee-8008-f1980f3efcbe.png` |

**Expected changes:** `packages/learn/src/client/library/{about-content.tsx,about-content-copy.ts}` as registered by 02, and the single product Markdown adaptation, forecast `packages/learn/src/client/reading/safe-markdown.tsx` if the native path alone does not meet the approved view. Own `tests/client/library/about-content.test.tsx`. Keep 02's existing summary input usable on 04's error view; if 08 ships a compatible adapter first, consume it rather than add the forecast file. Do not edit the window, change adapter, state view/copy, locale root or 04's tests. Forecast: about 23–31 KB of document inputs, 5–8 code inputs, and 240–320 changed lines in about 4–6 files, incl. tests and any feature-scoped styling.

**Test seam and failure owners:** Existing `apply(ctx)` with typed successful `CourseView` substitutes and native renderer composition: exact visible section headings, all five captions, empty sections/null description, keyboard-reachable HTTP(S) links and inert literal HTML/script with unsafe links left as text. Fix the presentation in `packages/learn/src/client/library/about-content.tsx` or the product adaptation in `packages/learn/src/client/reading/safe-markdown.tsx` if used, not the vendor. Test points/progress, below/equal/above and unreachable thresholds, and waiting diagnostics through the same seam; failures change `packages/learn/src/client/library/about-content.tsx`. No second native adapter integration or security trials against a real target.

## Acceptance criteria

- [x] Render the five named sections in order when nonempty; an empty section has no heading. For `description: null` show «Описание пока не добавлено» while retaining the summary, all topics and any real program navigation. Never turn a failed read into this success state.
- [x] Show the actual plan topics in order, even when none is prepared. Captions are «Не подготовлен» (including queued), «Подготовка», «Подготовка остановлена», «Ошибка подготовки», or absent for `none`; no action at a topic and no copied readiness figures in prose.
- [x] Headings, lists, emphasis and HTTP(S) links render through the one safe native-based path; other link schemes and raw HTML/script source stay visible as inert text, with no executable DOM or second rendering path for 08. See the bounded literal-copy limitation below.
- [x] Show earned points, formal result and material progress separately from the plan threshold. At/above threshold show «Формально пройден», not 100% by inference. Below threshold use the ordinary label or PASS-13 with the actual prepared maximum and threshold. Remove the unreachable explanation when it no longer applies.
- [x] For an installed course awaiting diagnosis, show the LIB-56 instruction naming the course while keeping About readable and offering no diagnostic action or «Продолжить». Do not write to chat or to course data.

## Comments

### Implementer self-check

| Rule | Code | Test in `about-content.test.tsx` unless noted |
| --- | --- | --- |
| Story 7, D3, AC4, ABOUT-13, `CourseDescription`: display the five stored sections in contract order, followed by plan topics. | `AboutDetails`, `aboutDescriptionSections`, native `SafeMarkdown` | `renders five ordered sections as Markdown and all five canonical caption variants` |
| Story 8, D3, AC4, ABOUT-13/14, COURSE-35: omit empty fields and their headings; only confirmed null means no description. Keep the summary and topics; do not touch available navigation. | `AboutDetails`, `AboutSummary` confirmed-view guard; About navigation remains with the shell | `omits empty and whitespace-only sections without switching to no description`; `a confirmed missing description keeps zero prepared counts and ordered topics`; `a failed read with a library row never claims the description is missing` |
| Story 9, D6, AC4, Task 08 STEP-07 and C-14: use one native path for headings, lists and emphasis. HTTP(S) links are reachable by keyboard. | `reading/index.ts` exports `SafeMarkdown`, backed by `MarkdownText` | `renders five ordered sections as Markdown and all five canonical caption variants`; `keeps only HTTP and HTTPS links actionable and shows raw source as text` |
| Story 9, D6, AC4 and Task 08 STEP-12/edge cases: denied destinations, raw HTML and scripts stay visible as inert text. No automatic external media, host file actions or second renderer. | `SafeMarkdown`: explicit literal HTML, scoped empty delegate, non-HTTP(S) destinations detached before interaction and image openers neutralized before parse | `keeps only HTTP and HTTPS links actionable and shows raw source as text` verifies two HTTP protocols, two non-HTTP protocols the SDK otherwise links, native blocked file/data labels, both Markdown image forms, HTML/script text without those DOM elements, focus and a zero-violation axe-core run in the component seam |
| Story 10, D3, AC5, ABOUT-06/07, COURSE-36, PRD scenario 16 and prepared-module vocabulary: use actual total and prepared counts; do not add sample readiness claims to prose. | `AboutSummary` uses only `counts`; `AboutDetails` only displays stored prose | Null-description case (zero), all-captions case (some), and reachable threshold cases (all) |
| Story 11, D3, AC5, ABOUT-12/13, Q39, `CourseTopic` and module caption values: all plan topics in order with the canonical captions, including queue as `not-prepared` and no caption for `none`; captions are not controls. | `AboutDetails`, `aboutTopicCaptions`; preparedness is not recomputed from readiness or position | Null-description and all-captions cases check topic order and all five caption values; null-description case has Back as the only button |
| Story 12, D3, AC6, ABOUT-08–11 and `CourseMetrics`: show the configured threshold over the full plan maximum, not prepared maximum, separately from points, with no edit action. A draft cannot reach this renderer as a confirmed course. | `AboutSummary` uses canonical metrics; read admission remains in 02 | `keeps points, material progress and result independent $position`; null-description and diagnostic cases assert the only button is Back; 02's Host tests own draft rejection |
| Stories 13–14, D3, AC6, ABOUT-15, LIB-48/54, PASS-04/05/13, PRD scenarios 14 and 17 and glossary: pass at equality or above even with unfinished material, use actual progress, and select exactly one result including the actual prepared maximum for unreachable thresholds. | `AboutResult` consumes `passed` and `thresholdReachable` from `CourseMetrics`; `AboutSummary` displays score and material progress independently | Result table covers equal/above, reachable below even at 100%, and unreachable below with separate actual plan/threshold/prepared values; each case rejects the other result messages |
| Story 15, AC7, LIB-55/56, PRD scenario 15: a recipient waiting for diagnosis can still read About; the instruction names the confirmed course and does not trigger a write or an action. | `AboutDiagnostic`, existing `libraryCourseDiagnosticInstruction` copy; `AboutSummary` has no mutation, action or chat port | `diagnostic wait preserves About and explains what to write without starting any action`; existing navigation tests also assert reads and return only |

Read the four named Light 2295 snapshots at 300, 480, 640 and 1440 px, and the C-13/C-14 sheets. The 480 capture is geometry-only. The summary and the description/topics are siblings for the later wide layout. Base/Claude themes and browser layout are not asserted by these tests. The pinned SDK has no image-disable or URL-allowlist prop. With this adapter Markdown image syntax may become a labeled HTTP(S) link (not a load); Task 08 should revisit this when it adds controlled lesson images, retaining the shared text path. Context7 returned a quota error; the locked SDK public declarations and matching implementation were checked locally.

### Correction self-check

| Rule | Code or decision | Test or direct evidence |
| --- | --- | --- |
| D6, AC4: one shared native-based path for About and Task 08. | [Shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms) now names `client/reading/index.ts` and `SafeMarkdown`. | Existing About component seam: 10/10 passed; the safe-link case checks both direct and reference images without an `<img>` node. |
| D6, AC4: preserve literal raw text; do not allow passive external media. | Keep the fail-closed image-opener guard in `safe-markdown.tsx`. Remaining minor: an exact `![` within literal raw HTML, prose or code gains a U+2060 word joiner; copying code can retain it. Stored source is unchanged. | Locked `MarkdownText` renders absolute HTTP(S) images and has no node filter or image opt-out; `renderCode` only replaces language-bearing fences and does not reach inline code or raw HTML. Restoring text before parsing would reopen image loading; removing image DOM at commit is too late. Revisit with Task 08's controlled media boundary; no second parser or renderer here. |

- 2026-12-27 UTC — Resolved with implementation `87d00dcfc5157619870e992e999265fbf5b969cc` and owner-documentation correction `cbc23adb64b6365ed8d2301f8b706e7baffaff0d`. The Group 3 full review compared `19058f54ab5d9f05536659a1a74a04754b518a6a` with `c19af25aa9cb2c51492c6b662cdb1ec350e464e3`; the same reviewers checked only their findings on `6c3a1a608b01af9430140f7a79c4a3ae26b98885`. Standards verified the shared Markdown owner. Spec retains the literal `![` copy minor above: visible and inert, but copying code can retain the word joiner. Do not trade away the block on passive media; leave it for the controlled rendering work in 08 rather than add a second parser. No critical or major finding remains.
- The exact combined corrected code passed `pnpm run check` (1,436 passed, three skipped; 2,724/2,724 branches; 47/47 offline), `pnpm run check:package`, message lint and whitespace checks. Scoped correction cases 10/10. Initial and correction evidence is retained in `.local/task-runs/dsh-learn-roadmap-06/03/` and the merged and final runs in `03-04/combined/` and `04/correction/` under the same evidence root. No mount, dependency or Host entry change; no stand or browser run.

### Final-group correction self-check

| Rule | Code | Test or direct evidence |
| --- | --- | --- |
| AC7, LIB-56 and the single-owner rule: use the same localized instruction and literal course-title substitution without starting diagnosis or mutating chat. | `AboutDiagnostic` calls `courseDiagnosticInstruction` from `course-items-copy.ts`; it stays read-only and no locale string changes. | Existing `diagnostic wait preserves About and explains what to write without starting any action`; the course-row and program tests continue exercising the same copy. No renderer change; Task 08's documented literal-copy limitation remains. |
