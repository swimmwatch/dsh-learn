# DSH Learn architecture

Use the [operation catalogue](contracts/operations.md) to find the feature and Task that own a change. The [contracts](contracts/README.md) define behavior; this document assigns code ownership. The paths below are relative to `packages/learn/` unless stated otherwise. The folder map describes where new code goes, not folders to create in advance.

## Folder map and imports

Group by feature first, then by layer. The feature folders are `library` (course lists and summaries), `reading` (navigation and lesson content), `authoring` (creating and changing courses), `practice` (exercises, attempts and execution), `materials` (source processing and search), and `transfer` (export and import). Add a layer only when it has a responsibility to own.

| Location | Responsibility and allowed dependencies |
| --- | --- |
| `src/host/index.ts` | Host composition: assemble the store, feature modules and native DSH registrations. No feature rules or feature-specific readiness gates. |
| `src/host/<feature>/service.ts` or `service/`; `model.ts` or `model/` | The workflow owns the rules and receives the narrow storage interface it needs. The model takes explicit values and performs no I/O. Split either layer by responsibility under its directory; the same import rules apply. Other features use `<feature>/index.ts`, not these layers. |
| `src/host/practice/service/runner-client.ts`; `src/host/practice/service/runner/` | The plugin-side client reads and validates status over private native IPC. The runner side owns the listener, its socket or pipe lifecycle, authentication and bounded `/v1` dispatch to supplied status and change handlers. The Host-only practice model normalizes bounded execution evidence; the cleanup workflow acts through the exact-ownership inventory interface. These modules do not register DSH RPC, browser routes or process admission. |
| `src/host/<feature>/storage/` | Owns access to the feature's tables and records. Implements the storage interface without calling the workflow or transport. |
| `src/host/storage/` | Host-only store infrastructure: opening and locking the store, the record envelope and generation fence ([Task 54](../.scratch/dsh-learn-roadmap/issues/54-safe-storage.md)), per-course write serialization and startup recovery coordination ([Task 60](../.scratch/dsh-learn-roadmap/issues/60-write-and-recover.md)). Feature storage owns its table-specific reads, writes and recovery decisions; composition supplies their implementations to the common store. |
| `src/host/rpc.ts` | The one registered RPC service delegates to feature public modules. Only Host composition imports this adapter. |
| `src/host/sidebar-availability.ts` | Host-only sign derived from native profile bundle inventory. No library projection, store access, Client dependencies or public transport. |
| `src/host/types.ts`, `src/host/types/` | `types.ts` is the entry for `dsh-learn/types`: request/result declarations and typed error details, never exported through the package root. Split declarations by responsibility in `types/` and explicitly re-export types from `types.ts`. Other modules use the entry, not its parts. |
| `src/host/<feature>/{tools,http,events}/` | Agent variants and authenticated HTTP file handlers adapt calls to the feature workflow. The feature owns which invalidations a confirmed change emits; the Host RPC service exposes the common change stream. The stream carries no learner content. |
| `src/host/<feature>/agent/` | Bundled skills and short instructions owned by the feature. Task 13 owns delivery through the public skills provider and `ctx.systemPrompt.section`, not a new loader or preset. |
| `src/client/index.ts`, `src/client/locale.ts` | Client composition: mount the generated contribution when present, register the panel and merge dictionaries into one locale namespace. Dispose registrations with the plugin. |
| `src/client/watch-changes.ts` | Owns the `watchChanges` subscription and cursor per window using native `$stream`; it validates and accepts each opening. Client composition starts and disposes it, never a tab copy. |
| `src/client/<feature>/` | `api.ts` calls the generated client and maps codes to Client outcomes. A window controller owns shared requests and state; hooks subscribe and report visibility. Components render state and forward intent. Locale keys are feature-prefixed, with English as fallback and a Russian translation for each key. |
| `src/shared/` | Browser-safe types, constants and pure rules needed by both halves. Use the generated RPC types rather than restating them here. |

The internal check workflow lives in `src/host/practice/service/runner/`. In that directory,
`check-input.ts` validates request files and builds the TAR stream; `container-settings.ts` owns
the work paths and prepares the container and stream bounds. `docker-engine.ts` builds the wrapper
that extracts the files and frames the report before exit, and declares the `DockerReportDriver`
boundary that tests substitute for transfer, start/exit confirmation, drain and inspection.
`check-output.ts` collects bounded streams and classifies completed evidence through the Host model;
`check-run.ts` composes those owners with `container-run.ts` for single-check admission and
`owned-cleanup.ts` for reconciliation. `owned-objects.ts` owns exact identity and mark validation
for lifecycle observations and cleanup. Substituted driver tests do not establish physical Docker
behavior. Restriction evidence belongs to release verification, not profile installation.

`install-profile.ts` composes the native `docker-check-*` driver and the substituted command/launch
seam. `local-docker.ts` projects only the Docker CLI's selected endpoint and pins native commands
and attached processes to a local Unix socket. It rejects nonlocal and unknown endpoints; changing
the selected socket requires restarting the runner. This checks the transport, not administrator
control of the socket or daemon. `docker-check-create.ts` reconciles creates by exact labels;
`docker-check-streams.ts` observes start, exit and bounded drain. `docker-check-cleanup.ts` must
confirm exact inactivity before freeing the check slot: for `created`, it uses non-forced removal
and an absence check rather than trusting a snapshot while start may still be pending. This uses
[Moby start serialization](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/start.go) and
[removal state](https://github.com/moby/moby/blob/docker-v29.1.3/daemon/delete.go); separate inspect
and mutation are not atomic against external administration.

`profile-state.ts` sequences the pinned pull and the six qualification controls. An unavailable
Engine hides but does not erase stored profile facts. An Engine version change alone does not
invalidate them, rerun controls or change the release admission gate.
`pending-check-state.ts` validates that a stored run mark has exactly one active create-capable
change. `check-profile-scope.ts` records the selected shipped profile before dispatch and retains
the run association until exact cleanup. `restore-runner-state.ts` uses the same durable queue for
these links and the terminal removal with its profile facts. An installation/run mark alone is not
a profile link. Without a recorded association, selected removal retains the object and profile facts.
`profile-controls.ts` requires the existing exact, corroborated stop receipt for the fixed ordinary
time control; a late natural exit keeps the ordinary result semantics but does not qualify the profile.
`deadline-target.ts` identifies the fixed report wrapper and check command without adding a payload;
`docker-check-stop-evidence.ts` correlates the terminal observation with Engine events. The extra
causal check is scoped to qualification because generic learner code cannot supply the same fixed
fixture guarantee. See the [local runner and result precedence contract](contracts/exercises.md#предел-раньше-отчёта).

Within a Host feature, adapters call its workflow; the workflow depends on its storage interface and pure model, not the other way around. Storage can import the workflow's interface with `import type`. Only Host composition and feature storage use the common storage infrastructure; that infrastructure does not import feature code. A feature must not import Host composition or the root RPC adapter. Client components (`.tsx`) use hooks (`use-*.ts`), not `api.ts`; hooks can use `api.ts` but must not import `.tsx` components. The feature API uses the generated RPC contribution or the native authenticated file transport as appropriate. Cross-feature imports in either half go through the target's public module. Client imports only client, shared and its declared public dependencies, including the generated contribution and public types; it never imports Host source. Shared code imports neither half. Neither client nor shared imports Node APIs or uses Host environment or credentials.

## Shared mechanisms

Use these before writing anything similar. Each has one owner; the [refactoring after a milestone](agents/refactoring.md) keeps the table complete.

| Need | Owner in `packages/learn/src/` (`host/` unless stated otherwise) |
| --- | --- |
| Open the private store, hold the profile lock, know whether it is ready | `storage/private-store.ts`, `storage/profile-store-lock.ts`, `storage/store-readiness.ts` |
| Run changes of one course one after another | `storage/course-write-queue.ts` |
| Read, classify and write a stored record | `storage/record-envelope.ts`, `storage/record-reader.ts`, `storage/record-writer.ts` |
| Refuse work after an unknown generation; set an unreadable record aside | `storage/generation-fence.ts`, `storage/set-aside-record.ts` |
| Stage, verify, read and remove a file of a course | `storage/stage-course-file.ts`, `storage/verified-course-file.ts`, `storage/read-course-file.ts`, `storage/remove-course-file.ts` |
| Recover after a restart | `storage/startup-recovery.ts`, with the steps that each feature supplies |
| Publish a change of a course so that it is complete or absent | `authoring/service/publish-course-content.ts` |
| Deliver confirmed invalidations during one Host mount | `library/events/index.ts`; writers select the topic after confirmation and scope release |
| Check the size and shape of input | `input-limits.ts` adapts `shared/input-limits.ts` to typed Host errors |
| Validate the canonical lowercase UUID scalar in both requests and stored records | `shared/record-id.ts` |
| Fold and bound the effective library title query | `shared/course-search.ts` |
| Share course read error codes and record unreadability reasons | `shared/course-read-errors.ts` |
| Classify the requested course and read its recipient diagnostic facts | `reading/storage/course-read-facts.ts`; callers apply the gate in their own read order |
| Validate the change cursor's semantic fields and identify its wire issue paths | `shared/change-cursor.ts`; the Host and Client check shape at their own boundaries |
| Render untrusted course Markdown without active HTML or passive external media | `client/reading/index.ts` exports `SafeMarkdown`, the single native-based path for About and Task 08 to reuse |
| Talk to the execution server | `practice/service/runner-client.ts` |

## Where a change goes

- **Operation:** add the feature workflow method and use the owning adapter. For RPC, expose one request object and the result type through `src/host/types.ts`; add the thin `@Remote` method to the registered service. Use native access and shape checks and the contract's input checks. Put `@Remote({ mode: 'stream' })` on the stream method. Before moving an RPC boundary type into `types/`, verify the re-export against the [RPC fixture build](RPC-BUILD.md#grow-the-fixture-not-the-product-archive) and verify that the packed archive includes any referenced declarations. The current build evidence covers types declared directly in `types.ts`, not a split type. Build generated artifacts; never hand-edit them.
- **Table:** keep its schema, reads and writes in the owning feature's `storage/`. Put its recovery logic beside those records and wire it through Host composition into the common recovery flow in `src/host/storage/`. Serialize writes per course and decide against current stored state inside the write. Follow [ADR 0001](adr/0001-course-storage-and-recovery.md) for deciding records, [ADR 0002](adr/0002-local-material-processing-and-rebuildable-search.md) for local processing and rebuildable search, and [ADR 0003](adr/0003-local-practice-execution-boundary.md) for the plugin/execution-server split.
- **Tool or file route:** put the variant or handler in the owning feature. Register it through native DSH facilities; use one route table and enforce the existing file access checks. Keep adapter validation and error conversion at the transport seam, not in the store or view. Use the [tool error form](contracts/tools.md#ошибка-инструмента) and the [HTTP contract](contracts/conventions.md#http-маршруты), not an internal network call to the RPC method.
- **Screen:** put the component, hook, request state and locale keys in the owning client feature. Read the Task's screen states and [design handoff](../.scratch/design-remaining-2084/coding-agent-current/README.md) before introducing UI. Keep shared request identity with the window controller and business rules on the Host.
- **Skill or instruction:** put the content in the owning feature's `agent/` and use the registration from [Task 13](../.scratch/dsh-learn-roadmap/issues/13-agent-course-tools.md). Keep instructions short and reusable; shared business rules still live in feature workflows.

The merged [Task 45 baseline](../.scratch/dsh-learn-roadmap/issues/45-package-rpc-storage.md#contract) (`0f49379`) registered one `dshLearn` service in namespace `dsh-learn`. That service exposes the owner-panel reads `listCourses`, `getCourse` and `getProgram`, and the `watchChanges` stream through generated `./typert` and `./remote` exports. The [native RPC build recipe](RPC-BUILD.md) describes generation and Client mount/dispose via `ctx.remote.$mount` and the scoped `remote.dsh-learn` dependency.

The same-process `ctx.dshLearn` methods `publishCourseContent` and `readAuthoredCourse` delegate to the current ready private store. Authoring follows the deciding course record's plan and composition pointers; Reading follows each selected composition's exact step revision and returns complete text. Missing courses, unpublished drafts, unavailable storage and broken references are distinct. This is authored readback, not a general course or lesson API.

The same-process `ctx.dshLearn.readSidebarAvailability()` does not need the store. `src/host/sidebar-availability.ts` reads the named bundle through the optional native Plugin Manager `listBundles` on each call. It distinguishes the checked version, another version, unavailability and an unconfirmed read. The sign does not describe the Client tab and carries no inventory diagnostics or paths. It is not a Remote endpoint; Task 14 owns any notice.

The Host change stream is mounted before the private store is ready. `library/events/index.ts` retains only 1,000 invalidations for one mount; subscribers track positions, not their own event buffers. An overtaken subscriber cannot silently skip events: it must reopen with its last handled cursor, which receives the current baseline if history is no longer available. A new mount has a fresh epoch. Durable reads, not these events, recover the library. Authoring still notifies the existing in-process observers separately.

`rpc.ts` checks the shared application request byte limit with `input-limits.ts` after native Gateway decoding and admission and maps typed outcomes once. Library reads use the same post-recovery readiness and store as authoring and supply the public Authoring plan and Reading composition readers to the library snapshot. Watching uses the already mounted change stream even when reads cannot reach storage.

A build-only probe using that fixture and Typert `0.3.0-rc.4` added `echoExtra` to a second exported `TypertRemoteService` class. With either the original or a distinct namespace on the second class, the build succeeded and emitted both `echo` and `echoExtra` in the Host and Remote JavaScript, the generated Remote declaration and the client bundle. The single-class control emitted only `echo` of those two methods. This verifies generation, not runtime registration or dispatch. Keep the one-service baseline and delegate to feature modules; no second service is needed for this design.

## Worked example: `listCourses`

[Task 05](../.scratch/dsh-learn-roadmap/issues/05-course-library.md) owns this slice. The signatures show the responsibility split and do not replace the [`listCourses` contract](contracts/reading.md#listcourses).

| File | Interface and responsibility |
| --- | --- |
| `src/host/library/storage/course-list.ts` | `readCourseListSnapshot(): Promise<CourseListRead>` returns one read snapshot (readable records and unreadable summaries) or a typed storage failure. It does not choose the view or order. |
| `src/host/library/model.ts` | Pure `sectionFor` derives the section from points and the pass threshold, not progress. `projectCourseListItem` builds the public item only from selected facts, with no file lookup. |
| `src/host/library/service.ts`, `src/host/library/index.ts` | The workflow exposes `listCourses(request: ListCoursesRequest, signal?: AbortSignal): Promise<ListCoursesOutcome>` through the feature's public module. It combines active-only selection, the contract's filters and literal title search. `orderCourses` groups default order only without a section filter, then uses the latest creation/activity and `courseId`. Activity order puts null activity last and breaks ties by `courseId`. The default limit is 5, allowed limits are 1–50, and an out-of-range offset returns the last page (offset 0 when empty). `items` and `total` come from one snapshot. |
| `src/host/types.ts`, `src/host/rpc.ts` | Declare `ListCoursesRequest` and `CourseListPage` in `dsh-learn/types`; register `listCourses(request: ListCoursesRequest, signal?: AbortSignal): Promise<CourseListPage>` with `@Remote`. Adapt known typed failures to `RemoteError` here; success returns the page, with the RPC envelope supplied by DSH. |
| `src/shared/course-search.ts` | Validates trimmed input before normalization and folds case, NFC and `ё` for literal search. The Host uses the effective query in its selector; the Client joins equivalent valid requests without rewriting the typed query or eliding a raw input rejection. |
| `src/client/library/api.ts` | `loadCourseList` calls the generated `listCourses` method, maps resolved replies to Client outcomes, and distinguishes rejected invocations as fatal local faults. Gateway 0.3.0-rc.4 uses `gateway/internal` both for unary carrier failure and for Host internal faults. Only the window can correlate this ambiguous reply with a stream interruption; no diagnostic text is interpreted or shown. |
| `src/client/watch-changes.ts` | `startWatchChanges` owns the cursor and [change stream](contracts/reading.md#watchchanges). It validates then accepts each opening and sends readiness and invalidation notices. Host history overrun is an unclassified terminal error; after acceptance the adapter tries one new native stream from the handled cursor, and stops if `gateway/internal` repeats at the same cursor. Other terminal failures are not retried. |
| `src/client/library/window.ts` | `LibraryWindow` owns visibility, list and About selection, read intent, the effective display query, shared requests, retry and stale-reply rejection. One visible copy presents the loading skeleton and hands it off when hidden or removed. An accepted opening rereads on `resumed: false` and resumes an interrupted visible list read on `resumed: true`, without rereading unchanged ready data. The window refreshes on `library`, `course`, `course-removed`, `lessons-opened` and `progress`. Exact removal clears the matching About selection and available rows/cards before refreshing. About only opens from available entries; removal does not change the canonical page or its paging metadata. Empty-section classification belongs to the current read and carries unreadable summaries without changing the section count. A terminal watch failure has no Retry action. Only a fatal current list or probe stops list reads for that mount. |
| `src/client/index.ts`, `src/client/panel.tsx`, `src/client/library/use-course-list.ts` | Composition mounts the contribution and binds the window controller into the registered tab; plugin disposal stops the stream and withdraws the contribution. The hook subscribes to the controller and accounts for its copy's visibility. The panel renders its snapshot and never opens its own stream or filters by chat. The initiating copy alone keeps the source control and restores focus on explicit return when the control still exists, not when removal closes About. The panel keeps the shared icon layout mounted even when the list is unavailable. |

`listCourses` has no `courseId` input. Unreadable records stay in `CourseListPage.unreadable` on every page, outside filters and `total`; their presence rules out an empty library. Store unavailability produces `dsh-learn/storage-unavailable`, not a partial or empty page. The agent's [`learn_course_read:list`](contracts/creation-course.md#learn_course_readlist) has its own contract, including drafts and different paging; it is not an alias for panel RPC.

[`getCourse`](contracts/reading.md#getcourse) validates one addressed UUID before reading. The same snapshot owner captures the deciding course record, its exact confirmed pointers and recipient diagnostic facts synchronously within one profile opening. The list and the course view share counts, metrics and continuation eligibility; the course view adds the stored description and rules, ordered plan topics and `changeNumber`. An absent course or draft maps to `course-not-found`; deletion preserves the public `lastFailure` detail. A damaged or newer required record maps to `content-unavailable` for the course, not to an empty description. About keeps its originating entry for return focus independently of the confirmed result, which the window reads once per selection rather than once per copy. Until the file and preparation operation owners land, the view has no served icon and derives topic readiness and captions from confirmed compositions only.

Root tests mirror the Host seams: [course-list projection](../tests/host/library/course-list-projection.test.ts) checks section and item projection; [list-courses](../tests/host/library/list-courses.test.ts) checks the workflow with a snapshot substitute; [course-list-snapshot](../tests/integration/library/course-list-snapshot.test.ts) checks stored metadata and unreadable rows; [native-rpc](../tests/integration/library/native-rpc.test.ts) checks the ordinary generated RPC path through the composed Host; [rpc-errors](../tests/host/library/rpc-errors.test.ts) checks error mapping and unavailable storage with substitutes. The [built Client test](../tests/client/panel.test.tsx) covers activation, opening, the list skeleton, a normal list, focus and disposal; composed tests in the same file exercise actual retry and terminal failure without Retry. [Window tests](../tests/client/library/window.test.tsx) cover query identity, retry, stale responses and visibility. Reuse the RPC build fixture and the tooling tests for package and import restrictions; use no test-only path in production.

## Published program read

[`getProgram`](contracts/reading.md#getprogram) is a unary owner-panel method on the same Typert service. Host composition uses the same store readiness and readers as the library. `src/host/library/storage/course-list.ts` resolves the published plan and composition pointers shared by the library, course and program snapshots. The program snapshot in `src/host/reading/storage/program-snapshot.ts` delivers the addressed course's ordered lesson and step metadata. The `CourseRecord` supplies the change number and recipient-diagnostic scope. The native format is text-only; this read does not load separate content records or files, infer unpublished structure, or write results.

`src/host/reading/service/program.ts` computes the canonical `ModuleView` and `ProgramView` from that snapshot. Task 13 shares the module projector, not the panel transport. The [native RPC test](../tests/integration/library/native-rpc.test.ts) exercises one normal generated call; [snapshot](../tests/host/reading/program-snapshot.test.ts), [projection](../tests/host/reading/program.test.ts) and [RPC handling](../tests/host/library/rpc-errors.test.ts) tests substitute variant inputs or outcomes.

The Reading step snapshot checks those diagnostic facts before material reads. Source proof checks the acting content first, then searches committed history only as needed. Materials supplies the exact reference matcher and classified source facts. `getStep` and `getSource` share the current profile opening, including its whole-text reader, source-chip and copy projections, and classified material inventory. Their public DTOs are declared in `dsh-learn/types`; the reads do not write learning state.

When the native WebServer is present, the same Host registers one authenticated GET/HEAD prefix resource. Reading requires the admitted owner and same-course file use before diagnostics and placement. It proves `step-media` from a published structured-image block and takes material eligibility from the source snapshot, not from MIME. Link projection and the resource share this evidence. Verified file descriptors close on completion, disconnect or unload before the opening releases its lock. This slice does not authorize slides or illustrations and serves PDFs as downloads under the full policy. The [native file-route integration](../tests/integration/reading/native-course-file-http.test.ts) checks normal GET/HEAD on an isolated loopback listener, not installed-product activation.

The course title opens About. Its navigation, summary and topics offer the same course's `ProgramRoute` in the same `LibraryWindow` when the scoped `getProgram` method is present. A header can address the program before metrics are known; no metrics are invented. Eligibility alone does not provide a continuation action; Task 12 owns that destination. `src/client/library/about-page.tsx` keeps one page and one scroll surface while `about-styles.ts` reflows its regions against the pane. The panel copy retains the list scroll position and restores its own source focus on return.

`src/client/reading/api.ts` maps `getProgram` replies, retaining only recognized unreadability reasons and discarding Remote diagnostics. A matching course, preparation, progress or lessons-opened invalidation, or a non-resumed opening, rereads the displayed About page or program. The window owns the program request lifetime, accepted change number, read failures, selected lesson and step IDs, and outline visibility in memory. It tracks pending work separately from the prior result, rejects superseded or smaller replies, and validates the last click received during a refresh against the accepted tree. A stale choice reports that the target is unavailable and starts one confirming read without discarding the open step. Navigation performs no content read, progress write or persistent preference write.

`src/client/panel.tsx` selects the ready program page or lesson frame and gives the primary visible copy the one pending presentation. The initial read uses a structure skeleton; a refresh or retry uses a status outside the togglable outline. `src/client/reading/program-page.tsx` renders the program and shows the diagnostic explanation at the chosen row in the initiating copy. `lesson-frame.tsx` renders the lesson header and step markers and measures the panel to choose between the beside-step outline and the transient overlay. `outline.tsx` renders the tree, keeps local module disclosure and outline focus, and presents the local read failure and retry. Shared route changes do not move focus in another copy. [Program](../tests/client/program-page.test.tsx), [lesson frame](../tests/client/lesson-frame.test.tsx) and [refresh](../tests/client/program-refresh.test.tsx) tests exercise those owners through `apply(ctx)` and the window/stream seam.

## Code rules and enforcement

Use kebab-case file names, PascalCase for types, classes and React components, camelCase for functions and values, and UPPER_SNAKE_CASE for named fixed identities, limits and defaults. Give each constant one owner; plugin identity, RPC namespace, tab ID, locale namespace and storage identity remain distinct. Keep workflow classes for real state, lifecycle or operation ordering; keep transformations as pure functions. Map typed outcomes to wire errors in the transport layer only, without parsing error text. Log codes, counts, states and durations, never learner content, keys or external paths.

Keep the existing per-function complexity limit of 10. The length of a file is a guide, not a limit, and no check fails because of it (owner, 2026-12-26): at 300 to 400 lines ask whether the file still has one responsibility. If it has, it stays whole. Split by responsibility and keep together what is read together; a file made only to stay under a number is a finding of the [refactoring](agents/refactoring.md). See [Linting and Formatting](LINTING.md) for enforcement and regression checks.

## Native write scopes

Task 54 applies the existing feature boundaries to its first storage-backed workflow. A service defines the narrow repository and write-scope interfaces it actually consumes and receives them through its constructor. Feature storage maps records and typed outcomes and may import these interfaces by type only. Host composition supplies concrete adapters; the service never gets an SQL connection, native domain, Cordis context or stored envelope. Common Host storage owns locking, readiness, native acknowledgement and the generation/ownership fence, not feature workflow decisions.

The [Task 54 specification](../.scratch/dsh-learn-roadmap-54/spec.md#owner-decision-transaction-manager-and-adoption) records the native API and its limits: a callback can prepare one supported deciding-record write, not define an arbitrary database transaction. A separately acknowledged preservation write is not rolled back with the deciding record. Do not claim success or retry on an unknown durable outcome. A later feature event is a post-confirmation concern, not part of the write; observer failures cannot reverse durable success. Keep cross-record publication, storage/file coordination and recovery with Task 60. No blanket transport transactions or additional storage connection.
