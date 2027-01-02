# Design acceptance

Decided by the owner on 2026-12-27, after the screens of milestone 1 had passed their checks and still did not look like the designs. Every Task with a `**Designs:**` line other than `none` ends its [product check](../../WORKFLOW.md#product-check) with this one: a fresh reviewer compares the running panel with the designs, uses it like a learner, and writes findings; they are corrected and checked again before the pull request.

The designs were not drawn with the components of DSH, so the panel is no copy of them. It keeps their **substance and details**; the look of a single element may differ.

## What has to match

| Group | Question |
| --- | --- |
| Composition | The same blocks in the same order and grouping? What stands on its own line, on its own surface, centred or beside something, does so here too |
| Hierarchy | Does the same thing catch the eye first? Sizes and weights of titles, text, captions and code relate as on the board; the primary action is recognisable as such |
| Details | Is every icon, marker, divider, caption, count, progress bar and button of the board there, in its place and kind, and nothing that neither the board nor a named rule asks for? |
| Accents and states | Are the current, selected, finished, disabled, loading, empty and error states told apart as clearly as on the board? |
| Density | Seen side by side at the same width, is the air between and inside the blocks alike? |

**May differ** without a finding: the font family, colours, radii, borders and shadows of DSH and its theme; the wording of the language in use; real data; parts that a later Task builds, named with its number. **Contrast wins over the board** (owner, 2026-12-27): when a role of the theme or the 3:1 rule needs another shade, the element keeps its place, kind and emphasis. A dark strip may become another surface of the theme, but it stays a strip: every surface of the board differs visibly from its neighbours in Light and Dark, measured in the picture. In base Light `--dsw-alias-bg-layer-1` to `-3` are as white as the background; an accent may get another colour, but not disappear. **Contrast comes from tone, not from hard lines** (owner, 2026-12-27, on the outlined progress bars): an empty track is a muted solid fill with the accent on top, as on the boards, not a frame in the colour of the text. The 3:1 rule is for what carries meaning, such as a state, a scale, an input or the focus. The frame of a button with a readable label and of a card keeps the soft border of DSH.

**No component in the SDK** is no reason to leave a part out or to replace it by something simpler: build it by the design system of DSH, from its semantic roles, sizes and states, in the shared place of the client, once for all screens.

## Transitions and response

The reviewer clicks through the panel; screenshots alone do not show this:

- **Every control** of the changed screens: at rest, under the pointer, focused by keyboard, selected, disabled, and pressed as far as the DSH component shows it; controls of our own always. Each change is visible, fits DSH and does not move its neighbours. After a mouse click no keyboard focus frame appears around a title or a button.
- **Every way between pages** and back, tabs, paging, search, opening and closing: nothing jumps. The frame of the page, its scroll position and the parts that both pages share keep their place while content loads; no content flashes, disappears and returns, or is pushed down by a notice.
- **Loading** that is short and loading that is long, by a delayed answer; then the error and the retry.
- **Animations**, where there are any: smooth, short, the same for the same thing, interruptible, and off with `prefers-reduced-motion`. A change that DSH itself animates is animated here too.
- **Fast use**: two quick clicks, a click during loading, back during loading, and a change of the panel's width.

A jump is proved, not described: a Playwright test takes the positions of the shared parts and the scroll position before, during and after the transition. What needs the eye is recorded as a short video or a series of frames.

## Material

- **Designs come from live Penpot.** The Light snapshots of revision 2295 are older than the file and lack states; use them to find a board quickly. A Session gets the boards of its Task once, during preparation. Use the [batch exporter](#export-board-originals) first. All Sessions share one editor; do not hold it longer than needed. Reading only; a design is changed only when the owner asks for it.
  1. On homelab-worker `~/.local/bin/penpot-connect`, then the rules of the kit that the Host's `AGENTS.md` names. If a tool says that the plugin is disconnected or suspended, run it again and repeat the call once.
  2. Use `export_shape` with the board ID and without `filePath` only as a single-board fallback when the batch path is unavailable or a particular original cannot be used. Reconcile any pending submit first; do not re-export verified originals. **Look at each picture: a PNG can be structurally valid but lack text.** Record the failure and export the needed sections if the original remains unusable.
  3. Sizes, spacing, icons and roles in question are read from the board by `execute_code`, through `penpotUtils.getPageById(pageId).getShapeById(boardId)`: a search over all pages is slow and can break the connection.
  4. `~/.local/bin/penpot-connect stop` as soon as the pictures are there: its browser holds up to 1 GB of the memory that all Tasks share.
- **The same content.** The stand shows a course with the texts, counts and states of the board, in Russian, at the widths of the boards. What the sample course lacks is added to the fixture. Without it only half of a board can be compared.
- **Pairs.** One picture per state and width with the board on the left and the panel on the right, in base Light: the same view, the full height of the content, the pointer outside and no focus. Hover and focus get pictures of their own. Base Dark and `dsh-claude-style` are looked at without a board. States that are hard to reach, such as loading and errors, are produced by the fixture, not skipped.

### Export board originals

Use the [repository runner](../../scripts/penpot-export/run.py) with the standard authorized `penpot-editor` tab on the exact file and no concurrent editor use. Prepare a private `boards.json` with the editor `origin` (scheme and host, no path), `file` UUID, `boards` (objects with `page` UUID, `id` board UUID and optional pixel `width`) and `exclude` (UUIDs already exported or submitted with unknown outcome; `[]` only after reconciliation). Use the exact IDs from the Task and screen index. From the repository root, with the installed `agent-browser` on `PATH`:

```sh
python3 scripts/penpot-export/run.py plan "$manifest"
python3 scripts/penpot-export/run.py run "$manifest" "$new_output"
```

`plan` is offline. Set `new_output` to a previously absent directory under the Task's private design evidence; its parent must exist. `run` submits at most four boards from one page at a time, saves each raw ZIP, and verifies PNGs, revision and readback. Inspect each verified image visually. `manifest.json` is the complete-run register; after an interruption, trust only `verified` ledger records, not the presence of files in `png/`. Do not retry an uncertain POST or reuse an output directory. Stop only the connector you opened. No new profile, credential readout or session save is needed.

The existing worker-only Python runner is retained for its standard-library ZIP/PNG validation. Its offline checks run with `python3 -B -m unittest discover -s scripts/penpot-export -p test_run.py`; the browser payload tests run in the repository's standard suite.

The async [route](https://github.com/penpot/penpot/blob/eaac3f58c42a56943c9e8e2ed4aedf580d4542dd/exporter/src/app/router.cljs#L18-L59) and [job handler](https://github.com/penpot/penpot/blob/eaac3f58c42a56943c9e8e2ed4aedf580d4542dd/exporter/src/app/handlers/jobs.cljs#L20-L60) are pinned to Penpot 2.19.5 as a protocol reference, not a claim about the deployed version. The runner does not use the synchronous export endpoint.

#### Deliberate current originals

The ordinary runner rejects every excluded root. Only a separate owner decision for an exact new current operation may admit a single page-scoped batch of up to four historically unknown roots. This is not a retry or reconciliation of the old jobs: the old outcomes stay unknown, the manifest retains all exclusions, and previous evidence and ledgers remain unchanged. Do not mix in verified, unexcluded or substitute roots.

On the Linux worker, use the Task's one designated checkout and the fixed private root `.local/penpot-export/deliberate-current/` relative to that checkout, not the invocation directory. The authorized operator prepares its real `approvals/`, `history/`, `receipts/` and `outputs/` directories before preflight. There is no flag or environment setting to change that root. Keep the owner-reviewed approval and historical evidence there; identify the approval by a plain filename in `approvals/`. Preserve the two historical files byte for byte under `history/`; do not transform them to pass preflight. Keep `receipts/` for the runner's receipts only.

The separate owner-approved JSON record has these exact fields:

- `kind`: `penpot-deliberate-current-v1`; `operationId`: a new canonical lowercase UUID for this owner decision.
- `manifestSha256`: SHA-256 of the exact `boards.json` bytes, binding origin, file, page, root order, exact pixel widths and all exclusions. Each deliberate root appears in both `boards` and `exclude`.
- `output`: the exact string `outputs/<operationId>`. It must not exist. Do not supply a positional output path in this mode.
- `revision`: exact expected current `file`, `project`, `revn` and `modifiedMs` as returned by the existing revision check. The operator can obtain this token with the separately authorized read-only command below; `plan` cannot fetch it.
- `history`: `exclusionManifest` and `unknownEvidence` each give a `name` in `history/` and the `sha256` of its preserved bytes. The old exclusion manifest contains the same `origin`, `file` and complete `exclude` list. `roots` names each historical root in manifest order as `page`, `id`, `width` and the 1-based `line` in the preserved `scope.tsv` with columns `status`, `label`, `root`, `width`, `height`. The runner checks status `old-submit-unknown-no-retry` and the exact root UUID and width in their columns. The owner verifies the file and page binding against the historical evidence and board index; the TSV does not attest those fields.

```sh
python3 scripts/penpot-export/run.py revision "$manifest" "$new_token_file"
python3 scripts/penpot-export/run.py plan "$manifest" --deliberate-current "$approval_name"
python3 scripts/penpot-export/run.py run "$manifest" --deliberate-current "$approval_name"
```

Run `revision` only when separately authorized, with the exact editor file and appropriate page already open. It uses the existing workspace route and file guard and the same-origin authenticated GET with redirects refused. Keep the whole manifest and its exclusions: `revision` checks the manifest but does not check or admit an export. Choose a previously absent token file in an existing private Task evidence directory outside the deliberate operation tree. The runner writes only the validated four fields to that file with owner-only permissions; request diagnostics contain only fixed progress or a sanitized failure category. There is no approval, reservation, export POST or retry. A token is not proof of page or board identity, approval to export or reconciliation of any previous request.

`plan` is a read-only offline preflight: it checks the exact scope, historical bytes, absent output and unspent operation and roots. It can be repeated before a claim and does not check the live revision or reserve anything. `run` repeats those checks, then takes an exclusive lock on `receipts/`, rechecks the receipts under that lock and exclusively creates `receipts/<operationId>.json`. It syncs the receipt and each directory through the checkout root while holding the lock. A lock or sync failure stops before contacting the browser. The sealed receipt spends both the operation ID and each root for that exact origin and file. Changing the ID, page, order, width or revision, or requesting any overlapping subset or superset, does not permit reuse. Renaming the approval or moving the output does not help. An unreadable or unrecognized receipt blocks deliberate runs until reconciled; there is no reclaim command. Never remove, replace or relocate a receipt to retry.

Before the one possible POST the existing authorized editor lookup must match the complete approved revision; after the ZIP the normal revision check still applies. The POST itself does not select or pin a revision on the server. A receipt is not a successful submit, a verified original, or evidence that the earlier requests reached Penpot. Apply the usual ZIP, PNG, ledger and visual checks to the new output only. If anything is uncertain, stop and reconcile; a failure, an interruption, a revision mismatch or an uncertain POST never releases a claim.

This procedure trusts the operator and the private evidence tree in the designated checkout. It is not owner authentication by signature, a distributed replay registry, or a guard against someone who can forge approvals, delete receipts or move to another checkout. Keep the approval, immutable historical bytes and receipts together under that one Task-local root.

## Steps

1. **While building.** The implementer opens the boards before writing code and compares his own pairs before `ticket-self-check`. A part that the panel cannot show like the board is asked about then, not reported afterwards.
2. **Collect.** `simple` subagents take the pairs and videos.
3. **Review.** A fresh `reviewer`, not an author of the Task, uses the skill `penpot-design-to-code-review` for the comparison, answers the two sections above for every state, and clicks through the panel himself. From the skill he takes the mapping of board to code and the matrix of states. Boards are named by ID instead of a selection, the severities are those below, nobody is asked at its checkpoints, and equal pixels, tokens and px deltas are no criteria. The result is a table: state, board ID, what differs, severity, picture.
4. **Correct** every critical and major finding, and the minor ones in the files that are touched.
5. **Check again**, the same reviewer: his findings and everything the corrections touched. Repeat until no critical or major finding is open; after `stuck.attempts` rounds: [Stuck runs](../../WORKFLOW.md#stuck-runs).
6. **Record** the table and the paths of the pairs in the outcome entry. Dot looks at the pairs itself and names in its report to the owner what still differs, in plain words.

| Severity | Meaning |
| --- | --- |
| Critical | Something the learner needs to act or to understand is missing or cannot be used |
| Major | Composition, hierarchy, a surface, an accent or a state is lost, or a detail whose loss changes one of them; a transition jumps or flashes; a control does not respond visibly |
| Minor | A learner would not notice it without the board beside it |

A difference that was found and only written down is not accepted. Only the owner accepts a critical or major one, and the entry quotes him.

## Milestone theme review

For the theme review before product milestone acceptance and refactoring, take the closed scope from that Task: Learn screens, states and interfaces first shipped or visibly changed in the milestone. Include a revised earlier view only for its delta. Before changing a shared Learn role, name the affected prior surfaces and verify only those consumers of the changed role; leave the rest of the preceding milestone out of the matrix. Use the actual integrated build, not a capture from an earlier Task.

1. **Pin.** Record the packed Learn revision, fixtures, effective DSH and Claude Style versions and settings. Check the in-scope states in Base Light/Dark and Claude Style Light/Dark at their applicable panel widths. Use the screen map's samples and the Task's specific widths and handoffs. Record the actual board `rootId` for each indexed state in the review plan and its evidence. For an interface without a full board use the cited sheet, state or contract; apply the normal [design and interaction checks](#steps) to the changed surfaces.
2. **Reuse approved themes.** Exercise the approved representative types in a disposable DSH with no keys: a different palette, hard angles/bold borders, and glass/translucency with wallpaper. Reuse an existing approval for the same exact theme releases and sources if still compatible; record it and do not ask again for selection or installation. New versions, replacements, or additions require compatibility, source and license checks and explicit owner approval before installation. If approval or compatibility is missing, record the affected case as not run.
3. **Observe and correct.** Check composition, readability, meaningful state, focus and contrast in the actual background; exercise applicable control, loading, error/retry, and transition states, including narrow layouts, rapid interaction and reduced motion where relevant. Use the native DSH semantic roles at the smallest common Learn owner. Fix Learn defects and recheck affected cases. Record external host/theme defects and unrun cases separately, not as passes. Do not patch vendors, add theme-targeted overrides, or repeat feature, platform or vendor certification under each theme.
