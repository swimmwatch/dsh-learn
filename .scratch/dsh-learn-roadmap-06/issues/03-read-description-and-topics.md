# 03: Read the description and topics safely

**What to build:** On the real About page the learner can read the stored description and all topics, understand the current formal result and diagnostic wait, and follow safe links. Missing prose does not hide the rest of the course.

**Blocked by:** [02 — Read the confirmed course and show its summary](02-read-confirmed-summary.md).

**Group:** 3 (parallel with 04)

**Status:** ready-for-agent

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

- [ ] Render the five named sections in order when nonempty; an empty section has no heading. For `description: null` show «Описание пока не добавлено» while retaining the summary, all topics and any real program navigation. Never turn a failed read into this success state.
- [ ] Show the actual plan topics in order, even when none is prepared. Captions are «Не подготовлен» (including queued), «Подготовка», «Подготовка остановлена», «Ошибка подготовки», or absent for `none`; no action at a topic and no copied readiness figures in prose.
- [ ] Headings, lists, emphasis and HTTP(S) links render through the one safe native-based path; other link schemes and raw HTML/script source stay visible as inert text, with no executable DOM or second rendering path for 08.
- [ ] Show earned points, formal result and material progress separately from the plan threshold. At/above threshold show «Формально пройден», not 100% by inference. Below threshold use the ordinary label or PASS-13 with the actual prepared maximum and threshold. Remove the unreachable explanation when it no longer applies.
- [ ] For an installed course awaiting diagnosis, show the LIB-56 instruction naming the course while keeping About readable and offering no diagnostic action or «Продолжить». Do not write to chat or to course data.
