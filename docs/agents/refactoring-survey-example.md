# Worked example: verify a pinned survey

This bounded exercise uses the milestone [Survey, Choose, Record and Resume](refactoring.md#survey-operating-steps). It observes the record and operator decisions, not Git or the DSH runtime. The fixture has its own eight-item checklist so every cell is visible; it neither replaces nor limits the [milestone checklist](refactoring-checklist.md). No product code, live survey or ticket selection is involved.

## Reproduce the inputs

Run this block in Bash with no Git environment overrides. It creates a new disposable repository and works only in that directory. The survey replay only reads the synthetic snippets; no build or test execution is required. The fixture and line citations can also be inspected directly below: in each heredoc, the first content line is line 1.

```bash
set -eu
export LC_ALL=C GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
export GIT_AUTHOR_NAME=Fixture GIT_AUTHOR_EMAIL=fixture@example.invalid
export GIT_COMMITTER_NAME=Fixture GIT_COMMITTER_EMAIL=fixture@example.invalid
export GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z
fixture=$(mktemp -d)
cd "$fixture"
git init --quiet --object-format=sha1 --initial-branch=fixture --template=
commit_fixture() {
  git add .
  git -c core.hooksPath=/dev/null -c commit.gpgSign=false commit --quiet -m "$1"
}
mkdir -p client experiments host shared tooling
cat >client/preview.ts <<'EOF'
export const preview = (points: number) => points >= 0
EOF
cat >experiments/README.md <<'EOF'
Reference manifest: scan.ts is an authored prototype; tooling/scan.json sets the count limit and supplies sample labels.
scan.generated.txt is only the captured count for that input; no code or test reads it.
EOF
cat >experiments/scan.ts <<'EOF'
export const scan = (labels: string[], maxLabels: number) =>
  Math.min(labels.map(label => label).length, maxLabels)
EOF
printf '2\n' >experiments/scan.generated.txt
cat >host/quote.ts <<'EOF'
import { allows } from '../shared/threshold.ts'
export const quote = (points: number) => ({ accepted: allows(points) })
EOF
cat >host/report.ts <<'EOF'
export const report = (points: number) => ({ accepted: points >= 0 })
EOF
cat >shared/threshold.ts <<'EOF'
export const minimum = 0
export const allows = (points: number) => points >= minimum
EOF
cat >tooling/scan.json <<'EOF'
{"labels":["oak","ash","elm"],"maxLabels":2}
EOF
cat >tooling/scan.test.ts <<'EOF'
import { scan } from '../experiments/scan.ts'
import fixture from './scan.json' with { type: 'json' }
if (scan(fixture.labels, fixture.maxLabels) !== 2) throw new Error('Expected capped count of two')
EOF
commit_fixture 'Previous source'
S0=$(git rev-parse --verify 'HEAD^{commit}')
cat >experiments/scan.ts <<'EOF'
export const scan = (labels: string[], maxLabels: number) =>
  Math.min(labels.length, maxLabels)
EOF
commit_fixture 'Survey source'
S1=$(git rev-parse --verify 'HEAD^{commit}')
printf 'export const minimum = 0\nexport const allows = (points: number) => points > minimum\n' >shared/threshold.ts
commit_fixture 'Change the shared eligibility boundary'
S2=$(git rev-parse --verify 'HEAD^{commit}')
mkdir -p docs/agents
rules=docs/agents/refactoring-checklist.md
cat >"$rules" <<'EOF'
6. Decide each product rule in one place.
7. Give each product threshold a single named owner; cite its declaration and consumer references.
8. Reuse shared runtime mechanisms for storage, dispatch and events when those responsibilities exist.
9. Keep each small helper in one place; compare inline copies too.
10. Prefer existing facilities to a home-grown runtime or standard-library replacement.
11. Justify abstractions by demonstrated variation, lifecycle or responsibility.
37. Test at the interface with independent expected values.
42. For a cross-owner pattern candidate, name exact places and harm, compare simpler options, record gain and cost, and name behaviour-preserving interface tests for a proposed change.
EOF
commit_fixture 'Survey checklist'
C1=$(git rev-parse --verify 'HEAD^{commit}')
# Replace only line 2. Source remains pinned independently of this checklist commit.
revised=$(awk 'NR == 2 { $0 = $0 " For quote, report and preview, record the exact public result at equality." } { print }' "$rules")
printf '%s\n' "$revised" >"$rules"
commit_fixture 'Require published equality evidence'
C2=$(git rev-parse --verify 'HEAD^{commit}')
for pin in S0 S1 S2 C1 C2; do printf '%s %s\n' "$pin" "${!pin}"; done
for pin in C1 C2; do printf '%s blob %s\n' "$pin" "$(git rev-parse "${!pin}:$rules")"; done
```

## Synthetic eligibility contract

For the same points input, quote, report and preview publish one eligibility verdict, even though their result shapes differ. Shared owns the threshold and the decision about whether equality qualifies. Any change to either must apply to all three publications. This is a fixture design input, independent of the pinned implementations, not a DSH Learn product contract.

## Operator steps

1. Reproduce the pins. Read `git show "$C1:$rules"` and the [pinned source paths](#path-evidence) with `git show "$S1:$path"`. Use the fixture checklist line numbers above, not the milestone checklist's line numbers. Compare `S0` with `S1` only to identify the deliberately untouched paths.
2. Enumerate `git ls-tree -r -z --full-tree "$S1"`. Split at NUL and remove metadata through the first tab. Copy exact inventory paths into one list and exact primary assignments into another; keep duplicates until checked. For these paths (no newlines), compare sorted newline lists: `comm -3` for differences, `sort | uniq -d` for repeats. Compare tree versus classified paths, then included versus assigned paths, and also compare the path-to-shard pairs. Read both exclusion reasons against the pinned source. Unknown classifications or extra paths are gaps, not owned paths by default.
3. Walk each shard's full path scope and all eight items, then compare items 6–11 and 42 across areas. Use the existing record sections below. The shard owner names and cross-area reader are fixture roles, not a claim that separate agents produced those sections.
4. Give a fresh reader both pins and the record. The reader re-derives the classifications and assignments, reads the source, rules and cross-area evidence, and records the outcome before Choose. Replay each variant from the complete baseline, never by stacking mutations. A repaired variant needs a targeted independent recheck; the complete baseline does not close gaps in another record or at another pin.

### Expected outcomes before checking

The expected partition comes from the fixture design, not from transcribing the record or collecting command output. The exact included path-to-shard pairs are:

```text
client/preview.ts           Client
experiments/scan.ts         Tooling
host/quote.ts               Host
host/report.ts              Host
shared/threshold.ts         Shared
tooling/scan.json            Tooling
tooling/scan.test.ts         Tooling
```

The excluded paths are `experiments/README.md` (reference only) and `experiments/scan.generated.txt` (capture only); unresolved is empty. The only `S0` to `S1` source change is `experiments/scan.ts`; in particular `host/report.ts` is still included. At both pins, the three sample labels and the `maxLabels` setting of 2 should produce the count `2`; without the cap the count would be `3`. Expect every item answer and cross-area comparison to have support; the duplicate eligibility implementations are findings, not coverage gaps.

| Variant applied to a fresh copy | Expected diagnostic or reassignment | Expected coverage state |
| --- | --- | --- |
| Omit `host/report.ts` from classification and Host's assignment and path evidence | Tree vs. classified set is missing precisely `host/report.ts`; the smaller included and assigned sets still agree with each other | Incomplete inventory, assignment and Host results that relied on full scope |
| Add `host/quote.ts` to Client's assignment, without removing it from Host | Same unique paths and a repeated `host/quote.ts`; Host and Client both claim it | Incomplete ownership for that path |
| Remove the Host/11 cell | Host/11 missing | Incomplete Host/11 |
| Change Shared/6 to just `clean` | Shared/6 has no location or reason | Incomplete Shared/6 |
| Replace Client/6 with `clean — client/preview.ts:1 delegates to Shared` | Cell is filled but the line computes its own predicate | Incomplete Client/6 |
| Replace Tooling/37 with bare `n/a` | Missing reason; `tooling/scan.test.ts:1–3` makes item 37 applicable | Incomplete Tooling/37 |
| Interrupt at `S1/C1`: lose only Tooling/37 and the cross-area 42 row; retain the decision in Findings | Tooling owner and cross-area reader receive only those gaps | Supported work retained; Choose pending |
| Repin only source to `S2`: change how Shared treats equality | Re-read Shared's boundary and Host and Client evidence that compares or relies on it; retain Tooling | Affected work stale despite no local Host/Client edits; Choose pending |
| Repin only checklist to `C2`: item 7 now requires public equality results | Reassign Host/7, Client/7 and cross-area 7; retain Shared and Tooling | Affected answers stale with unchanged source; Choose pending |
| Merge original findings `F-H` and `F-C` | One root cause with both original IDs and their item references and locations | No loss of evidence or new gap |

## Completed survey record

### Pins

All locations below refer to source `S1` or checklist `C1` unless noted. The `S0`, `S2` and `C2` pins are separate inputs for variants.

| Pin | Commit ID | Checklist blob ID |
| --- | --- | --- |
| `S0` previous | `fa5e6ece74272ec1fd3845cc673b31a00bce8c44` | — |
| `S1` source | `6a7dfe2a785ed4827cbe20dbd551455dfd67fdf2` | — |
| `S2` shared-boundary variant | `d0a2c441dcff57fa6cc3a6389dfdbd34114f8ed0` | — |
| `C1` checklist | `2c3dfe4ec0310450aec735056adfd813793cb0c8` | `accd4ffeaf2c9b7dea4eb8ce77840ccdf027a83c` |
| `C2` checklist variant | `9a7032198b5ca2634b31d8bacfc6345b915ce4c8` | `7166d343fb0660fa3e05d320025a564f9624eb39` |

### Inventory and assignments

The tree has nine exact paths, with seven included, two justified exclusions and none unresolved. The mixed `experiments/` directory is classified path by path.

| Exact path | Classification and primary shard, or exclusion reason |
| --- | --- |
| `client/preview.ts` | Included; Client, authored client preview |
| `experiments/README.md` | Excluded; reference manifest, not code or input; lines 1–2 document roles only, while `tooling/scan.test.ts:1–3` shows the inputs |
| `experiments/scan.generated.txt` | Excluded; captured count (`:1`), provenance in `experiments/README.md:2`; not an input in `tooling/scan.test.ts:1–3` |
| `experiments/scan.ts` | Included; Tooling, authored prototype beside the capture |
| `host/quote.ts` | Included; Host, authored quote |
| `host/report.ts` | Included; Host, untouched authored report |
| `shared/threshold.ts` | Included; Shared, authored eligibility policy |
| `tooling/scan.json` | Included; Tooling, authored `maxLabels` setting and sample test data |
| `tooling/scan.test.ts` | Included; Tooling, authored test |

| Primary shard | Owner (fixture role) | Exact paths |
| --- | --- | --- |
| Client | Bea | `client/preview.ts` |
| Host | Ren | `host/quote.ts`, `host/report.ts` |
| Shared | Val | `shared/threshold.ts` |
| Tooling | Kit | `experiments/scan.ts`, `tooling/scan.json`, `tooling/scan.test.ts` |

Sol is the cross-area reader role and has no primary assignments.

### Path evidence

All included paths were read in full. Short names refer to exact pinned file/line citations for the item cells and comparisons (for instance, B:2 means line 2 of `shared/threshold.ts`).

| Ref | Pinned path and lines | What was examined |
| --- | --- | --- |
| **P** | `client/preview.ts:1` | Public boolean preview; inline equality-accepting predicate; no host facilities or effects |
| **Q** | `host/quote.ts:1–2` | Shared import and accepted-result field; delegates without duplicating eligibility |
| **R** | `host/report.ts:1` | Public accepted-result field computes the rule inline; path unchanged since `S0` |
| **B** | `shared/threshold.ts:1–2` | Named minimum and central equality-accepting predicate |
| **X** | `experiments/scan.ts:1–2` | Pure label count capped by the `maxLabels` argument; no product rules or I/O |
| **I** | `tooling/scan.json:1` | Three sample labels and an authored `maxLabels: 2` setting; neither a product threshold nor a captured result |
| **T** | `tooling/scan.test.ts:1–3` | Passes the sample labels and the configured cap to the prototype; asserts the independent literal result `2`; no runtime integration |

### Item answers

Item numbers are the literals in `C1:docs/agents/refactoring-checklist.md:1–8`, in the row order below. Read every path in each shard even when the evidence cites just the rule's decisive lines.

| Item | Client | Host | Shared | Tooling |
| --- | --- | --- | --- | --- |
| 6 | `F-C` — P computes the rule already in B:2 | `F-H` — Q delegates; R repeats B:2 | `clean` — B:2 decides eligibility for Q; external copies are elsewhere | `n/a` — X/I/T concern label count only |
| 7 | `F-C` — P embeds B:1's minimum | `F-H` — Q uses B through `allows`; R embeds B:1's minimum | `clean` — B:1 is the named policy minimum; B:2 refers to it | `n/a` — I's `maxLabels` caps a synthetic count in X; T's `2` is a test expectation. Neither is a product threshold. |
| 8 | `n/a` — P is pure; no storage, dispatch or events | `n/a` — Q/R return data only; no storage, dispatch or events | `n/a` — B is pure policy, not a runtime mechanism | `n/a` — X/I/T only count or assert fixed inputs; no such runtime mechanism |
| 9 | `F-C` — P inlines B:2's comparison | `F-H` — R inlines B:2's comparison; Q calls it | `clean` — B:2 holds one comparison in Shared | `clean` — X owns the capped count; T invokes it with I's data and setting |
| 10 | `clean` — P uses a language comparison; policy reuse is item 9 | `clean` — Q calls a pure policy; R uses a language comparison. Neither replaces a runtime facility | `clean` — B uses a comparison, not custom runtime/standard-library code | `clean` — X uses array length and `Math.min`; T uses imports and a direct assertion, not a custom loader |
| 11 | `clean` — P is the preview interface, with no variation layer | `clean` — Q/R are distinct public results with no strategy or lifecycle layer | `clean` — B centralizes one responsibility used by Q | `clean` — X counts, I holds the setting and labels, T asserts; no speculative abstraction |
| 37 | `n/a` — P defines no test | `n/a` — Q/R define no test | `n/a` — B defines no test | `clean` — T:1–3 passes I's labels and cap to X and asserts the independent literal `2`, not the configured value |
| 42 | `clean` — P's cross-owner candidate assessed below against Q/R/B; no strategy needed | `clean` — Q/R's cross-owner candidate assessed below against P/B; direct reuse suffices | `clean` — B is the existing owner used in that same comparison | `n/a` — X/I/T supply no cross-owner pattern candidate |

### Cross-area comparisons

| Item | Areas and result |
| --- | --- |
| 6 | Shared B:2 and Host Q:1–2 agree through delegation; Host R:1 and Client P:1 each decide the same eligibility rule again. Tooling X/I/T has no eligibility policy. `F-H` and `F-C`. |
| 7 | Shared B:1 names the threshold used by B:2 and through Host Q; Host R and Client P each embed `0`. I's `maxLabels` limits the prototype in X, and T's literal `2` is a test expectation; neither is an eligibility threshold. `F-H` and `F-C`. |
| 8 | Host Q/R, Client P, Shared B and Tooling X/I/T show no storage, dispatch or event responsibility to compare. Sharing a policy function is not reuse of a runtime mechanism. |
| 9 | Host R and Client P hold the same inline predicate as Shared B:2 once B:1 is resolved; Host Q calls it. Tooling T calls its own area’s X rather than repeating the count. `F-H` and `F-C`. |
| 10 | Host Q/R, Client P and Shared B use imports, comparisons and object literals; Tooling X/I/T use array length, `Math.min`, imports and a direct assertion. None replace a runtime facility or standard-library function. The missed policy reuse is item 9. |
| 11 | Host Q/R and Client P own published results, while Shared B owns the policy used by Q; no varying policy or lifecycle warrants a layer. Tooling X/I/T separate counting, configuration and sample data, and assertion, with no additional abstraction. |
| 42 | Compared the cross-owner Strategy candidate at Host R:1, Client P:1, Shared B:1–2 and Host Q:1–2; see the decision under Findings. Tooling has no role in the eligibility rule or candidate. |

### Findings

| Original ID | Item references | Pinned locations | Harm and severity |
| --- | --- | --- | --- |
| `F-H` | 6, 7, 9 (Host and cross-area) | `host/report.ts:1`, `host/quote.ts:1–2`, `shared/threshold.ts:1–2` | Major: a minimum or equality change to the shared policy updates quote but can miss report. |
| `F-C` | 6, 7, 9 (Client and cross-area) | `client/preview.ts:1`, `shared/threshold.ts:1–2` | Major: the same shared policy change can miss preview. |

**Merged `F-1` ← `F-H`, `F-C`:** the [synthetic eligibility contract](#synthetic-eligibility-contract) requires one Shared decision to govern all three results. At `S1`, Q delegates to B:2, while P and R each implement `points >= 0`, the same predicate as B:2 with B:1's minimum. The common cause is that report and preview bypass the required owner, not merely that their comparisons look alike. Keep **all** locations (`host/report.ts:1`, `host/quote.ts:1–2`, `client/preview.ts:1`, `shared/threshold.ts:1–2`) and item references (Host: 6, 7, 9; Client: 6, 7, 9; cross-area: 6, 7, 9; related decision: 42). Severity: major. The coverage example records the finding but chooses no ticket.

**Item 42 decision:** Do not use Strategy. P/R/B implement one policy, not alternative policies that need selection. Leaving the copies costs two extra places to check on a policy change; rewriting both locally keeps that cost. Native DSH runtime facilities are not relevant to a pure eligibility predicate. Direct calls to the existing shared predicate, as Q already uses, would remove two copies at the cost of two imports and one shared dependency per consumer; Strategy would add indirection without variation to manage. For that hypothetical change, proposed interface cases would call `quote`, `report` and `preview` with `-1`, `0` and `1`, preserving `{ accepted: false }`, `{ accepted: true }`, `{ accepted: true }` for each Host result and `false`, `true`, `true` for the preview. No stored records, messages, errors or write order in these functions. This is a supported no-pattern result, not a refactor instruction.

### Independent verification

**Reviewer:** The original independent verifier, neither a shard owner nor the cross-area reader, re-derived the record at the corrected pins above. They confirmed all five commit IDs and both checklist blob IDs, read all nine `S1` blobs and both rulesets, and reconciled seven distinct primary assignments, both exclusions and no unresolved paths. They checked all 32 item cells and comparisons 6–11 and 42, including that the unchanged `host/report.ts` still belongs. Reading I:1, T:3 and X:1–2, they derived a count of `2` from three labels with the configured cap and `3` without it; the test uses its own literal `2`. They did not execute the snippets. The corrected baseline has no coverage gaps and synthetic Choose is unblocked. No tickets were selected.

| Independent replay | Reviewer conclusion at the corrected pins |
| --- | --- |
| Six individual faults at `S1/C1` | The omitted `host/report.ts`, duplicate ownership of `host/quote.ts`, absent Host/11, unsupported Shared/6 and Client/6, and bare `n/a` for Tooling/37 each independently leave coverage incomplete. |
| Same-pin interruption at `S1/C1` | Only Kit's Tooling/37 answer and Sol's cross-area 42 row are missing; the Findings decision and other supported work remain. |
| Shared-boundary repin at `S2/C1` | At `0`, quote now rejects while unchanged report and preview still accept. Recheck the affected item 6, 9 and 42 evidence, including the unchanged consumers; Tooling and evidence not dependent on equality, such as Host/10 and cross-area 10, remain supported. |
| Checklist-only repin at `S1/C2` | Only checklist line 2 changed. Host/7, Client/7 and cross-area 7 are stale as written: at `0`, the item now requires `{ accepted: true }` for both Host publications and `true` for preview. Shared/7 and Tooling remain supported. |
| Root-cause merge at `S1/C1` | The one-decision eligibility contract establishes the common cause. `F-1` retains both original IDs, their four distinct locations and all item 6, 7 and 9 references, with item 42 linked as the decision. |

The initial review applied only to the earlier pins. The corrected interruption and repinned copies still have gaps: this re-derivation identifies what to resume, not whether a later repair would close them.

### Resume

The complete baseline has no missing or stale work. Apply the following deltas to separate copies; in all three leave Choose pending and return only the named gaps for reassessment and independent recheck.

| Interruption or repin | Retain | Mark incomplete or stale and assign |
| --- | --- | --- |
| Same pins `S1/C1`: Tooling/37 and the cross-area 42 row absent | Every path read, all other item answers and comparisons, and the original finding evidence, including the item 42 decision; pins and applicability unchanged | Kit supplies Tooling/37 using T:1–3; Sol restores the cross-area 42 row using P/Q/R/B. Do not reassign the fully read Tooling shard or unaffected shards. If the Findings rationale were also missing, the item 42 cells relying on it could not be retained. |
| Source `S1 → S2`, checklist stays `C1` | Same exact path set, classifications and ownership: no added, removed, reclassified or reassigned paths. Tooling is unchanged and X/I/T have no eligibility dependency. Item 7 evidence about the named minimum and literal copies still applies at the same lines. Host/10 and cross-area 10 still apply: Q:1–2 and R:1 are unchanged, and B:2 still uses a language comparison. None of these replaces a runtime facility. Other runtime, test and abstraction evidence likewise has no equality dependency. | Val re-reads B and reassesses Shared/6. Ren rechecks Host/6 and Host/9 at unchanged Q/R; Bea rechecks Client/6 and Client/9 at unchanged P. Shared still has only one helper (Shared/9). Sol revisits cross-area 6, 9 and 42 and the dependent findings and interface expectations: B:2 now denies `0`, so Q denies it, R/P still accept. Mark Host/42, Client/42 and Shared/42 stale until their cross-area rationale is reassessed. Revisit the affected evidence only, not the path partition. |
| Source stays `S1`, checklist `C1 → C2` (blob changes at line 2) | No path or ownership changes. Shared/7 still documents the named threshold B:1 and its reference at B:2, and Shared publishes none of the three named results. Tooling is unaffected: X/I/T do not publish eligibility. All other item rules retain the same text and applicability. | Ren revisits Host/7 at Q:2 and R:1 and Bea revisits Client/7 at P:1 even though their files did not change. Sol revisits cross-area 7 and its references in `F-1`. The old item 7 evidence names the threshold owner and copies but omits the exact equality outputs C2 requires. Item 42 already records the outputs in Findings; the reviewers can verify and cite them for item 7 rather than treating the old answer as current. |

### Measurements and second pass

Neither is performed in this exercise. Before and after measured revisions, tool revision, numbers and second-pass results are not applicable: no milestone was measured or refactored. Independent coverage review here is the gate before Choose, not a substitute for the later second pass.

## Replay results and limits

The operator replay used the documented route on the disposable inputs. Its observations are separate from the independent coverage conclusions above.

| Replay | Observed result |
| --- | --- |
| Baseline sets | No differences between the pinned tree and classification, the included and assigned paths, or the expected and recorded path-to-shard pairs. Neither classification nor assignment contained duplicates. The two exclusions matched the manifest and the test's actual inputs. Reading I → T → X shows that the three labels are capped at `2` by the configured setting; the captured result is not read. |
| Omitted path | The tree-only difference was `host/report.ts`. Included and assigned paths still agreed, so comparing only those two lists would have missed it. |
| Duplicate owner | The unique path sets matched. The unsquashed list repeated `host/quote.ts` under Client and Host; an exact path-to-shard comparison showed the extra Client entry. |
| Absent cell | Host/11 was empty when read by item and shard. |
| Missing evidence | Shared/6 contained `clean` but no source location or reasoning. |
| Filled but unsupported | Client/6 included a location and an explanation. The cited line has no delegation: it compares `points >= 0` itself. |
| Unjustified `n/a` | Tooling/37 had no reason, and pinned T:1–3 showed the item applies. |
| Same-pin interruption | The two removed results were Tooling/37 and the cross-area 42 row, not the Findings decision. The remaining reads and answers have the same inputs; no missing path or full shard to reacquire. |
| Source repin | The only changed file was `shared/threshold.ts`, and line 2 changed `>=` to `>`. Followed Q's import and compared the unchanged R/P predicates: the equality case now differs, while X/I/T neither depend on this rule nor changed. |
| Checklist repin | Only checklist line 2 changed; no source repin. The old Host/7 and Client/7 rationales lack the exact requested outputs. The new clause names no Shared or Tooling result. |
| Root-cause merge | The union of the two original rows consists of four pinned locations, items 6/7/9 for both owning areas as applicable and all three cross-area item references. `F-1` retains them, and both original IDs remain visible; 42 is linked as the decision, not a third finding. |

Each fault is a coverage gap, not an accepted clean answer. Supported findings in the baseline are not coverage gaps. No helper is needed here: exact set and duplicate comparisons expose the structural errors, reading the record exposes empty or unjustified results, and reading the pinned code and rule changes exposes incorrect claims and stale dependencies. More structural automation could not replace the last step. No additional gate, editing tool, dependency or coordinator was added.
