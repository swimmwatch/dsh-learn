# Experiments of 2026-12-24

Scripts, own samples and recorded answers behind the Tasks of the [roadmap](../dsh-learn-roadmap/map.md). The results are in `docs/research/`; this file says what each item proves, how it is run and what it needs. Nothing here is product code, and nothing here is built, packed, linted, formatted or tested by the checks of the repository.

- **Run in a copy.** Scripts write beside themselves: copy the folder to a temporary place first, also because `npm` must not create `node_modules` here.
- **Move on use.** A Task that needs an item as a fixture of `pnpm run check` copies it to `tests/` and brings it to the rules of the repository. The recorded answers stay as they are.
- **Cleaned.** Paths of the author's computer are replaced by `<work>` or left out, process numbers too. Reports of the Test Runners and answers of MinerU are unchanged.

| Folder | Proves | Results | Tasks |
| --- | --- | --- | --- |
| [exercism](exercism) | Reports, limits and trial runs of the Exercism Test Runners, SQL in the SQLite image | [document](../../docs/research/exercism-test-runners.md) | 03, 31–35, 37, 51, 56, 57 |
| [mineru](mineru) | Reading of scans, invented text and its cure, page parts, failures | [document](../../docs/research/mineru-local-processing.md) | 04, 38, 39, 49, 53 |
| [vectors](vectors) | Quality and speed of the search model, behaviour of Qdrant | [document](../../docs/research/knowledge-base-search.md) | 04, 46, 47 |
| [rpc](rpc) | Build of typed RPC and a stream outside the DSH repository | [document](../../docs/research/typed-rpc-and-streams.md) | 01, 45 |
| [storage](storage) | Damaged records, a newer domain, two writers | [document](../../docs/research/storage-and-lock.md) | 02, 54, 60 |
| [checks](checks) | Comparison of formulas, cost of selectors | [document](../../docs/research/formulas-and-selectors.md) | 52, 58 |

## Exercism

Needs Python 3 without packages; the runs need Docker on Linux and the four images by digest (`probe.py`, `sql.py`). The scripts use `--pull=never`: load the images first, on a computer whose owner allowed it. All solutions are harmless.

| File | What it does |
| --- | --- |
| `check_rules.py` | Without Docker: applies the reading rules of the contract to all 79 reports and compares the outcomes. Expected: `79 reports, 0 mismatches` |
| `probe.py [language[/case]]` | Runs the cases again and **overwrites** their folders |
| `trial.py` | 22 trial runs with an input, `trial/` |
| `sql.py`, `sql_types.py` | 28 runs of SQL, `sql/` |
| `show.py FOLDER …` | Prints a report in short |
| `docker-facts.txt` | Output of single commands: `tmpfs`, `/dev/shm`, message queues, the build cache of Go |

In a folder of a case: the solution, `results.json` as the runner wrote it, `run.json` with the image, settings, time and memory, `log-tail.txt`. `go/long-output/results.json` has 803 KB on purpose: the Go runner does not cut output.

**Licence.** Solutions and tests are our own. The runners are AGPL-3.0 and are not here; `log-tail.txt` of TypeScript quotes their messages and the settings file they print.

## MinerU

Needs Python 3.12 with `numpy pillow pypdfium2 rapidfuzz`; the generator also `typst python-docx python-pptx` and the fonts Liberation Serif and DejaVu Sans (`/usr/share/fonts/truetype/dejavu/`); `words.py` needs `pymorphy3`. Used here: numpy 2.5.5, Pillow 13.0.0, pypdfium2 5.16.0, typst 0.15.2, rapidfuzz 4.0.1, pymorphy3 2.0.6.

| File | What it does |
| --- | --- |
| `gen.py`, then `gen_q.py`, `gen_t.py`, `deskew_check.py` | Make the test pages and their known text in `data/` (92 MB, about a minute). The PDF files are not stored here because these scripts make them again |
| `score.py DIR …`, `scorew.py DIR DOC` | Character error rate, for example `score.py recorded/tilt recorded/standard` and `scorew.py recorded/worker-mixed ru_mixeddoc`. Without `data/` they take the text from `recorded/truth.json` |
| `invent.py DIR …` | Finds invented, lost and replaced runs of 8 letters |
| `words.py DIR/DOC …` | Share of Russian words that the dictionary does not know |
| `checks.py DIR …` | Cheap checks against the invented pages; needs `data/` |
| `deskew.py`, `deskew_known.py` | The straightening, and when an angle counts as known; the second needs `data/` |
| `run.py`, `runswap.py` | Start MinerU 4.5.0 on a document; the second with another recogniser |
| `worker.py`, `Dockerfile` | Prototype of the page-by-page worker and its image |

**Recorded answers** (`recorded/`), `middle_json.json` of MinerU 4.5.0 as written:

| Folder | Pages |
| --- | --- |
| `tilt/` | 12 pages each: `q_a300` level, `t10` `t15` `t19` `t25` tilted by 1.0 to 2.5 degrees, `p17` damaged at 1.7, `v90` very poor; `…fix` straightened before MinerU |
| `standard/`, `standard-txt/`, `basic/` | Five kinds of page: clean and poor scans, text layer; `basic` without one Cyrillic letter |
| `file-auto/` | 12 pages read with `auto`: 4, 8 and 12 are lost |
| `worker-mixed/` | Pages 1 to 8 of the same file read by `worker.py`, with `part.json` |
| `damaged/`, `flash/` | `flash` on a damaged JPEG, damaged pages, an empty page; DOCX and PPTX |
| `worker-damaged/` | Only `part.json` of the worker for the damaged files |
| `truth.json` | Known text: `texts` once, `documents` as lists of page numbers from 0 |

**Sources and licences.** `src/ru.txt`: A. P. Chekhov, «Дуэль», from [ru.wikisource.org](https://ru.wikisource.org/wiki/Дуэль_(Чехов)), public domain. `src/en.txt`: 13 paragraphs of J. Austen, "Pride and Prejudice", from Project Gutenberg eBook 1342, public domain. Table, formulas and pictures are our own. MinerU, its models and a third party's GGUF file are not here ([licences](../../docs/research/mineru-local-processing.md#licences)).

## Vectors

Needs Node 24, `npm ci --ignore-scripts` in the copy, and by hand: the Qdrant 1.21.0 program as `bin/qdrant/qdrant` (`behave.mjs` and `move.mjs` also 1.20.4 as `bin/q120/qdrant` and 1.19.2 as `bin/q119/qdrant`), llama.cpp b13683 as `bin/llama-cpu/` or `bin/llama-vk/`, the model files as `models/qwen/4b-q4.gguf` and so on. Addresses and checksums: [document](../../docs/research/knowledge-base-search.md). The scripts run on Linux.

| File | What it does |
| --- | --- |
| `corpus.py`, `chunks.py` | Build corpus and questions from the public data sets, `pip install pyarrow` |
| `qwen.mjs FILE cpu\|vk THREADS OUT N [xquad]` | Starts `llama-server`, writes vectors to `vecs/`, records speed and memory |
| `quality.py 4b:2560:2560,1024` | The table of hits from `vecs/` and `data/`, needs `numpy` |
| `idle.mjs cpu\|vk` | Sleep when idle and waking |
| `qd.mjs` | Starts and stops an own Qdrant: port, key, configuration. Used by the others |
| `bench.mjs`, `quant.mjs` | Layouts, sizes, times, quantisation |
| `behave.mjs`, `clash.mjs`, `clash2.mjs`, `move.mjs`, `cont.mjs`, `net.mjs` | Access, kills, versions, damage; two servers; moving data; the container; network calls |

- `data/corpus-2k.jsonl`: 2,000 fragments of 198 articles, `data/questions.json`: our 30 questions with the numbers of the right fragments. The vectors (about 60 MB for 4B) are not here: `qwen.mjs` makes them again.
- XQuAD is not stored. Load `xquad.ru` and `xquad.en` of [google/xquad](https://huggingface.co/datasets/google/xquad) at commit `51adfef1c1287aab1d2d91b5bead9bcfb9c68583` as `data/xquad.ru.parquet` (SHA-256 `90034e23fcdf29dbfc589951a160240cbf8e82afcb10995cfaf7e4ea98d10232`) and `data/xquad.en.parquet` (`e769714c0b750622a2a70e3b5250f6040ef8578e859dff0b9faf4612287e0083`). The last lines of `corpus.py` turn them into JSON.
- To build the corpus again, load from [wikimedia/wikipedia](https://huggingface.co/datasets/wikimedia/wikipedia) at commit `b04c8d1ceb2f5cd4588862100d08de323dccfbaa` the first file of `20231101.ru` as `data/ru0.parquet` (581 MB) and the file of `20231101.simple` as `data/simple.parquet` (157 MB). The result was identical.
- `logs/`: output of the measured runs.

**Licences.** The corpus is text of the Russian and the Simple English Wikipedia, CC BY-SA 3.0 and GFDL by the card of the data set, cut into fragments; `lang` and `title` of each row name the article and with it the authors (`https://ru.wikipedia.org/wiki/TITLE`, `https://simple.wikipedia.org/wiki/TITLE`). It stays under that licence and does not enter the plugin. XQuAD: CC BY-SA 4.0.

## RPC

The build workspace and the throwaway plugin. Commands: [how to repeat](../../docs/research/typed-rpc-and-streams.md#how-to-repeat). Needs Node 24, npm, and an installed DSH `0.3.0-rc.4` for the last step.

- `packages/learn`: the plugin; `generate.mjs`: the call of the generator; `tsconfig.host.json`: the root configuration.
- `packages/protocol-build-only` is not here: the commands copy it from the installed package (MIT).
- `recorded/`: the five files that the generator made, to compare with, and the output of `probe.mjs`.

The code is our own.

## Storage

Copy the scripts into the copy of `rpc` after `npm ci` there, then `node envelope-probe.mjs` and `node two-writers-probe.mjs`. They use a new temporary folder and no running DSH. Outputs: `recorded/`. The script of the run with the isolated pair and the lock no longer exists; [its result](../../docs/research/storage-and-lock.md#isolated-pair-with-a-lock) is only described.

## Checks

- `node formula-check.mjs`: no packages, ends with `formula rule: all cases passed`.
- `web-selectors.mjs`: in a folder with `{"type":"module"}` in `package.json` and `npm i parse5@8.1.1 parse5-htmlparser2-tree-adapter@8.0.2 css-select@7.0.0 css-tree@3.2.1`. It takes about a minute. Output: `recorded/web-selectors.txt`.

The code is our own.
