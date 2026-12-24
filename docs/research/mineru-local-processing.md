# MinerU 4.5.0 on a computer without a graphics card

Date: **2026-12-24**. Trial of [MinerU](https://github.com/opendatalab/MinerU) 4.5.0, tier `standard`, on Russian and English pages. It is evidence, not a requirement: the rules are in [materials](../business-logic/materials.md), the behaviour of our process is in the [contract of the worker](../contracts/creation-materials.md#рабочий-процесс-обработки). Scripts, texts and recorded answers: [experiments, MinerU](../../.scratch/experiments/README.md#mineru).

## What was run

- **Computer:** a laptop, Ubuntu 24.04 x86_64, Intel Core Ultra 9 275HX (24 cores), about 31 GB of memory, NVIDIA RTX 5070 Ti Laptop 12 GB. The card was used only where "GPU" is written.
- **Versions:** MinerU 4.5.0, published on the day of the trial; Python 3.12; ONNX Runtime 1.32; the vision model through llama.cpp.
- **Run:** installation, 259 pages in tier `standard`, damaged files, the worker prototype, a container without network, a kill in the middle of a page, a trace of the network calls.
- **Only read:** licences, the release notes (they promise a CPU path about 1.3 times faster than 4.4; not checked), package lists for macOS, Windows and ARM.
- **Repeated on the same day from the copy in this repository:** the generator gave the same known text, the angles were found again, and the scorers gave the numbers below from the recorded answers. MinerU itself was not started again.

## Installation

```console
uv venv --python 3.12 venv && uv pip install --python venv/bin/python "mineru==4.5.0"
export MINERU_HOME="$PWD/mhome" MINERU_TELEMETRY_DISABLED=1 ORT_DISABLE_TELEMETRY=1
venv/bin/mineru-kit models download --tier standard --small-backend onnx --vlm-engine llama-cpp --source huggingface
```

| Part | Size |
| --- | --- |
| Python environment | 521 MB |
| Small models (ONNX) | 414 MB |
| Vision model (GGUF Q8 531 MB and mmproj 709 MB) | 1.24 GB |
| Together | about 2.1 GB |

Every measured run had `MINERU_MODEL_SOURCE=local MINERU_MODEL_ONNX_DEVICE=cpu MINERU_TABLE_DEVICE=cpu` and at most 12 GB of memory without swap.

## Test set

Chekhov, «Дуэль» (ru.wikisource.org), and Austen, "Pride and Prejudice" (Project Gutenberg 1342), typeset by us, so the text of every page is known. Five pages per language: prose, two columns, a table with merged rows, formulas, text with a picture that holds text. Three forms: text layer; clean scan at 300 dpi; poor scan at 130 dpi, tilted 1.6 to 1.8 degrees, with blur, noise, shadow and strong JPEG compression. Also a book of 100 pages, a file of 12 pages with scans at 4, 8 and 12, DOCX, PPTX and damaged files.

Character error rate (CER) is the edit distance divided by the known length, without spaces and formulas.

## Quality

| Document | `flash` | `basic` | `basic` with an East Slavic weight | `standard` |
| --- | --- | --- | --- | --- |
| Russian, text layer, `txt` | 1.8 %, text in the picture missing | 1.8 %, the same | 0.3 % | 1.8 %, the same |
| Russian, clean scan | - | **94.6 %, no Cyrillic letter** | 1.8 % | **0.6 %** |
| Russian, poor scan | - | 94.9 % | 2.2 % | **1.8 %, with invented sentences** |
| English, clean scan | - | 0.3 % | 0.3 % | 0.2 % |
| English, poor scan | - | 0.7 % | 0.9 % | not run |

- The alphabet of the small recogniser has 18,708 characters and none of them is Cyrillic. There is no option for the language of recognition; `MINERU_LANG` is the language of the interface. Russian scans are therefore read only by the vision model.
- Both columns were in the right order in every readable result. Merged rows of the table were right; `standard` wrote `м3` for `м³`.
- `standard` gave correct LaTeX, a matrix included. `basic` turned the matrix into binomial coefficients, `flash` keeps formulas as pictures.
- No JSON of MinerU holds a confidence. Lines below 0.5 are dropped silently.
- A picture inside a text page is not read in `txt`.

## Text or recognition per page

With `auto` MinerU looks at up to 10 pages and chooses `txt` or `ocr` once for the whole file. For the file of 12 pages every tier chose `txt`: pages 4, 8 and 12 came back without one of their 1,230, 2,351 and 1,249 Russian letters, and MinerU reported success (CER of the file 27.4 %). With the choice made per page, CER was **0.3 %** on pages 1 to 8.

## Invented text on tilted pages

A page counts as "invented" when the output holds a run of 8 or more letters that the page does not.

| Pages, tier `standard` | Tilt, degrees | Pages | With invented text |
| --- | --- | --- | --- |
| Book scan, 200 dpi | 0 | 100 | 0 |
| Clean, 300 dpi | 0 | 12 | 0 |
| 150 dpi, damaged | 0.6 | 12 | 0 |
| 200 dpi, light damage | 1.0 | 12 | 0 |
| 200 dpi, clean | 1.0 | 12 | 0 |
| 100 dpi, damaged | 1.2 | 12 | 0 |
| 200 dpi, clean | 1.5 | 12 | 1 |
| 130 dpi, damaged | 1.7 | 24 | 8 |
| 200 dpi, clean | 1.9 | 12 | **9** |
| 200 dpi, clean | 2.5 | 12 | **9** |
| The 1.9 pages, straightened first | 0 | 12 | **0** |
| 12 of the 1.7 pages, straightened first | 0 | 12 | **0** |

- **Cause: tilt, not poor quality.** The regions of a tilted page overlap by about one line. The crop holds a cut strip of the neighbouring line, and the vision model guesses its words. The result was the same on CPU and GPU.
- MinerU straightens by itself only from 2.0 degrees, and it did not help at 2.5. Rendering at 300 dpi instead left invented text on 8 of 12 pages at 1.9 degrees.
- **Fix:** straighten every recognised page before MinerU ([deskew.py](../../.scratch/experiments/mineru/deskew.py)). CER fell from 3.3 % to 0.4 % (1.9 degrees) and from 1.5 % to 0.5 % (1.7, damaged). It takes 0.2 to 0.25 s for a page. The angle was right to 0.1 degree on all 145 tilted test pages.
- **When the angle counts as known.** The best score is at least four times the median, and the best angle is not at the edge of the search. On 116 text pages the ratio was at least 7.3; on a page turned by 7, 10 or 90 degrees, on a photo and on a map at most 2.6. At 6 degrees it is 10, but at the edge.
- **Not noticed:** a page upside down looks level with a high ratio. What MinerU returns for it was not tried. A page of parallel slanted lines without text is turned without need.

Cheap checks on the 259 pages before straightening, 28 of them with invented text:

| Check | Caught | False alarms |
| --- | --- | --- |
| Two text regions overlap by at least 0.6 % of the height | **28 of 28** | 27 of 231, all tilted by more than 1 degree |
| The same, 1.0 % | 26 of 28 | 10 of 231 |
| Second recognition at 300 dpi, compared | 11 of 17 | 0 of 31, twice the time |
| Small recogniser with the East Slavic weight, compared | 22 of 26 | 11 of 70 |
| End of a region resembles the start of the next | 21 of 28 | 10 of 231 |
| Letters per area against the median of the page | 13 of 28 | 45 of 231 |

On 182 pages that were level, straightened or tilted by at most 1 degree the first check gave no alarm. It counts only regions that also overlap in width by more than 5 % of the page: columns side by side always overlap in height.

## Very poor pages

Twelve pages at 90 dpi, 3 degrees, with blur, noise and a dark side; a person still reads most of them.

| | CER | Pages with garbled runs | Russian words not in the dictionary |
| --- | --- | --- | --- |
| As they are | 21 % | 12 of 12 | 32 to 47 % |
| Straightened | 16 % | 12 of 12 | 30 to 47 % |
| 242 pages with a CER below 5 % | | | at most 10.7 % |

The output looks fluent and holds words that are not on the page ("instagram", "commission"); the overlap check stays silent. The share of words of 4 and more letters that a dictionary does not know (`pymorphy3`, MIT) catches it: at 15 % all 24 pages and none of the 242. No page of the sample lay between 11 and 30 %, so the limit is preliminary. It needs a dictionary per language, and texts full of terms were not tried.

## Speed and memory

Tier `standard`, CPU, model loading included, one experiment at a time, desktop programs running.

| Cores and threads | Scanned pages, 200 dpi | Per page |
| --- | --- | --- |
| 24, automatic | 3 pages, 147.5 s | 49 s |
| 16 | 3 pages, 186.4 s | 62 s |
| 8 | 3 pages, 172.2 s | 57 s |
| 4 | 2 pages, 198.5 s | **99 s** |
| 4, threads not set | 1 page, 416.9 s, disturbed by a GPU job | about four times slower |

- MinerU starts as many threads of the vision model as the machine has cores, also when it may use only four, and has no setting for it. The worker sets `n_threads` of `mineru_llama_cpp.Engine`; an update may break this patch.
- Pages with a text layer: 1.3 to 1.4 s for book pages, 2.2 to 3.1 s with a table, formulas and a picture. Peak memory 3.6 to 4.6 GB; for scans in the container 2.4 GB.
- Book in the container, 8 cores, network off: pages 1 to 20 took 1,148 s, 57 s on average, 40 to 107 s, CER 0.5 %. **Computed:** about 96 minutes for 100 pages, about 2 h 45 min on 4 cores.
- GPU: 100 scanned pages in 386.8 s, 3.9 s a page, 4.5 to 6.7 GB of video memory, the same text.
- An empty page costs 260 to 290 s in recognition, because the model runs to its limit.

## How failures look

| Case | What MinerU does |
| --- | --- |
| Password | Exception, `file_encrypted` |
| Truncated file | `file_corrupted` |
| Wrong type | `file_type_unsupported` |
| Damaged picture of a scanned page | **Success**, a page without `blocks` |
| Damaged content of a page | **Success**, no `blocks`; the page renders white like an empty one |
| Empty page | Success, no `blocks`, after minutes in recognition |
| Russian scan in `txt` or `basic` | Success, `. ,; ,` |
| Picture inside DOCX or PPTX | Success, the picture is saved, its text is not read |

There is no list of failed pages, so our process checks every page. A saved picture sent to recognition by itself was read without errors in 12 s.

## Page parts and restart

[worker.py](../../.scratch/experiments/mineru/worker.py) reads one page at a time, writes it under a temporary name and renames it. After `docker kill -s KILL` during page 4 the second start skipped pages 1 to 3 and read 4 to 8. MinerU itself keeps nothing between pages. Loading the model costs about 5 s, once per start.

**The prototype is not the contract.** Where they differ, the [contract](../contracts/creation-materials.md#проверка-страниц) holds:

| Prototype | Contract |
| --- | --- |
| A page is a scan from 10 % of pictures | From half of the page |
| Every page of one flat colour is called blank | It is not sent either, but it is "blank" only when the file shows it; otherwise "empty or damaged" |
| An unknown angle becomes 0 | `tilt: null`, and the page is marked for checking |
| Marks only by the overlap | Also by an unknown angle and by unknown words |
| No limits of time, no key, no HTTP | [Calls, limits and the closed environment](../contracts/creation-materials.md#закрытая-среда-процесса) |

## Network

- `strace -e trace=connect` of a full recognition with the network on: no connection to the internet. In a container with `--network none` everything works.
- Needed: `MINERU_MODEL_SOURCE=local`, `MINERU_TELEMETRY_DISABLED=1`, `HF_HUB_OFFLINE=1` and **`ORT_DISABLE_TELEMETRY=1`**. ONNX Runtime 1.32 has telemetry of Microsoft that is on by default on Linux, macOS and Windows, and the switch of MinerU does not touch it. It was found late, so the earlier runs had it on, with public texts only; whether something was sent was not observed.
- The document library `mineru server` has telemetry of its own and is not needed: the worker calls the Python API.

## Container and systems

`python:3.12-slim-bookworm` with `mineru==4.5.0` is 1.12 GB ([Dockerfile](../../.scratch/experiments/mineru/Dockerfile)); the models (1.65 GB) stay outside. The official image is for NVIDIA only.

```console
docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges --memory 8g --cpus 8 \
  --user UID:GID --tmpfs /tmp:rw,size=1g,mode=1777 -e LLAMA_T=8 -e MINERU_INTRA_OP_NUM_THREADS=8 \
  -v MODELS:/models:ro --tmpfs /models/.locks:mode=1777 --tmpfs /models/.derived:mode=1777 \
  -v FILE:/in/doc.pdf:ro -v JOBDIR:/out IMAGE /in/doc.pdf /out 1-10
```

Without the two small `tmpfs` every page failed with `Read-only file system: '/models/.locks/...'`; the folders `.locks` and `.derived` must exist on the host. A release pins the digest of the base image and all packages.

| System | Way | Status |
| --- | --- | --- |
| Linux x86_64 | Container, or a Python environment made with `uv` | **Both run here** |
| Linux arm64 | The same | Packages resolve, not run |
| macOS 14 and later, Apple Silicon | Python environment; a container has no access to the Apple GPU | Packages resolve, not run |
| macOS, Intel | Container only: `docvortex` and `mineru-llama-cpp` have no package | Not run |
| Windows x64 | Python environment, or a container in WSL2 | Packages resolve, not run |
| Windows arm64 | Container only: `pyclipper` has no package | Not run |

`faster-whisper` installs and imports in the same environment on Linux (720 MB together). On Windows it must not share it: `onnxruntime` and `onnxruntime-windowsml` overwrite the same files. Speech was not run.

## Licences

Not legal advice.

- MinerU: Apache 2.0 with further terms: a separate licence above 100 million monthly users or USD 20 million of monthly revenue, and an online service for others must name MinerU visibly.
- Small models: Apache-2.0 by the card of `opendatalab/MinerU-4.5_models_onnx`. The original of the vision model: Apache-2.0 by its card, which names only Chinese and English.
- **Open:** the GGUF file for llama.cpp comes from the repository of a third person, `jinzhenj/MinerU2.5-Pro-2605-1.2B-GGUF`, without a licence. [Task 49](../../.scratch/dsh-learn-roadmap/issues/49-local-documents.md) settles the right to it or converts the original; until then it is not redistributed.
- Python packages: no GPL or AGPL in the metadata; `certifi` and `tqdm` are MPL-2.0; the llama.cpp package ships `libgcc` and `libstdc++` under GPLv3 with the runtime exception.

## Limits

- One laptop, one typeface, synthetic damage. No photos of curved pages, handwriting, old print or real textbooks. Languages: Russian and English only.
- Not tried: a scan with a hidden text layer of another program, a page upside down, MinerU on tilts of 4.5, 5 and 7 degrees, a processor without AVX2.
- Single wrong words under 8 letters are not in the count of invented text, only in the CER.
- MinerU had 12 releases from 4.2.1 to 4.5.0 in six weeks: pin the version and repeat the set after each update.
- **Kept as an option:** `basic` with `PaddlePaddle/eslav_PP-OCRv5_mobile_rec_onnx` (Apache-2.0 by its card) read clean scans with 1.8 % and poor ones with 2.2 % in 3 to 6 s a page on 24 cores. It needs a converted model and a patch ([runswap.py](../../.scratch/experiments/mineru/runswap.py)).
