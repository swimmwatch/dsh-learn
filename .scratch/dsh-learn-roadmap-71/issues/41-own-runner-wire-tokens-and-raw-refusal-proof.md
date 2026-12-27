# 41: Share runner wire tokens and prove raw refusal privacy

**Status:** resolved

**Blocked by:** [09](09-type-docker-pull-diagnostics.md), [10](10-name-runner-call-arguments.md), [34](34-consolidate-runner-adapter-guards.md)

**Second-pass findings:** X7-1, major (maintainability, checklist 7), and PRACTICE-V1, minor (D7 privacy evidence). The client and request parser still repeat the same private `/stop` and `waitMs` wire spellings. All failed pull cases assert decoded results; a future raw reason leak could be hidden by that decoder. No current leak or protocol failure was observed.

## Expected write set

- `packages/learn/src/host/practice/service/runner/change-contract.ts` (name the two existing wire tokens).
- `packages/learn/src/host/practice/service/runner-client.ts` (consume those tokens in request construction only).
- `packages/learn/src/host/practice/service/runner/request-body.ts` (consume those tokens in the existing strict parser only).
- `tests/integration/practice/runner-install-profile.test.ts` (exact raw failed GET proof at its existing isolated synthetic profile boundary).

## Acceptance criteria

- [ ] Keep exact path spelling, encoding, query key and bounds, receive/emit behavior, distinct status codes, unknown/malformed response handling and cancellation. Do not combine request construction with server admission. Retain the independent literal request and dispatch tests.
- [ ] Before client decoding, assert the exact raw authenticated IPC failed record at the existing synthetic boundary. Known typed reasons and safe generic fallback must not include the inert stdout/stderr markers. Preserve independent decoded and mapper checks; no Docker, real runner, credentials or profile.
- [ ] Record focused and unchanged aggregate verification. Both original second-pass reviewers check only their own finding and changed lines.

## Comments

- 2026-12-27 — Corrected at `bfdd0a1692cfe736570219c7c71a3c5a36fd95cd`. X7-1 and PRACTICE-V1: one private wire owner for /stop and waitMs, builder/strict parser remain separate. Existing synthetic matrix asserts all sixteen exact authenticated raw failed records and absence of inert diagnostic/bearer markers before decoding, retaining independent literal client and dispatcher tests. Focused 120 of 120 passed. Same original second-pass reviewer verified only the correction. Integrated check `c0cdf3a93499752d3dda7e732ed38de6de18e044` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests; archive check exit 0. No live stand.
