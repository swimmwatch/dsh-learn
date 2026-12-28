import { describe, expect, it, vi } from 'vitest'

import {
  type PdfPageEvidence,
  rasterCoverage,
  visibleRasterPlacements,
} from '../../../packages/learn/src/host/materials/model/pdf-page-evidence.ts'
import { readPdfReadyText } from '../../../packages/learn/src/host/materials/model/read-pdf-ready-text.ts'

const contents = (text: string) =>
  `<< /Length ${String(text.length)} >>\nstream\n${text}\nendstream`

/** @returns Our normal synthetic document, with a clipped figure, two scans and a blank page. */
function localPdf(): Uint8Array {
  const page = (stream: number) =>
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents ${String(stream)} 0 R` +
    ' /Resources << /Font << /F1 7 0 R >> /XObject << /Im 8 0 R >> >> >>'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R 9 0 R 11 0 R] /Count 4 >>',
    page(5),
    page(6),
    contents(
      'q 0 0 20 100 re W n 100 0 0 100 0 0 cm /Im Do Q\nBT /F1 6 Tf 12 TL 5 80 Td (Ready text from our own PDF.) Tj T* (Next line.) Tj ET',
    ),
    contents('q 100 0 0 100 0 0 cm /Im Do Q'),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB' +
      ' /BitsPerComponent 8 /Filter /ASCIIHexDecode /Length 7 >>\nstream\nff0000>\nendstream',
    page(10),
    contents(
      'q 20 20 -20 20 50 0 cm /Im Do Q\nBT /F1 6 Tf 5 80 Td (Do not trust this long layer.) Tj ET',
    ),
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = ['0000000000 65535 f \n']
  for (const [index, object] of objects.entries()) {
    offsets.push(`${String(pdf.length).padStart(10, '0')} 00000 n \n`)
    pdf += `${String(index + 1)} 0 obj\n${object}\nendobj\n`
  }
  const start = pdf.length
  pdf += `xref\n0 ${String(offsets.length)}\n${offsets.join('')}trailer\n`
  pdf += `<< /Size ${String(offsets.length)} /Root 1 0 R >>\nstartxref\n${String(start)}\n%%EOF\n`
  return new TextEncoder().encode(pdf)
}

const evidence = (
  text: string,
  visibleRasters: PdfPageEvidence['visibleRasters'] = [],
): PdfPageEvidence => ({
  text,
  pageBox: [0, 0, 100, 100],
  visibleRasters,
  hasImages: visibleRasters === null || visibleRasters.length > 0,
  empty: false,
})

const bytes = new Uint8Array([37])

// These are synthetic inputs at the pinned PDF.js operator-list boundary, not generated from our decoder.
const op = {
  graphics: 9,
  save: 10,
  restore: 11,
  transform: 12,
  clip: 29,
  font: 37,
  textMode: 38,
  marked: 70,
  form: 74,
  endForm: 75,
  mask: 83,
  image: 85,
  inline: 86,
  repeat: 88,
  path: 91,
}
const box = [0, 0, 100, 100] as const
const pixels = { kind: 2, width: 4, height: 3 }
const inline = [op.inline, [pixels]] as const
const rgb = [op.image, ['rgb']] as const
const font = [op.font, ['type3']] as const
const rectPath = (instructions: readonly number[]) =>
  [op.path, [28, [new Float32Array(instructions)]]] as const
const rectangle = [0, 0, 0, 1, 25, 0, 1, 25, 40, 1, 0, 40, 4]

async function operatorCoverage(...rows: readonly (readonly [number, unknown?])[]) {
  const getObject = (key: string) =>
    Promise.resolve(
      new Map<string, unknown>([
        ['rgb', pixels],
        ['type3', { isType3Font: true }],
      ]).get(key),
    )
  const rasters = await visibleRasterPlacements(
    getObject,
    box,
    rows.map(([code]) => code),
    rows.map(([, args]) => args),
  )
  return rasterCoverage({ ...evidence(''), ...rasters })
}

function fromPages(...pages: readonly (PdfPageEvidence | Error)[]) {
  const close = vi.fn(async () => {})
  const open = () =>
    Promise.resolve({
      pageCount: pages.length,
      readPage: (number: number) => {
        const page = pages[number - 1]
        if (!page) return Promise.reject(new Error('Unexpected page'))
        if (page instanceof Error) return Promise.reject(page)
        return Promise.resolve(page)
      },
      close,
    })
  return { close, read: () => readPdfReadyText(bytes, open) }
}

describe('readPdfReadyText', () => {
  it('keeps literal text, page places, and unread parts from our ordinary mixed PDF', async () => {
    const result = await readPdfReadyText(localPdf())
    expect(result.pageCount).toBe(4)
    expect(result.gaps).toMatchObject([
      { reason: 'image-not-analysed', locator: { kind: 'page', start: 1, end: 1 } },
      { reason: 'no-recognition', locator: { kind: 'page', start: 2, end: 2 } },
      { reason: 'no-recognition', locator: { kind: 'page', start: 3, end: 3 } },
      { reason: 'blank-or-damaged', locator: { kind: 'page', start: 4, end: 4 } },
    ])
    expect(result.fragments).toEqual([
      {
        text: 'Ready text from our own PDF.\nNext line.',
        locator: { kind: 'page', label: 'Страница 1', start: 1, end: 1 },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
    ])
    expect(result.warning).toBe('Таблицы и формулы PDF могли потерять структуру.')
  })

  it('requires 20 Unicode letters or numbers and half the marks with an image, but keeps a short title', async () => {
    const diagram = [[0, 0, 20, 20]] as const
    const nineteen = 'Шрифт 𐐀1234567890123'
    const twenty = 'Шрифт 𐐀12345678901234'
    const equalHalf = `${twenty} ${'!'.repeat(20)}`
    const belowHalf = `${equalHalf}!`
    const { read, close } = fromPages(
      evidence(nineteen, diagram),
      evidence(equalHalf, diagram),
      evidence(belowHalf, diagram),
      evidence('Я'),
      evidence('!★?☼'),
      evidence('123'),
    )
    const result = await read()
    expect(result.fragments.map(({ text, locator }) => [locator.start, text])).toEqual([
      [2, equalHalf],
      [4, 'Я'],
    ])
    expect(result.gaps.map(({ reason, locator }) => [locator.start, reason])).toEqual([
      [1, 'no-recognition'],
      [2, 'image-not-analysed'],
      [3, 'no-recognition'],
      [5, 'no-recognition'],
      [6, 'no-recognition'],
    ])
    expect(close).toHaveBeenCalledOnce()
  })

  it('uses the union inside the visible page and refuses unavailable coverage', async () => {
    const text = 'There is a long layer on every page.'
    const { read } = fromPages(
      // Sum is 65%, but the union is 45% after removing overlap and the exterior strip.
      evidence(text, [
        [-10, 0, 25, 100],
        [15, 0, 45, 100],
      ]),
      // The overlapping placements cover exactly half, despite each being smaller.
      evidence(text, [
        [0, 0, 30, 100],
        [20, 0, 50, 100],
      ]),
      evidence(text, null),
    )
    const result = await read()
    expect(result.fragments.map(({ locator }) => locator.start)).toEqual([1])
    expect(result.gaps.map(({ reason, locator }) => [locator.start, reason])).toEqual([
      [1, 'image-not-analysed'],
      [2, 'no-recognition'],
      [3, 'no-recognition'],
    ])
  })

  it('keeps the short-title exception only when there is no raster placement', async () => {
    const { read } = fromPages(evidence('Я'), { ...evidence('Я'), hasImages: true })
    const result = await read()
    expect(result.fragments.map(({ text, locator }) => [locator.start, text])).toEqual([[1, 'Я']])
    expect(result.gaps.map(({ reason, locator }) => [locator.start, reason])).toEqual([
      [2, 'no-recognition'],
    ])
  })

  it('does not warn about structure loss when nothing was read', async () => {
    const { read } = fromPages(evidence('Layer with unproved coverage.', null))
    const result = await read()
    expect(result.warning).toBeNull()
    expect(result.fragments).toEqual([])
    expect(result.gaps[0]?.reason).toBe('no-recognition')
  })

  it('keeps a damaged page separate from a blank page and continues reading subsequent pages', async () => {
    const { read, close } = fromPages(
      new Error('Synthetic page parse failure'),
      { ...evidence(''), empty: true },
      evidence('Two readable paragraphs.\n\nAfter the failed pages.'),
    )
    const result = await read()
    expect(result.pageCount).toBe(3)
    expect(result.gaps.map(({ reason, locator }) => [locator.start, reason])).toEqual([
      [1, 'file-damaged'],
      [2, 'blank-or-damaged'],
    ])
    expect(result.fragments.map(({ text, locator }) => [locator.start, text])).toEqual([
      [3, 'Two readable paragraphs.\n\nAfter the failed pages.'],
    ])
    expect(close).toHaveBeenCalledOnce()
  })

  it.each([
    ['PasswordException', 'Передайте PDF без защиты паролем.'],
    ['ParseError', 'Передайте исправленный PDF.'],
  ])('does not retry or report a document on %s', async (name, remedy) => {
    const open = vi.fn<NonNullable<Parameters<typeof readPdfReadyText>[1]>>()
    open.mockRejectedValue(Object.assign(new Error('Synthetic open failure'), { name }))
    await expect(readPdfReadyText(bytes, open)).resolves.toEqual({
      pageCount: null,
      warning: null,
      fragments: [],
      gaps: [
        {
          reason: 'file-damaged',
          locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
          remedy,
        },
      ],
    })
    expect(open.mock.calls).toEqual([[bytes]])
  })
})

describe('PDF raster evidence', () => {
  it.each([
    ['fill', 22],
    ['stroke', 20],
  ] as const)(
    'does not prove a scan if a later path %s can cover the raster',
    async (_paint, code) => {
      const fullPage = [0, 0, 0, 1, 100, 0, 1, 100, 100, 1, 0, 100, 4]
      const paint = [op.path, [code, [new Float32Array(fullPage)]]] as const
      const placement = [op.transform, [100, 0, 0, 100, 0, 0]] as const
      await expect(operatorCoverage(paint, placement, rgb)).resolves.toBe(1)
      await expect(operatorCoverage(placement, rgb, paint)).resolves.toBeNull()
    },
  )

  it('projects exact quarter turns, nested forms, repeats, and restored clip state', async () => {
    await expect(
      operatorCoverage(
        [
          op.form,
          [
            [0, 1, -1, 0, 40, 0],
            [0, 0, 50, 40],
          ],
        ],
        [op.clip],
        rectPath(rectangle),
        [op.transform, [50, 0, 0, 50, 0, 0]],
        inline,
        [op.endForm],
        [op.save],
        [op.form, [null, null]],
        [op.form, []],
        [op.repeat, ['rgb', 10, 10, new Float32Array([50, 0, 55, 0, 80, 5])]],
        [op.endForm],
        [op.endForm],
        [op.restore],
      ),
    ).resolves.toBe(0.125)
  })

  it('only treats complete opaque pixel data as proof when the raster may have alpha', async () => {
    const opaque = { kind: 3, width: 1, height: 1, data: new Uint8ClampedArray([1, 2, 3, 255]) }
    const packed = [op.inline, [opaque]] as const
    await expect(operatorCoverage([op.transform, [30, 0, 0, 40, 0, 0]], packed)).resolves.toBe(0.12)
  })

  it('does not claim coverage for a degenerate page or a union beyond the placement budget', () => {
    const shapes = [[0, 0, 1, 1]] as const
    expect(rasterCoverage({ ...evidence('', shapes), pageBox: [20, 0, 20, 100] })).toBeNull()
    expect(
      rasterCoverage(
        evidence(
          '',
          Array.from({ length: 257 }, () => shapes[0]),
        ),
      ),
    ).toBeNull()
  })

  it.each([
    ['opaque extent unavailable for a mask', [[op.mask]]],
    ['optional content visibility unavailable', [[op.marked, ['OC']], rgb]],
    ['raster may be hidden in a glyph procedure', [font]],
    ['alpha or blend state not established', [[op.graphics], rgb]],
    ['text clips the raster', [[op.textMode, [4]], rgb]],
    ['unavailable raster resource', [[op.image, ['missing']]]],
    ['image resource reference was not supplied', [[op.image]]],
    ['raster dimensions unavailable', [[op.inline, [{ kind: 2 }]]]],
    ['raster dimensions are zero', [[op.inline, [{ ...pixels, width: 0 }]]]],
    ['decoded raster kind is unknown', [[op.inline, [{ ...pixels, kind: 0 }]]]],
    ['alpha bytes are unavailable', [[op.inline, [{ ...pixels, kind: 3, data: [] }]]]],
    [
      'alpha buffer is incomplete',
      [[op.inline, [{ ...pixels, kind: 3, data: new Uint8Array([1, 2, 3, 255]) }]]],
    ],
    [
      'partially transparent raster',
      [[op.inline, [{ kind: 3, width: 1, height: 1, data: new Uint8Array([1, 2, 3, 5]) }]]],
    ],
    ['form bounds unavailable', [[op.form, [null, []]], rgb]],
    ['restored state unavailable', [[op.restore], rgb]],
    ['pending clip cannot establish visible raster', [[op.clip], rgb]],
    ['no path evidence for the clip', [[op.clip], [op.path, [28, [null]]], rgb]],
    ['not enough path coordinates for a rectangle', [[op.clip], rectPath([0, 1, 2]), rgb]],
    [
      'clip path has an unsupported command',
      [[op.clip], rectPath([...rectangle.slice(0, -1), 2]), rgb],
    ],
    [
      'a skewed clip path is not a rectangle',
      [[op.clip], rectPath([0, 0, 0, 1, 25, 10, 1, 25, 40, 1, 0, 40, 4]), rgb],
    ],
    [
      'clip coordinates are nonfinite',
      [[op.clip], rectPath([0, 0, 0, 1, Infinity, 0, 1, Infinity, 40, 1, 0, 40, 4]), rgb],
    ],
    ['transform not established', [[op.transform, []], [op.transform, [1, 0, 0, 1, 0, 0]], rgb]],
    ['repeat has no proven positions', [[op.repeat, ['rgb', 10, 10, []]]]],
    [
      'repeat has too many positions for an exact union',
      [[op.repeat, ['rgb', 10, 10, new Float32Array(514)]]],
    ],
    [
      'repeat contains an incomplete position',
      [[op.repeat, ['rgb', 10, 10, new Float32Array([1])]]],
    ],
    [
      'repeat contains an unusable position',
      [[op.repeat, ['rgb', 10, 10, new Float32Array([Infinity, 0])]]],
    ],
  ] as const)('leaves coverage unproved when %s', async (_title, rows) => {
    await expect(operatorCoverage(...rows)).resolves.toBeNull()
  })
})
