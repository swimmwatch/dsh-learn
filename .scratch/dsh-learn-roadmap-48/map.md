# DSL-48 ticket map

**Spec approval:** 2026-12-28 — Dot read [the specification](spec.md) and accepted it automatically at `3940dfd1ca678dfba05171a7e55155f8bec827e5`. Parent `openai-codex/gpt-6.2-sol` (`xhigh`) confirmed.

**Gate:** Dot read and approved this map and all 19 tickets at `b7c1b85f`. Groups 1–6 are recorded, 19/19 resolved. The product check and hosted checks on the final PR head remain separate gates.

## Groups and blocking edges

Only direct prerequisites are listed. A dash means no ticket blocker. Within a group the expected write sets do not overlap; multiple tickets in one ownership lane can use separate worktrees when they change separate files. Use the existing Task branch for integration and the route's unpushed ticket worktrees. No ticket changes another Task branch.

| Group | Ticket | Owner | Blocked by | Observable result |
| --- | --- | --- | --- | --- |
| 1 | [01 Shared ready-text handoff](issues/01-ready-text-handoff.md) | Acquisition, with coordinator contract review | — | Pasted text passes through the minimal typed handoff as located ready-text fragments. |
| 2 | [02 Native gap-record generation](issues/02-gap-record-generation.md) | Storage | 01 | A course's durable gap rows and confirmation shape are recognized by the current inventory, without broadening old cleanup proofs. |
| 2 | [03 Conversation file access](issues/03-conversation-files.md) | Acquisition | 01 | Only a proved attachment or allowed stable file may reach the reader. |
| 2 | [04 Checked link acquisition](issues/04-checked-links.md) | Acquisition | 01 | An allowed link yields bounded input; disallowed hops and incomplete acquisition do not. |
| 2 | [05 Text and subtitle files](issues/05-text-and-subtitles.md) | Acquisition | 01 | Text files and standalone subtitle cues give honest text/locations or a reason. |
| 2 | [06 Guarded first and offset pages](issues/06-guarded-text-pages.md) | Disclosure | 01 | Only a proved recipient can receive a page of stored text. |
| 2 | [07 Native choice about unread parts](issues/07-ask-about-gaps.md) | Gap decisions | 01 | A learner can answer the shown gaps, with stale or ambiguous answers left unapplied. |
| 2 | [08 Draft readiness in chat](issues/08-draft-readiness.md) | Chat integration | 01 | The existing draft shows what still blocks its first plan and explains unread sources without promising disclosure. |
| 2 | [09 Static page and original-course summary](issues/09-static-pages.md) | Acquisition | 01 | A static page yields only its main text; an original course's unprovided parts remain gaps. |
| 3 | [10 Publish and reuse a material](issues/10-publish-material.md) | Storage | 02 | One acknowledged material with an immutable course-owned copy or an explicit absence/partial outcome. |
| 3 | [11 Guard stored-text continuation](issues/11-guarded-continuation.md) | Disclosure | 06 | `more` respects current authorization without a fallback through ordinary course cursors. |
| 3 | [12 PDF text and unread pages](issues/12-pdf-pages.md) | Acquisition | 09 | Mixed PDFs show actual page text and explicit unread pages or regions. |
| 4 | [13 Publish a durable gap choice](issues/13-publish-gap-choice.md) | Storage | 07, 10 | An acknowledged choice survives restart without acting on a new place. |
| 4 | [14 Word ready text](issues/14-word-ready-text.md) | Acquisition | 12 | Bounded local Office reading returns DOCX sections and explicit gaps. |
| 4 | [15 List material completeness](issues/15-list-materials.md) | Storage | 07, 10 | Stable filtered pages reveal metadata and decisions, not stored text. |
| 4 | [16 Update material participation](issues/16-update-material.md) | Storage | 10 | A learner can update, exclude or return a candidate without rewriting prior course use. |
| 5 | [17 Presentation text and notes](issues/17-presentation-ready-text.md) | Acquisition | 14 | PPTX returns slides in presentation order with notes, using the same bounded container reader. |
| 5 | [18 Link subtitles and recover video results](issues/18-link-video-transcript.md) | Storage | 05, 16 | Supplied cues link, move or leave a video version without losing confirmed history on a restart. |
| 6 | [19 Compose the draft material workflow](issues/19-compose-material-tools.md) | Chat integration / coordinator | 03, 04, 08, 11, 13, 15, 17, 18 | All five operations work through native chat tools with the same scope, verified recipient and confirmed storage. |

## Shared changes and parallel ownership

- **Initial handoff:** 01 uses pasted text to fix only shared request/view values, prepared input and fragments/gaps, the confirmed snapshot/write outcomes, and the recipient, consent and question facts needed by this feature. Use existing data types and seams. No public registration, new test harness or speculative service becomes an initial dependency. Acquisition, storage, disclosure, gap decisions and chat all have independent work in group 2. A protected lane built against typed substitute ports is independently verifiable but not a claim that the joined native path is complete. 19 is the sole tool/composition integration.
- **Storage first relative to DSL-46:** DSL-48, through 02 and its one storage owner, reserves the next compatible generation. Generation **9** is the baseline; the expected successor is **10 only if 9 remains current** when the change lands. This owner alone changes the shared `native-domain.ts`, `generation-history.ts`, record/key inventory, confirmation compatibility and startup/deletion recovery for DSL-48. Later storage tickets use this inventory and retain the same owner for any guarded recovery changes; disjoint list/update files do not edit the inventory. Append history, never alter a published row, and keep earlier deletion proof scoped to its exact generation. DSL-46 can prepare isolated work now but must wait until DSL-48's shared generation **merges to `main`** before editing shared generation/inventory/recovery; it then reads that inventory and takes the next available number. A ticket or Task branch push does not release that gate. No ticket here adds an installer dependency on DSL-46.
- **Acquire, parse, release:** 03, 04 and 05 have disjoint files and no package changes. One acquisition owner changes the package and lock in 09 → 12 → 14; these are the real write-order edges, and PPTX then reuses the bounded Office reader. 06/11 own disclosure and the common answer/cursor extension only; 07 owns native question and gap applicability; 08/19 alone own draft/registration/composition integration. Only 19 edits the common tool registry and Host entry. This avoids separate implementations of eligibility, recovery or framing.
- **Proof limits:** File/attachment and current recipient/consent evidence must come from the trusted native scope. Unavailable proof is a typed refusal, never authority inferred from paths, metadata, model names, fixtures or another handler. If installed interfaces cannot prove an accepted native path, report the exact missing proof under the owning ticket; do not broaden access or present the synthetic positive as native evidence. Guard every initial answer, offset page and `more`.

## Coverage and checks

- [Scenario 11 and chat states](spec.md#L45-L47): 01, 05, 07–10, 12–19. The durable decision path is 07 → 13 → 19. [Scenario 22](spec.md#L46): 03, 04, 06, 09–11, 15, 16, 19. The authorized-output path is 06 → 11 → 19. All tickets have chat-only or no UI state, no screen/board/component ID; do not fetch any boards.
- Each ticket owns the checks it lists. Use real native composition only for the ordinary integrated path and restart where it is necessary to prove durable behavior, with synthetic fixtures and existing targeted seams for other cases. Keep `pnpm run check` and the existing verification gates; no vendor probes, panel/browser or live-model run during ticket groups. The Task's later, already-required synthetic product check remains at the designated product-check step, not a ticket group or additional gate.
- Inputs are bounded per ticket; file names marked new are provisional owner placements, not a mandate to create a wrapper. The common limits are [about 40 KB of documents, 10 code inputs and a change of 300 lines / 6 files](../../docs/agents/task-size.md#size); the listed budgets are estimates, not coverage cuts. Treat `AGENTS.md` lines 68–76 as the test rule for every ticket. Assert literal outcomes independently of implementation.

## Not in this Task

- No UI, upload route, design assets, extra model/browser checks, arbitrary external input, account changes, credentials, deployment or installation.
- DSL-15 diagnostics; DSL-16 first plan proposal, closure and approval; DSL-38 large-book policy; DSL-39 extended gap workflow; DSL-40 source version update/erasure; DSL-42 package transfer; DSL-46 runtime/installer; DSL-47 index/search; DSL-49 OCR, table/formula recognition and scan calibration; DSL-53 recognition of recordings; DSL-55 cloud processors and new consent grants. EPUB/spreadsheets stay unsupported. Ordinary fact-check search is neither newly implemented nor required for this workflow.
- `main` at planning readback was `5a5547d2` (DSL-89 progress changes plus DSL-90 install-plan docs). Neither changed DSL-48's owned contract slices or generation inventory. No merge or foreign behavior change was needed for ticket publication.
