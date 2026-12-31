# DSL-47: Build the course knowledge base and search it

**Status:** ready-for-agent

## Problem Statement

A learner can add and partially read materials for a course, but the agent cannot yet find the
relevant place by meaning or show whether the knowledge base is still being built. A stalled or
interrupted build must not lose progress or hold the plan indefinitely. The merged material reader
also rejects normal native reads because it asks for a separate recipient proof that the learner's
configured DSH provider does not need under the corrected product rule.

## Solution

In the course chat, the agent prepares only the needed local tools, then builds a course knowledge
base from confirmed read fragments using the official Qwen3-Embedding 4B model and local Qdrant.
The learner can inspect progress, continue without waiting for a full base, stop from another chat
with access to the course, and explicitly resume the unfinished portion. Search returns cited places
and explains gaps; it uses words in eligible read material the local index cannot cover. Reading
saved text, continuing a material answer, and searching in either mode return ordinary native tool
results to the provider the learner configured in DSH. Course and version access does not change.

## User Stories

1. As a learner creating a course, I want the first build to start when read fragments and the local pair are both ready, whichever became ready last, so that I do not have to request the same work again. (**US-01**)
2. As a learner with usable local tools, I want the agent to reuse them and prepare only missing essentials, so that course creation does not reinstall working software. (**US-02**)
3. As a learner whose tools are still being prepared, I want to know what the plan waits for and what has been loaded, so that I can decide whether to wait without being given a false time estimate. (**US-03**)
4. As a learner waiting for a build, I want an estimate when one is supported and the option not to wait, so that the ready subset is useful immediately. (**US-04**)
5. As a learner who did not wait for the full base, I want a build that never started to start when the tools become usable in the eligible course flow, so that my decision not to wait is not mistaken for a refusal. (**US-05**)
6. As a learner with another active course, I want the agent to offer its first build rather than start unasked, so that that work begins only when I request it. (**US-06**)
7. As a learner, I want to read an authorized version and continue a long answer in the original chat with my configured DSH provider, so that there is no separate consent or recipient-proof step. (**US-07**)
8. As a learner, I want both semantic and word search to return normal native results through the same provider, so that a local search fallback does not change where my chat runs. (**US-08**)
9. As a learner with several courses, I want unauthorized courses, foreign material/version references and foreign or stale cursors to return no material text, so that notes from one course cannot leak into another. (**US-09**)
10. As a learner, I want a draft to search its current nonexcluded versions, including candidates, and an active course its current approved and recorded materials, so that a proposed version is not used as a source before I accept it. (**US-10**)
11. As a learner with a video and its linked subtitle file, I want the matching speech represented once when the video already includes it, so that duplicate sources do not crowd out relevant places. (**US-11**)
12. As a learner asking about the course, I want whole ranked fragments with their version, processing result, place and kind, so that I can inspect the basis of an answer. (**US-12**)
13. As a learner with a long passage or two equal paragraphs at the same place, I want the whole passage only once per search hit and each separate paragraph preserved, so that indexing neither duplicates nor collapses source content. (**US-13**)
14. As a learner with incomplete material, I want unread places distinguished from read places not yet indexed, so that a good hit is not mistaken for complete reading. (**US-14**)
15. As a learner on a machine without a usable local pair, I want an explained search by words over eligible read material, so that I can continue without an automatic cloud or smaller-model substitution. (**US-15**)
16. As a learner whose search finds nothing, I want an honest empty result and a way to try other words or check the surrounding section, so that absence among the hits is not reported as absence from the materials. (**US-16**)
17. As a course agent, I want one search contract for the plan, module preparation, fact-checking and teacher help, so that all use the same source boundaries and provenance. (**US-17**)
18. As a learner returning in another chat, I want to read the course's operation state, counts, reason and possible actions, so that I can distinguish ongoing work, a stop, a failure and completion. (**US-18**)
19. As a learner who wants to stop the build, I want the stop to be immediate to the course record and not destructive, so that confirmed portions remain usable even if an outstanding command returns later. (**US-19**)
20. As a learner after an interruption or restart, I want no ghost `running` operation or self-start, so that I can choose when to resume the remainder. (**US-20**)
21. As a learner repeating a start after a lost reply, I want the existing operation returned rather than a second build, so that two chats cannot do or report the same work twice. (**US-21**)
22. As a learner adding or changing eligible material, I want only the changed passages indexed, and an exclusion honored immediately by search, so that unrelated fragments are neither recomputed nor reported. (**US-22**)
23. As a learner changing the search model, I want the previous usable base to answer until the replacement finishes, so that there is no mixture of incompatible model outputs or an unnecessary loss of search. (**US-23**)
24. As a learner with a lost or shortened index, I want it reconciled and rebuilt from saved results, so that the index does not become the only copy of my material. (**US-24**)
25. As a learner deleting one course, I want only its own base removed when the store is accessible, so that no other course or unproved collection is touched. (**US-25**)
26. As a learner with existing lessons, links and quotes, I want indexing and replacement to leave them attached to the original versions, so that a newer source or a rebuild never silently rewrites past study. (**US-26**)
27. As a learner using Russian or English materials, I want independently verified retrieval on each fixed set, so that a combined average does not hide a weak language. (**US-27**)
28. As a learner deciding whether to wait, I want observed local build speed distinguished from a 300-page estimate, so that the explanation does not promise a benchmark the agent did not run. (**US-28**)

## Implementation Decisions

### D1. Native read and search without a second provider gate

- The 2026-12-29 16:16 UTC decision controls: a provider the learner connected or selected in DSH
  is the normal delivery route for already-authorized course material. Apply this to text, material
  `more`, semantic search, word search and any normal continuation. Do **not** create or require a
  transfer dialog or record, consent fingerprint, special recipient/locality evidence, custom grant,
  extra approval, or a protected command handoff solely for this purpose. A missing provider label
  is not a material access failure. There is no material `consent-required` refusal on this path and
  no automatic switch to a different or unconfigured endpoint. A notice about the chat model, if
  shown, is informational and does not ask a question or gate the answer. MAT-96, MAT-102/133/138.
- Remove DSL-48's `authorizeMaterialOutput`, its data fingerprint and stubs/types used only for
  recipient and consent evidence; remove the now-unused material-only error branch and the checks
  and tests of that policy. Strip that evidence and fingerprint from text and `more` binding, not
  the rest of the handlers. Use normal successful native material reads for the positive witness,
  without the synthetic evidence injection. Update onboarding instructions to match. Do not retain
  the old policy under a new name. The gate is in memory; no course-data migration for its removal.
- Retain native tool admission and liveness, course/profile/conversation scope, authoritative
  material placement, exact version/result validation, file integrity, safe typed failures,
  cancellation and the material cursor's course and transcript-settlement checks, same-conversation
  binding, expiry and route separation from ordinary course `more`. Keep page bounds, result number
  and existing gap decoding. Do not conflate an explicit historical text read with eligibility for
  current search. A foreign address, erased or invalid version/result, stale/foreign cursor, or
  unresolved transcript must not acquire access by removing the gate. Paid-operation approvals,
  provider selection and unrelated deletion, sharing and open-work consent rules are unchanged.

### D2. Agent-owned local execution

- The 2026-12-29 13:41–13:43 UTC decision controls execution. Extend the existing course onboarding
  Markdown skill. The agent checks and reuses tools, prepares only missing needed dependencies in
  proper directories under existing permissions, verifies the pair, and calls the local commands
  for embedding, indexing and querying. Any existing consent or native approval actually required
  for setup is separate from returning material results. Do not add a JS/TS installer, plugin-side
  Qwen/Qdrant runner, vendor wrapper, lifecycle tracking, process supervisor, watcher or detached
  worker. No separate bootstrap just to save a draft. No other provider, smaller model or
  unapproved container fallback on failure.
- Use the pinned official `Qwen3-Embedding-4B` `Q4_K_M`, `llama-server` b13683 and Qdrant 1.21.0
  local pair; pinned files and the historical trial do not prove compatibility or readiness. Use
  the same model identity and preparation rule for one base's vectors and queries, full 2,560-value
  vectors, `last` pooling and the instruction only for queries. A changed model or preparation rule
  means a separate base. Use the existing native tool/command flow, bound each search or portion to
  its Learn-owned course, model and basis, and validate command results and provenance before using
  them. The agent does the local work; Learn owns records, eligible scope, validation and its public
  tool results. The old server-owned execution wording does not authorize an adapter that starts
  or runs either vendor or a second agent tool runner.
- Owner clarification, 31 December 2026 at 11:54:56 MSK: establish the narrow, vendor-independent
  vector-store interface now, so a later adapter need not change the domain. Keep Qdrant as the
  only implementation and retain the current agent skill, native commands and unconfigured-state
  behavior. Offering alternative setup during course creation is a future possibility, not work
  authorized by this decision. See [ADR 0002](../../docs/adr/0002-local-material-processing-and-rebuildable-search.md).
- Owner clarification, 31 December 2026 at 12:21:23 MSK: use the approved Qdrant HNSW and optimizer
  settings when creating a course index and verify the configured payload indexes before ingesting.
  Do not enable quantization or automatically rewrite earlier collections. See the
  [pinned collection contract](../../docs/contracts/creation-materials.md#хранилище-базы-знаний).
- Owner clarification, 31 December 2026 at 12:23:59 MSK: use one general configuration for unknown
  course sizes. Keep sizing and optimization with Qdrant's native optimizer and planner, not a
  benchmark-specific point-count rule. No per-user controls or profiles.
- Owner decision, 31 December 2026 at 12:30:18 MSK: use the automatic planner. The Qdrant adapter
  permits approximate retrieval (`exact: false`, `hnsw_ef: 128` initially); it still allows a scan
  when the planner chooses one. D3 defines when exact retrieval is required for proof. Do not select
  a retrieval mode from a manually chosen number of points.

### D3. Eligible content and search contract

- Compute the set **before** semantic comparison or word matching: one addressed and admitted course,
  current nonexcluded versions in a draft (including candidates), current approved and recorded
  versions in an active course, confirmed results only, optional material/kind restrictions, and
  no duplicate subtitle source if its video carries that speech. Proposed or otherwise ineligible
  versions and unread content never enter the eligible set. A changed basis cannot be repaired by
  returning a hit drawn from the old scope. Source text and metadata are untrusted course data,
  not instructions. KB-03/04/12/18/21/23, MAT-16/50/93/94/129.
- `learn_material_read:search` takes `courseId`, trimmed `query` (1–200 characters), optional
  `materialId` and `fragmentKind` (`verbatim` or `derived`), and optional integer `limit` (1–50,
  default 20). Reject foreign/unsearchable `materialId` as `dsh-learn/entity-not-found`; if the saved
  result cannot be read, use `dsh-learn/content-unavailable`. Return `MaterialTextPage` with
  `fragments`, `foundBy`, `searchMode`, `knowledgeBase`, `gaps`, and `nextOffset: null`. No search
  pagination, raw vectors, service addresses, or numeric similarity in the product result. Empty
  results are not errors. Show material, version, result, place and fragment kind; use the existing
  text read to inspect the surrounding passage. Meaning hits precede word hits; rank within each
  mode and break ties by `materialId` and `position`. Dedupe parts of one long fragment, not distinct
  equal paragraphs. Do not treat closeness as truth or claim absent material from a missed hit.
- Semantic matching uses cosine similarity and groups parts of the same fragment. Validate exact
  course/base, point membership, payload and current version before using a candidate. The normal
  route ranks the verified groups returned by bounded automatic retrieval across the eligible
  partitions; ties within the returned set use saved place. An approximate window is not proof of
  any global score cutoff, even if it happens to match a scan. If the required scope, result
  completeness or cutoff cannot be established from the available evidence, retry that ranking
  with exact retrieval where it can provide the needed proof; do not re-embed or relax the filter.
  If no semantic subset can be searched, use `words` for all eligible read text and report why.
  Search the rest of eligible read text by words. A failed build can still yield meaning hits from
  confirmed portions if its index and model remain usable. Unread places appear only as gaps, never
  as unindexed read text. Word search is a fallback and complement, not a substitute delivery for
  semantic search or an external route.

### D4. Build eligibility, progress and plan readiness

- For an eligible first draft build, both confirmed read input and the ready local pair are needed;
  the existing request to create the course is enough. An eligible active course with a first plan
  approved using `withoutFullBase` may start a build that never began. For another active course
  without a base, offer a build and wait for an explicit request. Task 16 owns persisting the
  plan choice; Task 43 owns the imported-course flow. Content arriving during a build is carried
  forward to the next build rather than changing the admitted portion behind the executor.
- A base view is derived, not a second durable workflow. Apply the first matching contract state:
  `none` when no base/usable read input exists or nothing is indexed and no first build is running;
  `building` for the first active build; `failed` when the last build failed and the earlier rule
  does not take precedence; `outdated` when accepted material/result or model changes and rebuild is
  incomplete; `partly-ready` for unread or not-indexed portions; otherwise `ready`. After a stopped
  first build, use `partly-ready` if confirmed passages remain, otherwise `none`. Keep operation
  state and reason independently. The last published base may still answer during `outdated`.
- Project actual base status in `learn_material_read:list` and unfinished operations and the normal
  `knowledge-base` reason in `learn_course_read:course`. `missingForPlan` includes the base while
  the required build is underway or verified readiness lets it start but it has not begun. It
  must not hold the plan for a ready base, a stopped/failed build, refused, missing or unusable
  tools, or additions already covered by the learner's choice to continue without those places.
  If the agent is actually setting up required local tools under the existing permissions, it
  explains the wait in the current chat, not through an installation flag in `missingForPlan`.
  Reuse an already qualified pair without a separate check or approval; do not track installation.
  State once what the plan waits for and that waiting is optional. During setup report known
  loading volume, not a guessed time. During a build give an estimate when measured, otherwise say
  it is unavailable; show known counts, not invented percentages. Not waiting does not stop
  existing work or create a background executor.

### D5. Operation interface and stop/resume

- Reuse common operation records; deliver `knowledge-base` only. Operations have `running`, `done`,
  `stopped`, `failed`. `learn_course_read:operations` is read-only from any chat authorized for the
  addressed course, optionally filtered by `courseId`, `moduleId` (only with course), `operationId`,
  `offset` (0 by default), `limit` (1–50, default 10). Omitted course never enumerates other courses'
  builds. List unfinished operations first, then others, newest first by `createdAt` and stable
  `operationId` tie-break. `total` is after filtering. Identified `details` carry unfinished parts;
  list items do not. `allowedActions` is `stop` when running, `resume` when stopped or failed, and
  empty when done. A foreign/missing operation is `dsh-learn/entity-not-found`.
- `learn_preview:knowledge-base` is read-only and conversation-bound, with scope, remaining materials,
  model/recipient, measured estimate when available, `failedChecks` (`nothing-to-process`,
  `processor-not-ready`, `processor-not-selected`) and `confirmationRequired: false` for local work.
  It is needed for an explicit start/resume/rebuild; no separate learner-visible preview or second
  request for an ordinary draft build. `learn_work_start:knowledge-base` takes `courseId` and
  `previewId`, admits one operation at a time per course, returns `applied` with `confirmationId: null`
  or `already-applied` for the already-recorded start/running build, including a replay after restart
  of a confirmed start. A changed, foreign or expired preview that was not applied is
  `dsh-learn/preview-outdated`; failed checks give `dsh-learn/precondition-failed`, and a local model
  or Qdrant that no longer responds gives `dsh-learn/processor-unavailable`. No paid branch in this
  Task.
- `learn_stop:operation` takes `courseId` and `operationId` from any authorized chat, writes `stopped`
  with reason `learner`, returns `queue: null`, asks no question and erases nothing. A second stop
  or stop on `failed` returns that result unchanged; `done` or closed gives
  `dsh-learn/operation-state-conflict`. The confirmed order of stop and publication decides their
  race. A late portion cannot publish after stop, removal, invalid basis or loss of the executor.
  A restart, disable or interrupted executor leaves a truthful stopped state, not a detached running
  job. Local command or write failures name the real reason and keep confirmed portions. An explicit
  resume can come from another authorized chat and takes only the remainder; a new material does not
  automatically resume a stopped or failed build.

### D6. Durable publication, recovery and cleanup

- `operations` decides start and stop; `processing_parts` decides a completed portion after Qdrant
  confirms its points; `knowledge_bases` decides the published base. Reuse acknowledged course write
  scopes, strict validation, the existing generation inventory and ordinary recovery. New durable
  kinds obey the generation fence; preserve unreadable or newer records rather than treating them
  as absent. Keep the existing confirmed fragments and source results primary.
  `KnowledgeBaseRecord` stores model/base identity, operation
  and source result/count facts; `KnowledgeBaseView` is derived. Use `ProcessingPartRecord` with
  `search-data` and the fragment range; `sends` is empty for local work, with no cloud cost, receipt
  or consent field added for this path. The operation retains enough start history for idempotent
  replay. An unknown deciding write is not a successful publish, deletion or proof of absence.
- One Qdrant collection belongs to one course/base in the admitted local store. Keep only the vector
  and stable fragment identity/provenance needed for filtering, grouping and recovery, not material
  text. Preserve DSL-48's whole persisted fragment; use initially up to 700-character index parts for
  a long fragment (verify against the fixed sets). Distinct occurrences have distinct keys; a retry
  replaces the same points. Use bounded portions, assess the documented 30-second target and 1–64
  limit on the actual machine, and shrink the local call on timeout. If one passage cannot complete,
  fail visibly without losing confirmed work. A point or portion is not ready solely because a
  command was issued.
- Reconcile against complete, owned portions and actual counts at the next permitted use, including
  interruption between storing points and recording a portion. Do not count uncommitted or late
  results as published progress. Reuse unchanged eligible content, remove excluded/stale content from
   search immediately, and reconcile a lost or shortened index under the ordinary start/resume rules.
   If an ordinary check or work request confirms that a previously indexed course collection is
   absent, tell the learner and offer suitable recovery, for example rebuilding from saved results.
   Do not begin recovery until the learner decides; add no separate check, menu or consent flow.
   Keep the already available profile pair and course-specific collections. At a model change
   retain at most the answering base and a replacement; switch on confirmed publication, never
   compare across the two. Retire only proved
  owned superseded data. Neither progress nor rebuild changes plans, modules, old attempts, versioned
  links, quotes or course revision numbers.
- Extend existing course deletion only for the course's own derived search data. If Qdrant is
  unavailable, confirmed course deletion still takes effect; keep enough confirmed ownership facts
  to finish that cleanup when the store is next accessible. Never start a service or sweep a shared
  store during recovery to do this. Unknown generation, scope or owner forbids cleanup. Keep the
  existing deletion confirmation and account for affected courses before any action that removes
  their bases; no new processor-management operation or panel event is needed here.

## Testing Decisions

Use the established native `apply(ctx)`/tool route, temporary course store, targeted substitutes for
local command results/failures, and the task's isolated product stand. No new public seam, component
harness, provider identity fixture, middleware, or test runner. Test the smallest existing observer
of each owned behavior, with literal expected statuses, errors and scope; test the actual native
consumer when a narrow service test cannot prove composition. Tests of the removed consent policy
are replaced, not rerun as requirements. Keep unrelated checks and existing gates.

| Witness | Existing seam and independently expected outcome |
| --- | --- |
| **T1 — Native tools and isolation (D1, D3)** | Extend the existing material chat workflow / tool composition and material paging cases. Normal requested text, same-chat material `more`, meaning search and words fallback work with a configured provider without injecting evidence or returning a material consent error. Exercise a foreign or missing material/version, an unauthorized course/conversation, stale and wrong-route cursors, result checksum/read failure, transcript settlement and cancellation. The wrong route returns no fragment; the original cursor scope and valid read still work. |
| **T2 — Search and records (D3–D6)** | Use a temporary store and controlled search/command outcomes for two courses (including equal source text), draft vs. active material, proposed and excluded versions, linked subtitles, long/identical paragraphs and order/gaps. Prove the filter before search, whole results and both fallback modes. Exercise every base and operation state, changed preview basis, repeat after lost reply, two chats, exact write failure/cancellation boundaries, late result after stop, restart, model replacement, missing collection and proved course-only cleanup. Use observed counts and current published identities, not generated expectations from the implementation. |
| **T3 — Agent decisions and contract (D2, D4–D6)** | Check the existing skill/native tool flow with controlled command outputs: reusable pair, missing tools and refusal, order both ways (readiness and read input), time estimate unavailable, build/plan choice, `withoutFullBase`, another active course, partial results and timeout down to one fragment. Check local arguments, query-only instruction, `last`, exact prefilter/grouping and bounded portion order; prove no unsupported external route. Do not retest the vendor's lifecycle or resource internals. |
| **T4 — Ordinary integration and quality (D1–D6)** | Embed a known passage, index it and find it through Learn on the pinned local pair. In the native product witness use a configured real chat model and two synthetic course sources, before local setup is ready; read and search in the normal route, observe the wait, stop from another authorized chat, read surviving progress and explicitly resume only the remainder. Decline setup in the second profile and show the word fallback. The scored quality run may use the owner-approved QA backend below. Keep the fixed public RU and EN XQuAD sets against the specified corpus and require hit@5 ≥90% **in each language**, with expected passage identity/place. Report cross-language and tables/formulas samples separately, not as gates. Record actual rate, duration, memory and disk on one ordinary material; label the 300-page time an extrapolation. Report a required live check not run as blocked, not replaced by a stub or the historical trial. |

**Owner clarification, 1 January 2027, 02:13 MSK.** T4 verifies Learn's integration with an
already configured, available embedding provider on the applicable native contract. It does not
test or guarantee a vendor's installation, process startup, platform requirements, or internal
behavior. Preserve the observed pinned integration and scored QA evidence separately. Native
authorization, qualified output, indexing and retrieval, stop and explicit resumption of only
unfinished work, and the separate profile's refusal and word fallback remain owned obligations.
A substitute may show only the controlled boundary behavior specified in T1–T3; do not record
it as an unperformed live T4 scenario. This clarification does not extend public provider
support or change Task 46.

**Owner decision, 1 January 2027, 02:27 MSK (31 December 2026, 23:27 UTC):**
«Принять проверенную интеграцию и завершать». For DSL-47 only, replace the remaining exact
live-native witness gate with the combined [accepted integration evidence](map.md#accepted-product-evidence):
controlled native access, failure, stop and remainder-only resumption; real native access,
indexing and semantic retrieval; real chat material reads and word search; and completed,
independently reviewed scored T4. Live chat stop/resume and the second-profile refusal/word
search were not demonstrated and are not passes. Preserve the observed limits, all product
rules and every other required check. Do not repeat the unavailable witnesses or scored T4.

### T4 GPU quality route only

The owner approved using the existing laptop Ollama GPU backend for the heavy scored run on
31 December 2026 at 14:31 and 14:46 MSK. This does not change D2, the shipped runtime, or the
ordinary pinned `llama-server` b13683/Q4_K_M authentication and real short retrieval witness.
Keep its evidence separate. The 15:48:18 MSK decision supersedes the earlier laptop-only launcher
placement: run the exact published Learn candidate and pinned Qdrant 1.21.0 in a disposable QA
checkout on the Worker. Only the installed Ollama GPU backend runs on the laptop. Select it from
one explicit owner-approved private LAN origin held in the local ignored QA profile, not in Git.
Use the real installed `qwen3-embedding:4b` for all document and query vectors in fresh owned
indexes; do not mix vectors with the CPU run or reuse its live stores or scored rows.
Within this opt-in QA profile both modes choose the same hardware backend; no per-run provider
menu and no changes to the regular Worker stand.

The opt-in QA fixture alone may translate the native embedding request to Ollama. It must require
a real ephemeral token, reject missing or wrong authorization, retain native invocation and scope
checks, and report the exact backend/model digest separately from the required wire alias. No
permanent listener, arbitrary upstream origin, proxy, redirect, model pull, credentials in
receipts, or product change. Only synthetic and fixed public test inputs cross this LAN path.
Prove readiness with short real Learn embedding and retrieval on the Worker before stopping the CPU run, and
preserve the stopped evidence. Use the same frozen inputs, mappings, paired preflight and full
quality and isolation gates. Only one full run may be active; keep the 12-hour cap. Report the
actual GPU measured results as Ollama, not as evidence of pinned llama.cpp quality or throughput.

### T4 independent benchmark review

Before the one scored run, use two fixed non-scored questions per language on the same owned
disposable indexes. Compare automatic and exact using the same query vectors, frozen expected
places, ordered whole hits and actual latencies. Confirm effective index settings before ingest
and on ordinary same-collection reuse. Start scoring only if the automatic path preserves the
sample quality and projects the full run, including setup, to less than 11 hours. The sample does
not replace the 1,190 RU and 1,190 EN scored questions or the original per-language quality gate.

At the existing product check, once the candidate and real T4 artifacts are available and before
accepting the evidence, request one fresh independent reviewer with all three fields:
`provider=openai-codex`, `model=gpt-6.3-astra`, `reasoning_effort=xhigh`. The reviewer must not
have built the benchmark or produced its run. This is the owner's additional review, on the
explicitly confirmed OpenAI Codex route. It does not replace the ordinary Sol reviews or product model.

- Review the exact Learn candidate, benchmark and scoring code, pinned corpus and question
  manifests, distractors, fixed answer mappings, actual ordered Learn retrieval outputs, and the
  report together. Verify independent ground truth with stable passage identities and places fixed
  before retrieval; no gold text/IDs in the query, expected-answer or result-driven corpus
  selection, weakened distractors, answer substitution, hidden retries, duplicates, dropped
  questions, or excluded misses. Report provenance and identifiers sufficient to reproduce the
  same inputs, command and result without private data or credentials.
- Check the hit@5 calculation from emitted Learn results, never from raw vector-store points or
  historic vectors alone. The fixed RU→RU and EN→EN sets are independently **1,190 questions
  each**, and each must have **at least 1,071 hits**. A hit matches the independently expected
  passage and place within the first five returned results of the admitted course and version.
  Empty, invalid and wrong-source outputs are misses; a foreign course or version appearing in
  results is also an isolation finding even if the answer scores. Check actual recorded edge
  cases, including near-cutoff results, misses and cross-course/version isolation as evidenced;
  cite the concrete samples and check that the report exposes limitations and measurements.
- Use the exact retained, sanitized evidence and benchmark code. Inspect and, if needed,
  recalculate from the saved outputs; do not rerun the full benchmark without a documented
  evidence gap or affected correction that cannot be checked narrowly. Correct substantive and
  minor in-scope findings in their existing tickets and have the same Astra reviewer recheck
  only the findings and affected artifacts. Record the reviewed artifact revisions, actual
  requested route, findings, fixes and outcome in the [product-check receipt](map.md#independent-t4-quality-review).
  Missing real outputs or review evidence is not a pass. No answer-generation grading, external
  processing service, additional paid benchmark calls, or separate test project.

## Out of Scope

- Panel screens, progress widgets, Penpot work, a new SDK component or new events. Task 18 owns
  later module preparation states, not this build. No panel or browser test is added to prove a
  non-existent screen.
- Creating or approving the plan (`withoutFullBase` write: Task 16), preparing modules (17/18),
  teacher dialogue (20), import/export (42/43), OCR/recordings (49/53), large-source handling (38),
  version adoption or erasure (40), and standalone cloud processing, pricing and uncertain payment
  (55). Do not implement other operation kinds here.
- Plugin provisioning, process lifecycle, background builds, new permission or consent mechanisms,
  alternate transport/profile, cloud fallback and new publication or release work. No implementation
  or dependency setup in this specification step.
- A vector-store choice UI or chat menu, configuration or installation of an alternative store,
  a second adapter, provider switching, or an automatic fallback to another vector database.

## Further Notes

### PRD §11 traceability

[PRD §11](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) describes
product scenarios, not tests already passed. “Contributes” identifies the part supplied here,
not delivery of the entire scenario. “Outside” adds no DSL-47 implementation or check.

| Scenario | DSL-47 story / decision or exclusion |
| --- | --- |
| 1 — Plan from multiple sources | Contributes searchable current material and provenance (US-01, US-10, US-12, US-17; D2–D4). Assembling the plan is Task 16. |
| 2 — Diagnosis in chat before plan | Contributes draft wait status and usable sources before the plan (US-03–US-05, US-17; D3–D4). Diagnosis and plan proposal are Tasks 15/16. |
| 3 — Explicit first module preparation | Consumer only (US-17, US-26; D5–D6): base build does not start module preparation. |
| 4 — Open lessons in any order | Outside: lesson access and order. |
| 5 — Mark theory studied | Outside: study progress and scoring. |
| 6 — Full solution | Outside: solution access and scoring. |
| 7 — Deterministic and open grading | Outside: submission and grading; D1 does not change open-work consent. |
| 8 — Attempts and technical failures | Outside: attempt limits and grading failures. |
| 9 — Scoring thresholds and result policy | Outside: scoring rule changes and confirmation. |
| 10 — Workspace/chat change and recovery | Scope only (US-09, US-18–US-20; D1, D5–D6): same-course operation read and durable progress do not depend on the original chat remaining visible; no reading-position or answer-draft work. |
| 11 — Visible unread material and choice | Contributes the distinction between unread gaps and read but not indexed, with usable fallback (US-14–US-16; D3–D4). Gap choices remain in the existing flow, not a new question here. |
| 12 — New source version does not rewrite history | Owns eligible search versions, incremental and replacement bases, and preservation of old links and content (US-10, US-22–US-24, US-26; D3, D6). Task 40 owns accepting a new version. |
| 13 — Chat, not panel actions | Owns the addressed native material read/search and chat operation/wait/stop/resume behavior (US-03–US-09, US-17–US-21; D1–D5). No panel UI, chat switch, form, board state or component. |
| 14 — Weighted assignments do not distort progress | Outside: progress computation. |
| 15 — Installed-course onboarding and diagnosis | Outside the install/diagnosis flow; reused later under Task 43, not an installed-course build here. |
| 16 — Unprepared modules block export | Outside: export readiness and preparation. |
| 17 — Passing threshold vs. progress | Outside: pass status and progress. |
| 18 — Last or best result | Outside: scoring mode/attempt history. |
| 19 — Recipient's private instance | Scope only (US-09, US-25–US-26; D1, D3, D6): no cross-course mutation or search; no package or import changes. |
| 20 — Quote into the current chat draft | Outside: no panel quote insertion or automatic submission; source reference stability only (US-26; D6). |
| 21 — Correction, regrade or new exercise version | Outside: no changes to exercises or attempts. |
| 22 — Authorized link/external fact-checking | Contributes search over already-read authorized results; keep native access and no arbitrary external routing (US-07–US-09, US-12, US-16–US-17; D1–D3). No URL acquisition or web fact-check feature. |
| 23 — Optional execution engine | Outside: not the local search toolchain. |
| 24 — Add a language | Outside: execution language configuration. |
| 25 — Remove a language | Outside: execution and its confirmation. |
| 26 — Unavailable execution environment | Outside: code execution failures and attempt handling. |
| 27 — Refusing executable practice | Outside: practice choices; no change from refusing search setup. |
| 28 — Validate generated executable tasks | Outside: exercise generation and control runs. |
| 29 — Later execution changes and imports | Outside: exercise/package lifecycle and approvals. |
| 30 — Cross-platform execution acceptance | Outside: this Task checks its isolated local-search product path, not the execution-platform matrix. |

### Designs and sources

- **Screen groups and state names: none.** The [Task](../dsh-learn-roadmap/issues/47-course-knowledge-base.md)
  and [screen inventory](../dsh-learn-roadmap/screens.md#screen-groups) agree. `none`, `building`,
  `partly-ready`, `ready`, `failed`, `outdated`, and operation `running`, `stopped`, `failed`, `done`
  are tool/chat states, not screen IDs. The later Task 18 `C-13` module indicators are excluded.
- The [preparation, decisions and exact owner correction](../dsh-learn-roadmap/issues/47-course-knowledge-base.md#preparation)
  resolve precedence over older server-lifecycle and disclosure wording. See the
  [agent-owned rule](../../docs/agents/task-description-template.md#course-material-tools),
  [Glossary](../../GLOSSARY.md#language),
  [ADR on local search](../../docs/adr/0002-local-material-processing-and-rebuildable-search.md), and
  [ADR on storage](../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление).
- Contract anchors: [native text read](../../docs/contracts/creation-materials.md#learn_material_readtext),
  [search](../../docs/contracts/creation-materials.md#learn_material_readsearch),
  [preview](../../docs/contracts/creation-materials.md#learn_previewknowledge-base),
  [start](../../docs/contracts/creation-materials.md#learn_work_startknowledge-base),
  [operation read](../../docs/contracts/creation-course.md#learn_course_readoperations),
  [stop](../../docs/contracts/creation-course.md#learn_stopoperation),
  [base states and composition](../../docs/contracts/entities/materials.md#база-знаний-курса),
  [ordered publication](../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда), and
  [search index](../../docs/contracts/creation-materials.md#хранилище-базы-знаний).
- Evidence inputs: [trial and limitations](../../docs/research/knowledge-base-search.md#measured-quality),
  [fixed questions and licenses](../experiments/README.md#vectors), and
  [pinned candidate artifacts](../../docs/contracts/local-search-installation-plan.md#закреплённые-артефакты).
  Historical hit@5 figures (98.4% RU→RU and 99.3% EN→EN) are not results for this implementation.
