# Exercism Two Fer sources

Retrieved 2026-11-14. These are track repository snapshots; commits identify repository heads, not necessarily the last change to each file.

- [Python: 479f11b44b02337b0413e805b948491c2179615a](https://github.com/exercism/python/tree/479f11b44b02337b0413e805b948491c2179615a/exercises/practice/two-fer)
- [Go: d421c73c39986f5444056fbc67d893f355160d58](https://github.com/exercism/go/tree/d421c73c39986f5444056fbc67d893f355160d58/exercises/practice/two-fer)
- [TypeScript: 2de55fcd08eb7f330c4f100a57427b2ed350b50c](https://github.com/exercism/typescript/tree/2de55fcd08eb7f330c4f100a57427b2ed350b50c/exercises/practice/two-fer)

Each directory preserves the upstream starter, metadata, instructions, example and all listed test files. Go also includes its upstream `go.mod`. The `.meta` examples are complete reference solutions, not starters; do not show them to the learner if that would reveal the answer. Metadata names the editable solution files: `two_fer.py`, `two_fer.go`, and `two-fer.ts`, respectively. All three starters are intentionally incomplete; in particular, the Python starter requires a name even though a test calls it without an argument, and the TypeScript starter has no return value and no name parameter.

The upstream TypeScript test contains one `it` and two `xit` calls, unchanged here. The official [runner run.sh](https://github.com/exercism/typescript-test-runner/blob/main/bin/run.sh) selects `.meta/config.json` test files and runs [prepare.sh](https://github.com/exercism/typescript-test-runner/blob/main/bin/prepare.sh), which replaces literal `xit(` with `it(` before testing. Thus all three cases are enabled in that runner; direct Jest leaves two skipped. The runner changes files in place when input and output coincide; use a separate output copy when retaining pristine files. These source links are to `main`, not a confirmed deployed image.

The Go exercise requires `go 1.27`; the official [runner Dockerfile](https://github.com/exercism/go-test-runner/blob/main/Dockerfile) uses Go 1.27.3, so this source snapshot is compatible at the version level. The runner's own [go.mod](https://github.com/exercism/go-test-runner/blob/main/go.mod) states 1.26, which is not the Docker image version. The Go tests use `testing.B.Loop`, introduced in Go 1.24. The deployed runner version has not been verified. No containers or packages were installed or run.

The track repositories provide the same MIT license: [Python](https://github.com/exercism/python/blob/479f11b44b02337b0413e805b948491c2179615a/LICENSE), [Go](https://github.com/exercism/go/blob/d421c73c39986f5444056fbc67d893f355160d58/LICENSE), [TypeScript](https://github.com/exercism/typescript/blob/2de55fcd08eb7f330c4f100a57427b2ed350b50c/LICENSE):

```text
MIT License

Copyright (c) 2021 Exercism

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
