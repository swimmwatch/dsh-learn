# Two checks without an environment: formulas and selectors

Date: **2026-12-24**. Two scripts that try rules of the contracts on a laptop (Linux x86_64, Intel Core Ultra 9 275HX, Node 24.22.3). They are evidence and a pattern for tests, not product code. Both were run again on the same day from the copy in this repository. Scripts: [experiments, checks](../../.scratch/experiments/README.md#checks).

## Formulas

[formula-check.mjs](../../.scratch/experiments/checks/formula-check.mjs) holds a reader of the notation, the choice of the points and the comparison from [FormulaKey](../contracts/entities/server-only.md#formulakey) (MATH-09). It needs no packages and ends with `formula rule: all cases passed`.

| Tried | Result |
| --- | --- |
| 25 pairs of a key and an answer, among them `(a+b)^2` and `a^2+2*a*b+b^2`, `sqrt(a^2)` and `a`, `-x^2` and `(-x)^2`, a factor of the order 10⁻¹¹ | Equivalent, different or undecided as expected |
| `(a+b)^2` and `tan(x)` against an equal form, 500 different ranges each | Always equivalent |
| `0` against `sin(x)^2+cos(x)^2-1`, 1,998 ranges | Never "different": the difference is only rounding |
| `sqrt(x)` as a key on ranges with negative numbers, 500 ranges | Always undecided, whatever the answer is |
| A key is usable: a value at its 40 points and at 1,000 further ones | `sqrt(x)` on −0.1 to 10 is refused, on 0 to 10 accepted |
| Points from the same key, ranges and values | The same points; another value of the variant gives others |
| Calculated numbers with 12 significant digits | `a/3` and `sqrt(2)` do not fit, `0.1+0.2` and `1/8` do |
| Notation with mistakes: `2x`, `0,5`, `sin x`, `1e5`, `constructor(a)` and others | Refused as a mistake of the format |

**Limits.** The comparison proves nothing: it samples. A key that has no value only in a narrow place can pass the 1,040 points. The generator of random numbers is short and made for repeatable points, not for security.

## Selectors of HTML and CSS exercises

[web-selectors.mjs](../../.scratch/experiments/checks/web-selectors.mjs) compares the library `css-select` 7.0.0 with one pass over the page for the closed set of selectors ([WebRule](../contracts/entities/server-only.md#webrule), WEB-06). Pages have 256 KiB, except one of 11 KB. Each check runs in a worker; the library is stopped after 5 seconds.

One selector; the library without the reading of the page (6 to 76 ms), one pass with it:

| Page | Selector | `css-select` | One pass |
| --- | --- | --- | --- |
| Ordinary, depth 30, 13,531 elements | `x div div div` | 62 ms | 41 ms |
| Nested `div`, 23,834 elements | `div div div` | 114 ms | 66 ms |
| Nested `div` | `x div div` | **over 5 s** | 47 ms |
| 1,000 nested `div`, 11 KB | `x div div` | 1.3 s | 10 ms |
| 1,000 nested `div`, 11 KB | `x div div div` | **over 5 s** | 9 ms |

All selectors of an exercise, one pass, with the reading of the page, the slowest of ten pages (nested and flat, closed and not closed, with and without classes, up to 87,384 elements):

| Set | Time |
| --- | --- |
| 400 parts, six ways to divide them | 0.24 to 0.39 s |
| 50 selectors of up to 100 classes in 1 or 4 parts | 0.28 to 0.30 s |
| 5,000 parts, without the common limit | **2.6 s** |

[The whole output](../../.scratch/experiments/checks/recorded/web-selectors.txt). Times depend on the load; the contract keeps the slower value of another run, up to 0.6 s for 400 parts.

- **The library cannot keep 1 second**, not even with the allowed selectors: where the left part matches nothing, it goes through the ancestors again for every element.
- **One pass** takes time in proportion to elements and parts. The length of one selector and the number of rules alone do not bound it, because a list with commas holds many parts: that is why the contract also limits the parts of all selectors together to 400.
- For 12 ordinary selectors both found the same number of elements. Names of elements ignore case, classes and identifiers do not. Pseudo-classes, `*`, `+` and `~` are refused.
- `css-tree` 3.2.1 gives `!important` apart from the value, so `red !important` has the value `red`.

**Versions and licences:** `parse5` 8.1.1, `parse5-htmlparser2-tree-adapter` 8.0.2 and `css-tree` 3.2.1 are MIT, `css-select` 7.0.0 is BSD-2-Clause.

**Limits.** One fast computer. The slow reading of broken CSS by `css-tree`, which [Task 52](../../.scratch/dsh-learn-roadmap/issues/52-html-css-exercises.md) names, is not in this script.
