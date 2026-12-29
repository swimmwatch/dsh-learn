import { registerImageDecoders } from 'unpdf'
import { AnnotationMode, getDocument, type PDFPageProxy, type TextItem } from 'unpdf/pdfjs'

import type { SourceLocator } from '../../types.ts'
import {
  type PdfPageEvidence,
  rasterCoverage,
  visibleRasterPlacements,
} from './pdf-page-evidence.ts'
import { unreadTextFile } from './read-material-text.ts'
import { fragmentReadyBlocks, type MaterialExtraction, type ReadyBlock } from './ready-fragments.ts'

interface PdfDocument {
  readonly pageCount: number
  readPage(page: number): Promise<PdfPageEvidence>
  close(): Promise<void>
}

interface PdfExtraction extends MaterialExtraction {
  readonly pageCount: number | null
  readonly warning: string | null
}

const STRUCTURE_WARNING = 'Таблицы и формулы PDF могли потерять структуру.'
const MIN_LAYER_ALPHANUMERIC = 20
const MIN_ALPHANUMERIC_FRACTION = 0.5
const SCAN_RASTER_FRACTION = 0.5
const REMEDIES = {
  'blank-or-damaged': 'Проверьте страницу и передайте исправленный PDF.',
  'file-damaged': 'Передайте исправленный PDF.',
  'no-recognition': 'Передайте PDF с текстовым слоем или вставьте текст страницы.',
  'image-not-analysed': 'Передайте описание изображений на странице.',
} as const

const pageLocator = (page: number): SourceLocator => ({
  kind: 'page',
  label: `Страница ${String(page)}`,
  start: page,
  end: page,
})

function hasReadyLayer(text: string, coverage: number | null, hasImages: boolean): boolean {
  if (coverage === null || coverage >= SCAN_RASTER_FRACTION) return false
  if (!hasImages && /\p{L}/u.test(text)) return true
  let lettersAndNumbers = 0
  let nonWhitespace = 0
  for (const character of text) {
    if (/\s/u.test(character)) continue
    nonWhitespace += 1
    if (/[\p{L}\p{N}]/u.test(character)) lettersAndNumbers += 1
  }
  return (
    lettersAndNumbers >= MIN_LAYER_ALPHANUMERIC &&
    lettersAndNumbers >= MIN_ALPHANUMERIC_FRACTION * nonWhitespace
  )
}

function pageObject(page: PDFPageProxy, id: string): Promise<unknown> {
  const objects = id.startsWith('g_') ? page.commonObjs : page.objs
  return new Promise<unknown>((resolve, reject) => {
    objects.get(id, resolve, reject)
  })
}

/**
 * Read the pinned page APIs without annotation appearance or marked-content records.
 * @param page The current page in the confirmed PDF.
 * @returns Ready-layer text and evidence in the same page coordinates.
 */
async function readPage(page: PDFPageProxy): Promise<PdfPageEvidence> {
  try {
    const { items } = await page.getTextContent({
      disableNormalization: true,
      includeMarkedContent: false,
    })
    const ops = await page.getOperatorList({ annotationMode: AnnotationMode.DISABLE })
    // The pinned declarations widen view to number[] and items to include marked content.
    const pageBox = page.view as [number, number, number, number]
    const text = (items as TextItem[])
      .map(({ str, hasEOL }) => `${str}${hasEOL ? '\n' : ''}`)
      .join('')
    const rasters = await visibleRasterPlacements(
      (id) => pageObject(page, id),
      pageBox,
      ops.fnArray,
      ops.argsArray,
    )
    return {
      text,
      pageBox,
      ...rasters,
      empty: ops.fnArray.length === 0 && text.trim() === '',
    }
  } finally {
    page.cleanup()
  }
}

async function openPdf(bytes: Uint8Array): Promise<PdfDocument> {
  registerImageDecoders()
  const task = getDocument({
    data: new Uint8Array(bytes),
    stopAtErrors: true,
    verbosity: 0,
    isOffscreenCanvasSupported: false,
    isImageDecoderSupported: false,
    useWorkerFetch: false,
    useSystemFonts: true,
  })
  try {
    const document = await task.promise
    return {
      pageCount: document.numPages,
      readPage: async (number) => readPage(await document.getPage(number)),
      close: () => task.destroy(),
    }
  } catch (error) {
    await task.destroy()
    throw error
  }
}

type Gap = MaterialExtraction['gaps'][number]

async function projectPage(document: PdfDocument, page: number, blocks: ReadyBlock[], gaps: Gap[]) {
  const locator = pageLocator(page)
  const addGap = (reason: keyof typeof REMEDIES) =>
    gaps.push({ reason, locator, remedy: REMEDIES[reason] })
  let evidence: PdfPageEvidence
  try {
    evidence = await document.readPage(page)
  } catch {
    addGap('file-damaged')
    return
  }
  const coverage = rasterCoverage(evidence)
  if (!hasReadyLayer(evidence.text, coverage, evidence.hasImages)) {
    addGap(evidence.empty ? 'blank-or-damaged' : 'no-recognition')
    return
  }
  if (coverage !== 0) addGap('image-not-analysed')
  for (const paragraph of evidence.text.trim().split(/\n(?:[^\S\n]*\n)+/u))
    blocks.push({ kind: 'paragraph', text: paragraph, locator })
}

/**
 * Read the ready layer of an authorized PDF. Never prompt for a password or recognize a scan.
 * @param bytes Confirmed PDF bytes, not a path or a URL.
 * @param open Evidence reader; the default uses the bundled, canvas-free PDF.js.
 * @returns Canonical fragments and gaps, plus proven page count and a structure caveat when text is read.
 */
export async function readPdfReadyText(bytes: Uint8Array, open = openPdf): Promise<PdfExtraction> {
  let document: PdfDocument
  try {
    document = await open(bytes)
  } catch (error) {
    const protectedFile = error instanceof Error && error.name === 'PasswordException'
    const remedy = protectedFile ? 'Передайте PDF без защиты паролем.' : REMEDIES['file-damaged']
    return { ...unreadTextFile('file-damaged', remedy), pageCount: null, warning: null }
  }
  const blocks: ReadyBlock[] = []
  const gaps: Gap[] = []
  try {
    for (let page = 1; page <= document.pageCount; page += 1)
      await projectPage(document, page, blocks, gaps)
  } finally {
    await document.close()
  }
  const fragments = fragmentReadyBlocks(blocks)
  return {
    fragments,
    gaps,
    pageCount: document.pageCount,
    warning: fragments.length ? STRUCTURE_WARNING : null,
  }
}
