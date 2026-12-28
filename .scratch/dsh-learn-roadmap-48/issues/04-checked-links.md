# 04: Acquire a supplied link under the existing address policy

**What to build:** Read the bytes of an allowed link once within its bounds; a forbidden endpoint, redirected refusal or interrupted stream yields a typed acquisition outcome without a truncated material.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** ready-for-agent

**States/boards:** Chat `link`; acquired document/static page, `scheme-not-allowed`, `address-not-allowed`, `too-large`, `unreachable`. No screen/state ID or board.

**Inputs:** [Spec D1](../spec.md#L51), [PRD scenario 22](../../dsh-learn/prd.md#L454), [address policy](../../../docs/contracts/tools.md#L184-L193), [loading and connection](../../../docs/contracts/creation-materials.md#L2967-L2981) and [typed add errors](../../../docs/contracts/creation-materials.md#L688-L697).

**Expected changes:** New `packages/learn/src/host/materials/service/{acquire-material-link,material-link-policy}.ts`, new `packages/learn/src/host/materials/tools/material-link-transport.ts`, new `tests/host/materials/material-link.test.ts`. Plan: about 13 KB, 5 code inputs, 280–320 changed lines / 4–5 files.

## Acceptance criteria

- [ ] Apply the existing address/scheme policy to the original and every redirect: reject disallowed resolution before request, use only a checked address and validate the connected peer and normal HTTPS name. No credentials, automatic redirects, subresources or cloud fallback.
- [ ] Bound the whole call to 30 seconds and five redirects; enforce actual streamed and decoded bytes against 32 MiB for a linked file and 4 MiB for HTML. No saving of truncated output. Classify input by actual content, not filename alone.
- [ ] Keep an allowed but inaccessible page distinguishable from refused acquisition, so ticket 09 can return `no-access` without bypassing login or payment.

**Verification:** Existing typed adapter and one owned local fixture path with substituted connection facts where needed; protect the production policy unchanged. Exercise forbidden hop/peer, caps and endless/timeout outcomes without external requests.
