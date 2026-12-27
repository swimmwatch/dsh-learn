# 01: Verify Learn's effective tab boundary

**What to build:** Establish which Better Sidebar Client actually serves the ordinary DSH Learn tab and whether its public descriptor can carry one glyph from the real launcher entry to the open tab. Deliver a compatibility record that the preview can use without guessing from a package pin.

**Blocked by:** None within DSL-83. The parent dependencies 64 and 71 are resolved. The [stand safety prerequisite](../map.md#groups-and-blocking-edges) applies; no new start while the stop refusal remains or the port is occupied.

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D1/T2 and state mapping](../spec.md#L26-L50), [stand constraint](../spec.md#L58-L61), and [Task scope and preparation](../../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md#L29-L46), [recorded evidence](../../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md#L70-L82), [stop refusal](../../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md#L88-L91).
- [Panel platform: tab and open behavior](../../dsh-learn-roadmap/map.md#L41-L48), [public version signal](../../dsh-learn-roadmap/map.md#L53-L56), and [Learn registration](../../../packages/learn/src/client/index.ts#L25-L41). Preparation already records the installed package and declarations plus the tagged launcher and chip sources. Use the existing public Client version evidence on the live stand; if a different Client is loaded, read only its relevant public declaration and mapping. No repeated package inspection, vendor experiment, extra test, or runtime diagnostic added to Learn.
- [Stand isolation and lifecycle](../../../docs/TEST-STAND.md#L5-L18), [safe loading/refusals](../../../docs/TEST-STAND.md#L34-L41), and [What to test](../../../AGENTS.md#L68-L76). Use the existing authorized access only; never read or expose sign-in data. If the Client version or either native surface cannot be observed safely, record what is missing and stop the dependent work.

## Screen and state references

- Screen/group ID and board path: not applicable (host chrome; no Penpot board).
- [Native states](../spec.md#L43-L50): **Better Sidebar launcher — DSH Learn entry, tab not open**, and **Better Sidebar open tab — DSH Learn chip, tab open**. Observe the existing localized entry and ordinary tab, without adding a glyph or declaring visual acceptance.

## Expected changes

- This ticket's Comments: sanitized loaded-Client version evidence, matching public contract references and compatibility outcome. Optional private evidence file: `.local/task-runs/dsh-learn-roadmap-83/effective-tab-boundary.md`. No product, dependency, runner, test or stand files change.
- Estimate: 8–12 KB of document inputs, up to 4 code references, 10–30 changed tracker lines in one tracked file. A mismatch changes the ticket's compatibility outcome, not vendor code.

## Acceptance criteria

- [ ] Record the effective Web Client version observed on the existing authorized DSL-83 stand and identify the two real Learn locations. An installed manifest, healthy start or Git tag by itself is not effective Client evidence.
- [ ] Cite the matching public ordinary `TabDescriptor.icon` contract for both states, including the size-callback form required by the launcher in `0.36.0` and used by the chip on that version; do not assert vendor behavior independently of Learn's boundary.
- [ ] Record a supported route for 02, or keep it blocked with the specific unsupported or unobservable boundary. No workaround, extra test, credential access, new start while unsafe, or product code change.

## Comments

- 2026-12-27 — Group 1 blocked before browser sign-in. Port `43184` was listening; that check does not establish process ownership. The [existing runner](../../../scripts/stand-browser.ts#L21-L25) uses its own checkout's disposable directory. Even from the integration checkout, the [default sign-in path](../../../tests/e2e/stand.spec.ts#L73-L105) allows a loopback port without binding the listener to the owned process. The [read-only continuation modes](../../../tests/e2e/stand.spec.ts#L1174-L1206) require `43180`; the [explicit listener ownership check](../../../tests/e2e/stand.spec.ts#L225-L244) is for the sample on `43182`, not this stand. The ordinary flow can click the [launcher entry](../../../tests/e2e/stand.spec.ts#L216-L223) and assert [panel readiness](../../../tests/e2e/stand.spec.ts#L1208-L1210), but does not read the effective Client version or observe the open-tab chip. No suitable established route was confirmed, so neither the loaded Client version nor the two native Learn surfaces were observed. No browser check, product changes, lifecycle operation or repeat stop was attempted. The previous stop refusal still applies. Keep 01 unresolved and 02 blocked until a supported read-only route can bind the existing owned `43184` and observe the effective Client version and both native locations.
- 2026-12-27 — Non-secret ownership check succeeded for the existing `127.0.0.1:43184` listener. The canonical private stand state supplied only its launcher PID and port. The launcher arguments and working directory matched DSL-83's launcher, stand root and workspace; the unique listening process had the same UID and workspace and was the recorded launcher's child in its group. Its open socket matched the listener inode. Both process identities stayed stable during the check. No environment, credential, or sign-in file was read. This establishes the listener association for this observation, not permission to stop or restart it.
- 2026-12-27 — Browser access remains blocked; no browser command was run. Proposed for Dot's decision: in the [existing Playwright sign-in](../../../tests/e2e/stand.spec.ts#L90-L105) and [ordinary read-only path](../../../tests/e2e/stand.spec.ts#L1174-L1210), require the exact verified owned loopback origin before a targeted read-only observation. Use the canonical stand's recorded PID/port, exact launcher/root/workspace, same-owner child listener and socket identity, failing closed before sign-in if any fact is missing or changed. The sign-in script still consumes its private input internally and checks origin equality before navigation. Keep the other Tasks' fixed-port fixture modes and all stop guards unchanged. Cover the ownership and origin decision at the [existing browser-safety test seam](../../../tests/stand/browser-safety.test.ts#L16-L49) with synthetic matching, mismatched and unavailable process/socket facts. No patch was made. The existing browser command still has no supported effective Client readback and does not report both native locations; an installed package version is not a substitute. Keep 01 unresolved and 02 blocked. Offline construction notes only: `.local/task-runs/dsh-learn-roadmap-83/glyph-draft.md`; no rendering or choice.
