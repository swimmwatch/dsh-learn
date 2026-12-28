import { describe, expect, it, vi } from 'vitest'

import type { PdfPageEvidence } from '../../../packages/learn/src/host/materials/model/pdf-page-evidence.ts'
import { readPdfReadyText } from '../../../packages/learn/src/host/materials/model/read-pdf-ready-text.ts'

const contents = (text: string) =>
  `<< /Length ${String(text.length)} >>\nstream\n${text}\nendstream`

/** @returns Our normal synthetic document, with a clipped figure and two unread pages. */
function localPdf(): Uint8Array {
  const page = (stream: number) =>
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents ${String(stream)} 0 R` +
    ' /Resources << /Font << /F1 7 0 R >> /XObject << /Im 8 0 R >> >> >>'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R 9 0 R] /Count 3 >>',
    page(5),
    page(6),
    contents(
      'q 0 0 20 100 re W n 100 0 0 100 0 0 cm /Im Do Q\nBT /F1 6 Tf 5 80 Td (Ready text from our own PDF.) Tj ET',
    ),
    contents('q 100 0 0 100 0 0 cm /Im Do Q'),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB' +
      ' /BitsPerComponent 8 /Filter /ASCIIHexDecode /Length 7 >>\nstream\nff0000>\nendstream',
    page(10),
    contents(
      'q 20 20 -20 20 50 0 cm /Im Do Q\nBT /F1 6 Tf 5 80 Td (Do not trust this long layer.) Tj ET',
    ),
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
): PdfPageEvidence => ({ text, pageBox: [0, 0, 100, 100], visibleRasters, empty: false })

const bytes = new Uint8Array([37])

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
    expect(result.pageCount).toBe(3)
    expect(result.gaps).toMatchObject([
      { reason: 'image-not-analysed', locator: { kind: 'page', start: 1, end: 1 } },
      { reason: 'no-recognition', locator: { kind: 'page', start: 2, end: 2 } },
      { reason: 'no-recognition', locator: { kind: 'page', start: 3, end: 3 } },
    ])
    expect(result.fragments).toEqual([
      {
        text: 'Ready text from our own PDF.',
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
