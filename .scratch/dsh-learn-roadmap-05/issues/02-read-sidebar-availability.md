# 02: Read Better Sidebar availability

**What to build:** The future onboarding caller can read whether the named Better Sidebar bundle is available and which readable version the profile lists, without probing the learner's tab or changing their setup.

**Blocked by:** None (can start immediately after plan approval).

**Group:** 1

**Status:** ready-for-agent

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
