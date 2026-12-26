# 02: Read Better Sidebar availability

**What to build:** The future onboarding caller can read whether the named Better Sidebar bundle is available and which readable version the profile lists, without probing the learner's tab or changing their setup.

**Blocked by:** None (can start immediately after plan approval).

**Group:** 1

**Status:** resolved

## Inputs

- [Spec D9 and T2](../spec.md#implementation-decisions) (64, 81), [preparation](../../dsh-learn-roadmap/issues/05-course-library.md#facts-from-the-project) (176, 185), [notice contract](../../../docs/contracts/tools.md#когда-нет-панели) (165–176), and [Panel platform](../../dsh-learn-roadmap/map.md#panel-platform) (36–53). AGENT-32, LIB-57/58; Task 05 provides only the sign.
- Installed Plugin Manager `0.3.0-rc.4`, `src/index.ts:517–535,560–618`, `src/types.ts:75–117`: named lookup and inventory fields; [diagnostic boundary](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics) (31–36).
- [Host composition](../../../packages/learn/src/host/index.ts) (49–68), [same-process service](../../../packages/learn/src/host/rpc.ts) (6–23), and [native Host composition test](../../../tests/integration/host-service.test.ts) (801–849, as prior art for composing native dependencies, not for duplicating profile tests).

**Design:** None. No notice, settings or automatic opening; the tab's normal UI is covered by 08–11.

**Expected changes:** A narrowly owned Host sign adapter, `packages/learn/src/host/{index.ts,rpc.ts}` only for in-process wiring, and `tests/integration/library/sidebar-availability.test.ts` (or the existing composition seam). Do not edit library projection or expose a Remote method. Forecast: about 13 KB docs, 4–5 code inputs, 160–210 changed lines in about 4 files.

**Test seam:** Exactly one normal actual lookup in native composition against the permitted test inventory, not the owner's profile. Typed substitutes supply absent, disabled, failed, catalog-only, different-version and before-Client-activation cases; do not set up five live profiles.

## Acceptance criteria

- [ ] The normal in-process call passes exactly the Better Sidebar bundle name to native inventory and reports the supported version when a readable, enabled bundle is present.
- [ ] Missing, disabled, errored or catalog-only results mean unavailable; another readable enabled version means present but unchecked. A lookup rejection is not reported as proof of absence.
- [ ] A loaded profile entry can be reported before a Client tab becomes visible or active; the sign contains no profile or install paths, credentials, notices, tab inspection, or new public transport.

## Comments

Implementation self-check (all cases in `tests/integration/library/sidebar-availability.test.ts`):

| Rule | Code | Test |
| --- | --- | --- |
| D9, native filter, criterion 1: look up only `dsh-better-sidebar` with the public named inventory; a readable, enabled bundle at `0.36.0` is checked. An installation-provided bundle need not be a declared profile dependency. | `sidebar-availability.ts`: `readSidebarAvailability`, `signFor` | `reads the supported version through native Plugin Manager` (one real lookup); `reads the enabled bundle by exact name before Client activation` (literal filter, `installed: false`) |
| D9, inventory fields, criterion 2: no matching row or an unrelated row does not establish availability. | `sidebar-availability.ts`: exact name filter and `signFor` | `reports unavailable for absent inventory`; `reports unavailable for an unrelated bundle inventory` |
| D9, inventory fields, criterion 2: disabled, errored and catalog-only (`availability: missing`) rows are unavailable even if other fields look usable. | `sidebar-availability.ts`: `signFor` | `reports unavailable for disabled inventory`; `reports unavailable for errored inventory`; `reports unavailable for catalog-only inventory` |
| D9, AGENT-32, notice contract: another readable enabled version is unchecked, not absent; a missing/empty version is unconfirmed. Keep an unrecognized manifest label out of the sign. | `sidebar-availability.ts`: `signFor` | `distinguishes an unchecked or unreadable version` (other release, prerelease, omitted, empty, path-like value) |
| D9, preparation, notice contract: optional service is resolved on each call; rejection is unconfirmed, not absence. Do not retry within the call or retain an old answer. | `index.ts`: Host service composition; `sidebar-availability.ts`: `readSidebarAvailability` | `reads optional inventory per call and distinguishes rejection from absence` (missing service, rejection, later success, removed service) |
| LIB-57/58, Panel platform, criterion 3: report the Host inventory without a Client or ready store; no tab opening or inspection and no new Remote path. | `index.ts`: independent reader; `rpc.ts`: undecorated `readSidebarAvailability` | `reads the enabled bundle by exact name before Client activation` (no Client or store, no Remote marker) |
| AGENT-32, diagnostic boundary, criterion 3: report only sign/version. Do not emit a notice, return diagnostics/paths, or change profile setup. Task 14 owns communication. | `sidebar-availability.ts`: single read-only port and fresh projected outcomes; `rpc.ts`: Host-only method | `reads the enabled bundle by exact name before Client activation`; `reads optional inventory per call and distinguishes rejection from absence`; path-like version case |
| T2 and preparation: use one native normal case in an isolated synthetic inventory and typed substitutes for the variants. Do not mount a stand, install a package or inspect the owner's profile. | Test fixture's explicit `DSH_LEARN_PLUGIN_MANAGER_ANCHOR` loads the verified public native package; `index.ts` uses the same port for both fixtures. | `reads the supported version through native Plugin Manager`; substituted cases above |
| Architecture: the sign is a named Host adapter, not library storage or model; the closed folder contract admits that file only. | `src/host/sidebar-availability.ts`; [folder map](../../../docs/ARCHITECTURE.md#folder-map-and-imports) | `product source files use the documented folders` in `tests/tooling/source-folders.test.ts` |

Focused anchored run: 13 passed, including the native case, with Plugin Manager `0.3.0-rc.4` and no Client or Gateway activation. This verifies our read through a synthetic inventory, not the owner's configured instance or the visibility of a tab.

- 2026-12-26 — Resolved with `114c963d036fba440c84e8dbe831afab81aa6d2d` and `02c113ad7da9ccf5ab3a30b691de7f806c0baedc`. Focused 13/13 (one real named inventory call); the final ticket `check` and `check:package` passed. The first full run failed on the closed source-folder check and a 5-second storage-generation test timeout; the exact file placement was documented and the timeouts were unchanged. Both review axes reported no finding for 02. See [Group 1 outcome](../map.md#group-1-outcome) for the actual activation smoke and integrated checks.
