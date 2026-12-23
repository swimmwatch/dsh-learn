# Design backlog and execution workflow

## Request and verified scope

The user asked to reconcile all queued design requests, create a complete todo list, run a parallel workflow, and have the main chat wait for its completion. Deliverable: native editable Penpot designs, research and review reports. No application implementation, DSH changes, package installation, or new MCP connections.

Working file: **DSH Learn**, `cb968b8f-2080-8126-8008-ea3dfbbe35ff`. Working page: **03 Plugin — Full content**, `925637fb-a6f8-8043-8008-ecb971ce1422`. Live read before launch: revision877,270 components. **New File3 is not a design target.** Penpot/MCP2.19.1 uses existing built-in autoconnection at `http://localhost:4501/mcp`; do not connect a second plugin or change connection settings.

The two parent-session full-text history searches timed out. The list below reconciles the visible direct requests, established conversation checkpoints, current PRD, saved reports, and live Penpot ledgers. This is not a claim that the unavailable full-text search succeeded. Workflow research must flag any additional evidenced unfinished request rather than silently invent or cancel scope.

## Complete request ledger

| ID | User request | Verified status | Remaining work |
| --- | --- | --- | --- |
| R01 | Agree PRD; use Stepik references, existing DSH/Ant Design components, Roboto and licensed SVG; fill original screens, rich formatting, navigation and responsive300/480/640/1440, full-content heights | Existing agreed baseline: PRD,270 masters,65 normal screens and prior reviews | Preserve. Recheck only regressions and requested layout corrections; do not rebuild a bespoke UI kit |
| R02 | Analyze errors first; draw separate error and recovery screens and explicit transitions | Live ledger ready:85 errors,14 recovery; prior verified revision772 | Preserve. Recheck affected scenes after global layout changes |
| R03 | Make every «Следующий шаг» black with white text/chevron and the same enlarged top gap | Applied. Live ledger has68 controls after Mermaid additions; saved audit still reports57 | Reconcile latest68, vertical compound footers and real preceding content; confirm32px, no overlaps/clipping and preserved transitions; update report |
| R04 | Research Mermaid types/styles and references; draw multiple scheme types and design variants | Research ready;19 native product states, gallery,42 viewing links, native flow. Live phase built-pending-final-review | Fix diagram overflow in focused view, verify scaling/arrowheads/Roboto/return targets, finish final visual and structural review and save. Do not recreate19 boards |
| R05 | Draw tests for nondeterministic assignments from PRD: text OR uploaded file sent for agent grading; study Stepik human-reviewed tasks and adapt | Not started | Primary-source Stepik research, PRD mapping, submission/attachment/agent-check/result/feedback/revision and relevant failure states; responsive native screens and prototype |
| R06 | Find authoritative layout/spacing/typography guidance online and apply it to the design | Not started | Research principles; distinguish normative requirements from recommendations. Audit active screens, apply justified token-aware corrections while preserving agreed Stepik/Roboto appearance and black next-step rule |
| R07 | Verify and hand off the actual design, not just declarations or previews | Pending for R03–R06 | Independent visual/structural review, bounded repair, rereview, valid prototype targets, explicit native saveVersion, updated evidence and concise final report |

## Scope constraints and interpretation

- Authoritative product rules: [PRD](../dsh-learn/prd.md), especially§8.1 and§9.1–9.5. One visible AI teacher, no separate examiner; grading evaluates the answer, not the person. Rubric/max/success condition visible before submission; partial credit is possible. Unlimited attempts and best result are defaults; technical failures do not consume attempts. Appeal happens through the user's chosen existing chat, not a plugin button that sends a chat message. No grading of ordinary chat.
- The newer direct request explicitly includes file submission. File formats, size limits, OCR technology and external-service policy were not silently decided in the PRD. Do not invent production limits or promise external file processing.
- Existing source references and immutable baseline are retained. No host chat, onboarding, course creation/install or AI marketing UI in the panel. No unrelated settings or application code.
- Reuse existing local tokens and components. Do not detach instances, alter shared masters, add tokens/dependencies or silently change agreed business rules. Return a concrete human decision only if it genuinely blocks a dependent part; continue independent authorized work.
- Layout correction is explicitly authorized, not permission for a new visual identity. Preserve Roboto, existing palette, Stepik hierarchy, full content and responsive behavior. Do not treat16px,8px grids or44px targets as universal WCAG rules.
- New File3, the archive and runtime/MCP configuration are out of scope.

## Known technical evidence for the sole writer

- Live ledgers in namespace `penpot-ai`: `dsh-learn-error-states-v1`, `dsh-learn-next-step-v1`, `dsh-learn-mermaid-v1`. Always read fresh data; session `storage` is currently empty. Do not overwrite a ledger snapshot captured before an await.
- Mermaid gallery: `b34d4a5d-9fba-80fc-8008-ee34c1857836`.19 frames already exist. The old font audit is stale; font-family bindings were subsequently applied to700 texts. Verify actual properties.
- Mermaid geometry can have a native bounding height larger than the SVG intrinsic viewport. Uniform scaling must use actual group dimensions, not force group height to intrinsic height. Labels already use the corresponding scale. The latest focused Sequence export showed correctly scaled content but long actor lifelines escaping below the drawing and through its caption: restore the intrinsic viewport with `clipContent=true` on diagram-holder copies and inspect the native PNG. Do not redraw all SVGs.
- Classic/Neo/Hand-drawn use the same data. Focused views preserve look and return with `previous-screen`. Mindmap has no directional arrows. Class inheritance must remain a hollow triangle. SVG markers were converted into ordinary paths to survive native export.
- Explicit `penpot.waitForLayoutUpdate()` calls began timing out on the large working file; subsequent separate reads and native exports did update. Record failures accurately; no arbitrary sleeps. Use current documented API, separate mutation/read checkpoints and scoped waiting where supported. Do not fix the running DSH or MCP implementation.
- `Page.createFlow` rejected a retrieved generic ShapeProxy; it worked with the fresh native reference returned by `createBoard`. The Mermaid flow already exists; preserve it. Avoid duplicating entries or changing connections.
- Native export with filePath writes in the MCP filesystem, not necessarily the host workspace. Direct export_shape images can be inspected. Never claim that a host PNG exists unless it does.
- Save explicit native FileVersion at milestones. Previous background mutations were lost on browser reload. Do not reload/disconnect the working page just to inspect it.

## Workflow and ownership

1. **Parallel read-only research:** A—request/PRD/Stepik peer-review research; B—layout/typography/spacing principles; C—live design reconciliation and targeted defects. Each owns a different report and never mutates Penpot.
2. **One writer:** wait for all three reports; finish old defects, draw agent-graded assignment screens section by section, then apply justified layout corrections. No concurrent canvas writers.
3. **Independent verifier:** inspect live structure, actual exported images, business rules, prototype targets and preservation; no canvas mutation.
4. **Bounded repair:** sole repair writer receives concrete findings; verifier rereads changed areas. At most two correction rounds, then report any remaining issue and its owner.
5. **Handoff:** final native version, evidence reports, updated request checklist and limitations. The main chat waits for the workflow result and does not run a second competing execution.

## Acceptance gates

- Every R01–R07 has a final status with evidence; no silent omissions.
- Agent-graded text and file submission are both shown, with criteria and score before/after checking; appropriate loading/failure/retry/retained-input states and grading explanations. No transfer of Stepik peer population, deadlines or certification into this product.
- Active screen structure has no unintended overlap or clipping; deliberate diagram horizontal viewport/preview crop is named, readable and has a usable large/text alternative.
- Existing68 next-step controls plus any new ones conform to the black/white style and32px rule; compound vertical actions do not overlap material.
- Reuse/token bindings, Roboto, valid navigation and course/scoring semantics are preserved. Existing errors/recoveries are not deleted.
- Structural coverage and visual sampling are stated separately. Read actual images; screenshots/metadata alone do not prove saving.
- Required failures are reported as failures or blocked, not passed. Final native saveVersion is confirmed.
