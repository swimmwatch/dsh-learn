# 20: Report accurate and sanitized stand operation failures

**What to build:** Let the operator distinguish an existing destination from other write failures, without exposing an external path, arguments or raw child output.

**Blocked by:** [11](11-prove-disposable-stop-ownership.md)

**Status:** ready-for-agent

**Finding IDs:** TO-2, TO-5.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D8](../spec.md#L79-L82) (`spec.md:79–82`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [diagnostic boundaries, read code only](../../../scripts/stand.ts#L107-L119) (`stand.ts:107–119,404–420,592–594`).
- [exclusive owned artifact and cause](../../../scripts/stand/model.ts#L42-L59) (`model.ts:42–59,62–77`).
- [synthetic credential data/write evidence](../../../tests/stand/model.test.ts#L21-L38) (`model.test.ts:21–38,57–90`).
- [owned stand runner evidence](../../../tests/stand/serve.test.ts#L1-L40) (`serve.test.ts:1–40`).
- [allowlisted diagnostics](../../../docs/INTEGRATIONS.md#L31-L40) (`INTEGRATIONS.md:31–40`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `scripts/stand.ts`
- `scripts/stand/model.ts`
- `tests/stand/model.test.ts`
- `tests/stand/operator-diagnostics.test.ts (new in existing stand test project)`

## Acceptance criteria

- [ ] Only a typed existing-destination cause yields the collision message; other write failures have safe distinct guidance. Preserve exclusive create, no merging existing records and no change to valid behavior.
- [ ] At operator boundaries report bounded safe own facts; no archive path, raw arguments, child output, launch address or credential enters messages or logs.
- [ ] First show targeted failing first-party fixtures for the diagnostic defects; keep their fixes separate from preserving work. Synthetic failures prove collision, other write failure and redaction with sentinel data without reading actual credentials, owner profile or starting a stand.
