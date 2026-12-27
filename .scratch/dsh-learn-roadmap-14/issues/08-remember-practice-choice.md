# 08: Remember the practice choice without installing

**What to build:** A learner in any permitted chat can read and save whether they want executable practice, with a durable distinction between never asked, asked without an answer, yes and no.

**Blocked by:** [05](05-preserve-profile-records.md), [07](07-create-draft-from-chat.md) (native adapter handoff).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Contract states: `unanswered` with `asked: false` or `asked: true`, `enabled`, `disabled`, `not-installed`.

## Inputs

- [Spec D1, D4 and tests](../spec.md#d1-first-set-up-and-practice-choice), 50–54, 72–75, 89–99; [Task Data and Contract](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#data), 112–116, 128–129, 135, 159.
- [ONB first set-up](../../../docs/business-logic/onboarding-and-diagnostic.md#первая-настройка-dsh-learn), 38–52; [ENV-02–07, 11, 32](../../../docs/business-logic/code-practice.md#выбор-практики-и-установка-среды), 39–51, 72; [practice operations](../../../docs/contracts/exercises.md#learn_profile_readpractice), 1887–1905, 1985–2017; [PracticeChoiceRecord and PracticeView](../../../docs/contracts/entities/practice.md#practicechoicerecord), 1414–1428, 1543–1557; [change stream](../../../docs/contracts/conventions.md#потоки), 623–636.
- Code inputs: `host/library/tools/register-course-tools.ts:114–168,227–306`, `host/library/tools/course-tool-operations.ts:44–102`, `host/library/events/index.ts:47–69`, `host/types.ts:274–289`, `host/index.ts:269–289,441–485`, and 04/05's profile record and write contracts.

## Expected changes and tests

- `host/practice/service/practice-choice.ts`, `host/practice/storage/practice-choice-record.ts` (binding, no shape change), `host/library/tools/profile-tool-requests.ts`, `host/library/tools/register-course-tools.ts`, `host/library/tools/course-tool-operations.ts`/the existing operation/framing owner, and `host/index.ts`. Mount `learn_profile_read`/`learn_learner_write` with the practice variants and existing per-agent authorization. Use the existing `practice` topic, no environment adapter and no change to Client. Hand off this tool family to 09.
- `tests/integration/course-practice-choice.test.ts`: one ordinary mounted, synthetic choice write/read and observed invalidation; run the unanswered/yes/no, dates, validation, replay and failure matrix with substitutes and existing temporary-store fixture. Fix `practice-choice.ts` for outcomes/no-ops or `profile-tool-requests.ts`/registration for wire or visibility failures. Estimate: 17–26 KB of documents, 8 code inputs; 245–330 lines across about 6–7 files.

## Acceptance criteria

- [ ] `learn_profile_read:practice` takes only its selector, is read-only and returns `not-installed`, null reason/pending change and empty language/affected arrays for all readable choices. No engine call, install, start, stop or removal.
- [ ] No record reads as `unanswered`/`asked: false`. Store `unanswered` only for an asked question without an answer; other chats then read `asked: true`. It never erases an explicit yes/no. The last explicit reply wins; same-value repeats keep the date.
- [ ] The choice is required; an unsupported value reports `dsh-learn/invalid-input`/`unknown-value`. An unreadable record is named as unknown/unavailable, not absent or refused, and a valid replacement obeys 05. Honor the existing caller restrictions and known/unknown outcomes.
- [ ] Emit `practice` once outside the write queue for a changed, confirmed explicit choice; no event for unanswered, equal value, failed or unknown write. The owner's stored courses and environment stay untouched.
