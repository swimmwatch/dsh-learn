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

## Comments

| Rule | Code | Test in `material-link.test.ts` |
| --- | --- | --- |
| D1, address policy, acceptance 1: admit only HTTP(S) without embedded credentials; refuse localhost, loopback and IPv4 link-local, including equivalent literals, before resolution or connection. Unspecified IPs cannot be dialed as endpoints. | `checkedLink`, `checkedAddress` in `material-link-policy.ts` | `refuses %s without resolution or a connection`; `uses the same refusal in the production adapter without contacting the local endpoint` |
| D1, loading and connection: check all DNS results, including IPv4-mapped IPv6, before selecting one. Preserve allowed private addresses. No second DNS lookup, alternate address, or proxy. Refuse an absent, forbidden or different peer before application traffic. | `readHop` in `acquire-material-link.ts`; `lookupAddresses`, `dialAddress`, `sendRequest` in `material-link-transport.ts` | `does not open a route for DNS result $addresses`; `closes an unexpected peer (%s) without sending an HTTP request`; `pins an allowed private route while preserving the original HTTPS name for the request` |
| D1, loading and connection: retain the URL hostname, rather than the pinned IP, for ordinary HTTPS certificate identity and SNI. | `linkHostname` in `material-link-policy.ts`; `createMaterialLinkTransport`, `secureConnection` in `material-link-transport.ts` | `pins an allowed private route while preserving the original HTTPS name for the request` exercises name/route separation; `does not fall back to HTTP after failed HTTPS for %s` exercises the native connection without external TLS probes. |
| D1, scenario 22, acceptance 1: resolve relative redirects at the current hop and start the same checks afresh. Do not follow automatically, forward cookies/authorization, load subresources or call a cloud or alternate handler. | `loadLink`, `readHop` in `acquire-material-link.ts`; `sendRequest` in `material-link-transport.ts` | `reads one admitted relative hop without cookies or a subresource request`; `does not contact the forbidden endpoint of a redirect` |
| D1, loading and typed add errors, acceptance 2: one 30-second budget includes DNS and stream completion, and at most five redirects; report `unreachable` with the internal `time` or `redirects` limit. A late DNS result cannot dial. | `acquireMaterialLink`, `loadLink`, `readHop` in `acquire-material-link.ts` | `counts DNS time against the 30-second budget of an endless response`; `handles DNS %s without allowing a late result to open a connection`; `stops at the sixth redirect without requesting its Location` |
| D1, loading and typed add errors, acceptance 2: bound actual encoded and decoded bytes to 32 MiB for files or 4 MiB for HTML. File format evidence overrides name and conflicting media-type hints; never report `too-large` with a partial copy. | `LinkByteBudget`, `decodedBody`, `wireBody`, `acquiredBody` in `acquire-material-link.ts` | `refuses oversized $title without yielding a truncated copy` (decoded HTML, streamed HTML, streamed file); `reads a compressed document by its bytes even if both the path and header say HTML`; `recognizes $title from the available format evidence`; `does not publish an unsupported encoded body as a document` |
| D1, acceptance 2: do not expose incomplete HTTP or a partial response. Reopening a completed snapshot does not repeat acquisition. The source retains only the original supplied address. | `acquiredBody`, `replayChunks` in `acquire-material-link.ts`; native response byte stream in `material-link-transport.ts` | `does not make an incomplete HTTP %i response available`; `reads one admitted relative hop without cookies or a subresource request` |
| Scenario 22, loading and typed add errors, acceptance 3 (MAT-18/MAT-105): 401/403 is an acquired source without an opener, for 09's `no-access` gap, not an attempted login/payment and not `material-unavailable`; a missing response page is `not-found`. Static body interpretation, including login/payment in a 200 response, belongs to 09. | `acquiredBody` in `acquire-material-link.ts` | `keeps allowed but inaccessible HTTP %i distinct`; `distinguishes a missing page from an acquired but inaccessible page` |

The production transport uses one direct connection per hop, with no retry. In the owned HTTP fixture only, a substituted resolver and connector report documentation-range route evidence while connecting to the fixture's loopback listener. No caller path to that substitute is wired into the production entry. The body probe recognizes common opening HTML signatures and PDF/ZIP signatures before falling back to the declared media type; it is not the static HTML parser. Content coding supports identity and the advertised single gzip, deflate or Brotli coding. Any internal limit label is for later chat rendering; it does not change `MaterialAcquisition` or public wire errors.
