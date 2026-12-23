# Input: lead reconciliation after typed repair review

## Actual changes and checks

- File `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, Components page, frame `e24280e9-9035-8039-8008-eaad03397ad1`.
- After all writers joined, full Input PNG export succeeded. Earlier review timeouts are still failed attempts; their cause is unproven, not diagnosed as fixed.
- Lead changed only owned gallery presentation: root row/wrap with 24px semantic gap/padding mirror, full-width heading, native wells retained. Height decreased from 4600 to 1994px at width1200. Source control paints and existing component identities were not changed.
- Leading-icon Search received persistent visible label «Поиск по урокам», id `644554f3-9c28-803f-8008-eb26606fb635`, and semantic12px gaps. Programmatic runtime label association is unverified.
- Final full-frame PNG exported and viewed: `sha256:f02f539863e17af24ec5a4a86328519c34d2677cda0017697be2fa44534971ee`,1200×1994,193252bytes. All displayed single-line/search/number/textarea states and labels are visible without obvious clipping at this scale. This is a static design check, not WCAG certification or exact glyph-ink containment proof.
- `file.validate()` returned `[]`; actual library inventory was203ordinaryassets, not a completeness claim.

## Source alias confirmation

Pinned [theme source](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/packages/client/ui-theme/src/styles/design-platform.css) was opened, not inferred from search snippets. Installed public bundle contains the same relevant declarations at line1413; no code was executed.

| Role | Light source | Dark definition |
| --- | --- | --- |
| label-dimmed / placeholder | neutral-bluish-200 → `#E1E5EE` | neutral-bluish-750 → `#43454A` |
| border-l4 | black16% | white20% |
| bg-layer-1 | neutral-bluish-00 → white | neutral-bluish-875 → `#232324` |
| state-business-primary / focus | deepseek-500 → `#4176E6` | deepseek-400 → `#7AAAFF` |

Actual active Penpot roles matched light values. Stored border values are `#00000029` and `#FFFFFF33`; light29/255 is the documented hex-alpha approximation to16%, with API alpha readback rounded to two decimals. Inactive dark values were read as definitions, **not** treated as proof of actual dark paint. UI size14 and primary `#0F1115` also read back correctly. Preview typefaces remain Inter/JetBrains Mono, not the runtime inheritance implementation.

## Remaining gate

Source pale placeholder and thin focus retain their contrast limitations. Full all-cell token/accessibility audit and actual Base Dark/Claude checks remain pending. This reconciliation resolves the latest Input gallery/label/source-alias evidence gaps; independent acceptance of the library still requires the other block findings and separate reviews. Screens remain paused. Next owner: lead schedules the remaining finite block repairs and then independent full review; no application implementation is implied.
