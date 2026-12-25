# Search by meaning: Qdrant 1.21.0 and Qwen3-Embedding

Date: **2026-12-24**. Trial of the vector store and the embedding model for the knowledge base of a course. The owner had chosen Qdrant as a separate server, the Qwen family and local work before it. The rules are in [materials](../business-logic/materials.md#база-знаний-курса), the calls in the contracts of the [model process](../contracts/creation-materials.md#процесс-модели-поиска) and the [store](../contracts/creation-materials.md#хранилище-базы-знаний). Scripts, corpus, questions and logs: [experiments, vectors](../../.scratch/experiments/README.md#vectors).

## What was run

- **Computer:** a laptop, Ubuntu 24.04 x86_64, Intel Core Ultra 9 275HX (24 cores), 31 GB of memory, NVIDIA RTX 5070 Ti Laptop 12 GB, Node 24.22.3.
- **Versions:** Qdrant 1.21.0 (for the update also 1.20.4 and 1.19.2), `@qdrant/js-client-rest` 1.21.0, llama.cpp b13683.
- **Run:** quality, speed and memory of three models, Qdrant as a program and in a container, kills, a full disk, two servers on one directory, moving data between versions.
- **Only read:** published scores, licences, the files for other systems.
- **Repeated on the same day from the copy in this repository:** the corpus and the questions were built again byte for byte from the public data sets, the table of hits for the 4B model came out again from the saved vectors, and one layout of the store and the case of two servers were run again. The models were not started again.

## Result

| Question | Decision | Basis |
| --- | --- | --- |
| Model | Qwen3-Embedding-4B, official GGUF, `Q4_K_M` | 8B was about as good and about half as fast on Vulkan; the CPU runs had different load |
| Vector | The full 2,560 numbers | 1,024 loses 0.2 to 1.0 points of hit@5 and saves about 17 MB a course |
| Runner of the model | `llama-server` of the official builds, a child process | No Python |
| Qdrant | The official program, a child process; the container is the second way | Ready in about 0.3 s, about 115 MB when idle |
| Data | One collection per base of a course | Deleting it gives the disk back at once; another model does not touch other courses |
| Index | None, exact search | 4 ms in one course; building the graph took up to 3.9 GB |

**Changed after the trial.** The owner decided the points that this trial had left open: the 4B model, no 0.6B for weak computers, which search by words (MAT-142, MAT-151). The size of a fragment follows KB-23 and not the 700 to 1,000 characters tried first. The key of `llama-server` is given in a file and not in a variable. The minimum of memory and the processor instructions are fixed by [Task 46](../../.scratch/dsh-learn-roadmap/issues/46-processing-environment.md).

## Models

| | 0.6B | 4B | 8B |
| --- | --- | --- | --- |
| Full vector | 1,024 | 2,560 | 4,096 |
| File | Q8_0, 0.639 GB | Q4_K_M, 2.497 GB | Q4_K_M, 4.677 GB |
| Licence | Apache-2.0 | Apache-2.0 | Apache-2.0 |

- More than 100 languages, a context of 32K, shorter vectors are supported: [card of the 4B file](https://huggingface.co/Qwen/Qwen3-Embedding-4B-GGUF), [8B](https://huggingface.co/Qwen/Qwen3-Embedding-8B-GGUF).
- A question gets the prefix `Instruct: …\nQuery:`, a document none. Pooling must be `last`.
- SHA-256 of the files: 4B `2b0cf8f17b4c723c27303015383c27ec4bf2d8314bb677d05e920dd70bb0f16b`, 8B `3fcd3febec8b3fd64435204db75bf0dd73b91e8d0661e0331acfe7e7c3120b85`.

Published scores, nDCG@10, full-precision models and not our files ([MTEB results](https://github.com/embeddings-benchmark/results), commit `a905ee35`):

| Model | RuBQ (ru) | RiaNews hard negatives (ru) | MIRACL hard negatives (ru) | Belebele, ru question, en text | NQ (en) | SciFact (en) |
| --- | --- | --- | --- | --- | --- | --- |
| multilingual-e5-small | 68.5 | 70.1 | 60.0 | 86.6 | 56.3 | 67.6 |
| Qwen3 0.6B | 66.9 | 73.4 | 62.5 | 92.6 | 53.5 | 69.7 |
| Qwen3 4B | 73.6 | 84.4 | 71.1 | 96.2 | 63.1 | 78.3 |
| Qwen3 8B | 76.3 | 84.9 | 73.3 | 99.1 | 65.2 | 78.5 |

## Measured quality

Corpus: 2,000 fragments of the Russian and Simple English Wikipedia. Questions: 30 of our own (15 Russian, 8 English, 7 Russian ones to an English text) and XQuAD, 1,190 human questions per language over 240 paragraphs, mixed with the 2,000 fragments. Exact cosine search. The cells of XQuAD are hit@1 / hit@5 in percent; they are the fixed sets of [Task 47](../../.scratch/dsh-learn-roadmap/issues/47-course-knowledge-base.md).

| Model, length | 30 questions, hit@5 | ru to ru | en to en | ru to en | en to ru |
| --- | --- | --- | --- | --- | --- |
| **4B, 2,560** | 30 of 30 | 92.2 / **98.4** | 94.1 / **99.3** | 87.1 / 96.8 | 89.6 / 97.2 |
| 4B, 1,024 | 30 of 30 | 91.7 / 98.2 | 93.2 / 98.9 | 85.4 / 95.8 | 88.3 / 96.6 |
| 4B, 512 | 30 of 30 | 89.8 / 97.6 | 91.7 / 98.5 | 82.4 / 94.7 | 86.0 / 95.3 |
| 4B, 256 | 29 of 30 | 86.7 / 97.0 | 89.8 / 97.6 | 78.4 / 92.4 | 82.0 / 93.7 |
| 8B, 4,096 | 30 of 30 | 92.4 / 98.9 | 94.1 / 99.2 | 87.0 / 97.2 | 88.2 / 96.8 |
| 8B, 1,024 | 30 of 30 | 91.4 / 98.6 | 93.9 / 98.8 | 87.6 / 97.4 | 88.0 / 97.6 |
| 0.6B, 1,024 | 30 of 30 | 84.6 / 94.5 | 90.6 / 97.6 | 74.9 / 89.3 | 79.6 / 92.8 |

The 30 questions are too easy to separate the models. Text of an encyclopaedia is not a scanned textbook with formulas and tables. Search that mixes words and meaning was not measured.

## Speed and memory of the model

"Book" is 1,305 fragments, 722,000 characters, 300 pages of 2,400 characters.

| GPU, Vulkan build | Fragments a second | Book, computed | One question | Video memory |
| --- | --- | --- | --- | --- |
| 0.6B | 39.6 | 33 s | 13 ms | not recorded |
| 4B | 14.8 | 88 s | 37 ms | about 4.2 GB |
| 8B | 7.9 | 165 s | 62 ms | about 6.0 GB |

| CPU, 40 fragments, threads | Tokens a second | Median time per question | Peak memory, of it not reclaimable |
| --- | --- | --- | --- |
| 4B, 4 | 51 | 1.0 s | 5.3 GB (3.0) |
| 4B, 8 | 76 | 0.68 s | 5.3 GB (3.0) |
| 4B, 16 | 110 | 0.38 s | 5.3 GB (2.9) |
| 0.6B, 8 | 227 | 0.18 s | 1.6 GB (1.0) |
| 0.6B, 16 | 261 | 0.16 s | 1.6 GB (1.0) |
| 8B, 16 | 30, disturbed (load average 43) | 0.94 s | 8.4 GB (4.5) |

- The CPU runs had other desktop load (load average 10 to 19).
- The longest observed 4B query in these CPU samples was 1.238 s, in the four-thread run ([raw summary](../../.scratch/experiments/vectors/logs/cpu-locked.txt)).
- Long run, 4B, 16 threads: 272 of the 1,305 fragments in 797 s, **71 tokens a second** and not the 110 of the sample; the cause was not found. **The book was not calculated to the end on the CPU.** Computed: 57 minutes at 71 tokens a second, 37 at 110, 80 on 4 threads.
- Sleep when idle (`--sleep-idle-seconds`): from 4.5 GB to 78 MB; the next question took 2.3 s, then 0.2 s again.
- An ordinary laptop of 4 to 8 cores was not measured and will probably be slower.

## Qdrant on a personal computer

[Release 1.21.0](https://github.com/qdrant/qdrant/releases/tag/v1.21.0), Apache-2.0. Qdrant's [documentation](https://qdrant.tech/documentation/installation/) calls the program and the container options "for testing or development setups"; for an index that can be built again this is acceptable.

| System | File | Size | SHA-256 begins | Found |
| --- | --- | --- | --- | --- |
| Linux x64 | `x86_64-unknown-linux-musl` | 36 MB, 99 MB unpacked | `3d31e85e` | Statically linked. **Run** |
| Linux arm64 | `aarch64-unknown-linux-musl` | 33 MB | `dbd156b5` | Not run |
| macOS arm64 | `aarch64-apple-darwin` | 31 MB | `42fa18e8` | macOS 11 and later. Not run |
| macOS x64 | `x86_64-apple-darwin` | 34 MB | `d76176e7` | No signature. Not run |
| Windows x64 | `x86_64-pc-windows-msvc` | 33 MB | `204f52da` | Needs `VCRUNTIME140.dll`, no signature. Not run |
| Windows arm64 | none | - | - | Not tried |

The container `v1.21.0-unprivileged` is 75 MB to load and 290 MB on disk, ready in 0.7 to 0.9 s, with the same memory.

- One listening socket, on 127.0.0.1. The default is every address, so the setting is needed.
- Without the key the collections, metrics and telemetry answer 401; `/`, `/healthz`, `/readyz` and `/livez` answer 200.
- With telemetry off, `strace` saw no `connect` in 70 s.
- **`/readyz` proves nothing.** On an occupied port the second server ended with "Address in use", and `/readyz` was answered by the first one.
- **Two servers on one directory:** when it is empty, both start; with a collection the second fails on the lock of the journal and the first goes on.
- **A Qdrant process survives the end of its parent.**

## Size and layout

| 1,305 fragments a course | Disk | Memory | Question, median | Delete one course | Disk after it |
| --- | --- | --- | --- | --- | --- |
| 1 course, 2,560 | 30 MB | 158 MB | 4.3 ms | 7 ms | 0 MB |
| 1 course, 1,024 | 12 MB | 145 MB | 2.3 ms | 10 ms | 0 MB |
| 10 courses, separate, 2,560 | 194 MB | 291 MB | 4.2 ms | 5 ms | 165 MB |
| 10 courses, shared, 2,560 | 151 MB | 155 MB | 4.6 ms | 10 ms | 136 MB |
| 50 courses, separate, 1,024 | 608 MB | 574 MB | 2.1 ms | 45 ms | 596 MB |

Loading ready vectors took 1.4 s for one course and 18 s for ten: the model is the slow part. The rows of ten and fifty courses repeat the same 2,000 vectors, so they prove size and speed and not quality.

| 13,050 vectors in one collection | Disk | Peak memory | Question, median |
| --- | --- | --- | --- |
| Exact search | 135 MB | 0.39 GB | 8.5 ms |
| Graph | 135 MB | 3.9 GB | 3.1 ms |
| Graph, int8 | 167 MB | 2.8 GB | 2.8 ms |
| Graph, binary | 139 MB | 1.2 GB | 2.4 ms |

With `indexing_threshold: 0` a requested quantisation is silently not built. The rows `"mode":"int8"` of [qdrant-bench.txt](../../.scratch/experiments/vectors/logs/qdrant-bench.txt) therefore do **not** measure int8. About 100,000 fragments in a course as the point for a graph is computed, not measured.

## Failures

| Case | Seen |
| --- | --- |
| `SIGKILL` while writing, 3 rounds | Restart in 0.5 to 0.8 s, no acknowledged point lost, no wrong vector, a repeat gave exactly 1,300 points |
| Disk full (container with 48 MB) | HTTP 500 "No space left on device"; the server stayed up, search worked, deleting a collection freed space |
| Server not running | `ECONNREFUSED` at once |
| Damaged file of a collection | The whole server does not start |
| 1.20.4 to 1.21.0 and back | Works; a return is documented to 1.20.2 and later |
| 1.19.2 opened by 1.21.0 | Worked on simple data, but the [documentation](https://qdrant.tech/documentation/upgrades/) forbids to skip a minor version |

Moving 1,305 points with their vectors from 1.19.2 into a new directory of 1.21.0 took 7.5 s, and all 30 questions returned the same first five.

## Systems

| System | Seen here | Not verified |
| --- | --- | --- |
| Linux x64 | Both programs on CPU, the model on NVIDIA through Vulkan, the Qdrant container | Other distributions (this llama.cpp build needs glibc 2.34, OpenSSL 3, libgomp), AMD and Intel cards, a processor without AVX2 |
| Linux arm64, macOS arm64, Windows x64 | The files exist; imported libraries were inspected | Every start; Gatekeeper, SmartScreen, NTFS under a kill. Node ends a child process on Windows abruptly, so the case `SIGKILL` is the normal stop there |
| macOS x64 | Qdrant exists; llama.cpp stopped Intel builds on 2026-12-11 ([PR 34402](https://github.com/ggml-org/llama.cpp/pull/34402)) | Everything |
| Windows arm64 | llama.cpp exists, Qdrant does not | Everything |

In a container on Windows only a named volume is safe: Qdrant warns that mounted Windows folders lose data.

## Other stores

Only facts of installation, no comparison of speed; it ended with the owner's decision for Qdrant. LanceDB 0.42.1 (Apache-2.0): 253 to 406 MB, no file for an Intel Mac. sqlite-vec 0.1.9 (MIT or Apache-2.0): 0.1 to 0.3 MB, before 1.0, no Windows arm64. `@sqliteai/sqlite-vector` 1.2.0: 0.3 MB, no Windows arm64.
