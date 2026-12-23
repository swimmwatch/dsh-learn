# Integration Contracts

These rules apply when model/provider integrations are implemented. There is no provider implementation in this workspace yet. Verify endpoint-specific details against the public contract before selecting a protocol; do not infer capabilities from model names or billing mode.

## Ownership

- The Harness owns native tool execution, approvals, history compaction and execution-world access. Preserve native tool calls/results and full supported conversation history; do not add a parallel tool runner or approval channel.
- Keep provider identity, protocol, authentication, catalog capabilities and access/billing mode independent. Use the smallest typed provider/policy boundary and reuse the public Harness SDK and the configured model library.
- Keep orchestration separate from pure vendor transformations. Prepared calls capture immutable input/model snapshots; later settings or catalog changes must not mutate an already prepared call.
- Model discovery owns caching. Credential or endpoint changes invalidate relevant discovery state. Settings updates are serialized and transported through authenticated native routes.

## Requests and conversation identity

For a Responses-compatible integration whose contract supports these fields:

- Use streaming requests with `stream: true` and non-storing operation with `store: false`.
- Send one Bearer authorization header. If the endpoint uses `session-id`, preserve that exact hyphenated header; keep one stable identity per conversation and different identities across conversations.
- Preserve encrypted reasoning replay when the protocol requires it. Do not replace full history with `previous_response_id` unless an explicitly adopted protocol design requires and tests that behavior.
- Do not retry inference automatically. Failure, cancellation and partial-stream handling must not cause hidden duplicate submissions or charges.

These fields are not a mandate to send Responses payloads to unrelated protocols. Validate each supported protocol separately and test its exact wire representation.

## Capabilities and optional fields

- Honor the catalog's exact input modalities and reasoning efforts. Values such as `none`, `minimal` and `ultra` remain distinct when supported; never silently normalize them to another effort.
- Keep input context capacity and total maximum context capacity distinct; `max_context_window` is not an alias for `context_window`.
- Validate optional provider settings and leave them unset by default. Do not inject arbitrary request fields or headers, unsupported sampling parameters, output caps or promises of hosted tools.
- A provider field such as `max_tool_calls` limits its documented built-in tools, not Harness function/custom calls or agent-loop steps. Preserve the distinction in UI, serialization and tests.
- Do not execute CLI manifests or introduce unsupported login/subscription flows as a side effect of model integration.

## Credentials, files and diagnostics

- Access secrets only through the native credential service. Use a stable project-owned record name. Status responses report presence only; write-only settings fields may contain only newly entered secrets, never retrieved stored values.
- Resolve optional file and attachment services for each request. Keep uploaded and tool-result images readable when replayed on later turns. Respect execution-world path mapping and authorization; never fall back to arbitrary host paths.
- Preserve direct streaming and prepared-call paths if both are exposed. Exercise both through the actual host/runtime conversion layer, not only pure helper tests.
- Diagnostic logs contain only documented metadata. Never log keys, request/response bodies, conversation text or encrypted reasoning. Session/request identifiers and timing must be limited to necessary private operational evidence.

## Verification

Use fake secrets and stubbed network transports in offline tests. Cover exact headers/payloads, per-conversation identity, cross-conversation separation, no automatic retries, catalog invalidation, immutable prepared snapshots, validated optional fields, image history and native tool replay. Verify browser-safe option contracts and server-only credential ownership.

For browser or live acceptance, follow [Test stand guide](TEST-STAND.md). Record results against the actually loaded artifact; a unit-test pass does not qualify a live endpoint or prove unsupported capabilities.
