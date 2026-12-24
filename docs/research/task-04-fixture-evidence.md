# Task 04: Ready-text fixture evidence

Retained synthetic input descriptions and selected expected/observed outputs from the original Linux x64, Node 24.22.3 probes. The recipes reconstruct equivalent inputs, not byte-identical archives. No probe was rerun for review. Local assertion outputs, while the worktree exists: `.local/task-runs/dsh-learn-roadmap-04/fixtures/`. No learner files, credentials or runtime endpoints are needed.

## PDF

Use `unpdf` 3.1.0 without optional canvas or external PDF.js. The loaded bundled runtime was PDF.js 6.5.438, build `0a4153349`. Create an eight-page PDF with 100×100 page boxes, a Helvetica font, and a 4×3 RGB raster. At page level collect text, image operators, inspection coverage and raster pixel counts; disable annotations and use strict parse errors. Empty cells below mean no extracted text.

| Page contents (image placement in page units) | Expected and observed text | Expected and observed coverage | Raster pixels per placement |
| --- | --- | ---: | --- |
| Text only | `Native text only` | 0 | `[]` |
| Full-page image | | 1 | `[12]` |
| Text and a 50×50 image at (10,10) | `Native text with diagram` | .25 | `[12]` |
| Full-page image and invisible text (render mode 3) | `Hidden OCR text` | 1 | `[12]` |
| Empty | | 0 | `[]` |
| Images at (0,0), 60×60 and (40,0), 80×60 | | .60 | `[12,12]` |
| Inline 2×2 raster placed 25×40 at (0,0) | | .10 | `[4]` |
| Form translated by (10,5) with 40×50 image at origin; form scaled 2× horizontally; crop `[20,5,80,55]`; page rotation 90° | | 1 | `[12]` |

Text on 3/8 pages, raster on 6/8, both on 2/8. Extra geometry controls: clip a full-page raster to a 10×100 strip (true area .10, reported 1); place it with matrix `[20,20,-20,20,50,0]` (true area .08, reported .16); place twenty 10×10 copies in two rows of ten (20 image operations, true and reported area .20). Do not treat stock bounding-box coverage as exact for those first two controls.

Negative controls: make a password-required copy of the first page with pypdf 6.10.2 and open it without a password (`PasswordException`, code 1); truncate the eight-page file to its first 32 bytes (`InvalidPDFException`); reference a missing XObject after text (operator list resolved, text extraction `UnknownErrorException`). Replace `startxref` with `1` as a recoverable defect (8 pages, first text `Native text only`). Parser success is not a validity check.

## DOCX and PPTX

Construct transitional OOXML ZIPs with `fflate` 0.8.3, then parse XML with `saxes` 6.0.0. DOCX: a custom paragraph style with outline level 0 and a second with level 1; split `Оптика & Light` across runs with escaped `&`; use `Экран` for the second heading. Add a table with a sentinel string, OMML `x + 7` and one embedded 1×1 PNG. PPTX: have the presentation relate to `slide2.xml` before `slide1.xml`, with notes linked to the former; a slide-number placeholder is not notes. Put the table, formula and PNG on `slide2.xml` only.

Expected and observed: DOCX `pageCount: null`, heading levels 1 and 2 as above, and one gap each for table/formula (`no-recognition`) and image (`image-not-analysed`). PPTX `slideCount: 2`, in relationship order, first slide notes `Заметка 1.` and `Note 2.`, second notes `[]`, first slide the same three gaps. Expected and observed JSON matched byte-for-byte. The runs do not establish Strict OOXML support, layout fidelity, full feature coverage or production resource limits.

## Static web and encoding

Use `linkedom` 0.18.12 and Readability 0.6.0. Give the HTML head title and `h1` as `Local fixture`. Use a paragraph over 200 characters and a code block with two lines: `const sum = 2 + 3;` and `console.log(sum);`. Provide three cases: with `main`, with a sole `article`, and neither (a content div). Include menu, advertisement and a `comment-thread` block; place them inside `main` for the first case and outside the article/content for the others. Strip non-content before reading. Also try `main` containing only a script, a sign-in form with a password field, and a 401 response.

Observed: all three article cases preserved the code and excluded menu, ad and comments. `main` and `article` preserved the heading. Readability returned the title `Local fixture` but no heading in the body, disproving the first-run heading expectation. Script-only, sign-in, and 401 returned `no-access`. Decoding hex `cee1f3f7e5ede8e520e820eaf3f0f1` failed under strict UTF-8 and returned `Обучение и курс` with Windows-1251. Seven assertion groups passed with the corrected fallback expectation. These were local fixture responses, not tests of production DNS, redirects, load bounds or encoding detection accuracy.
