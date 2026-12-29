import { ImageKind, OPS } from 'unpdf/pdfjs'

type Rect = readonly [left: number, bottom: number, right: number, top: number]
type Matrix = readonly [number, number, number, number, number, number]
type ReadObject = (id: string) => Promise<unknown>

type RasterEvidence = {
  /** Presence is independent of whether the image intersects the visible page. */
  readonly hasImages: boolean
  /** Opaque raster placements clipped to the page, or null when their union cannot be proved. */
  readonly visibleRasters: readonly Rect[] | null
}

export interface PdfPageEvidence extends RasterEvidence {
  readonly text: string
  readonly pageBox: Rect
  readonly empty: boolean
}

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0]
const UNIT_SQUARE: Rect = [0, 0, 1, 1]
const MAX_EXACT_PLACEMENTS = 256

const intervalWidth = (start: number, end: number) => Math.max(0, end - start)
const area = ([left, bottom, right, top]: Rect) =>
  intervalWidth(left, right) * intervalWidth(bottom, top)

const intersect = (outer: Rect, inner: Rect): Rect => [
  Math.max(outer[0], inner[0]),
  Math.max(outer[1], inner[1]),
  Math.min(outer[2], inner[2]),
  Math.min(outer[3], inner[3]),
]

function unionHeight(left: number, right: number, byBottom: readonly Rect[]): number {
  let height = 0
  let top = -Infinity
  for (const [from, bottom, to, end] of byBottom) {
    if (from >= right || to <= left) continue
    height += intervalWidth(Math.max(bottom, top), end)
    top = Math.max(top, end)
  }
  return height
}

/**
 * @param evidence The page box and raster placements, without inferred bounding boxes.
 * @returns Exact rectangle-union fraction, or null if the evidence cannot establish it.
 */
export function rasterCoverage(evidence: PdfPageEvidence): number | null {
  const { pageBox, visibleRasters } = evidence
  if (!visibleRasters || visibleRasters.length > MAX_EXACT_PLACEMENTS) return null
  const pageArea = area(pageBox)
  if (!Number.isFinite(pageArea) || pageArea === 0) return null
  const cropped = visibleRasters.map((rect) => intersect(pageBox, rect))
  const byBottom = cropped.filter((rect) => area(rect) > 0).sort((a, b) => a[1] - b[1])
  const edges = [...new Set(byBottom.flatMap(([left, , right]) => [left, right]))]
  edges.sort((a, b) => a - b)
  let covered = 0
  let previous = edges[0] ?? 0
  for (const right of edges) {
    covered += (right - previous) * unionHeight(previous, right, byBottom)
    previous = right
  }
  return covered / pageArea
}

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const array = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : [])

function matrix(value: unknown): Matrix | null {
  const [a, b, c, d, x, y] = array(value)
  if (![a, b, c, d, x, y].every(finite)) return null
  // The runtime check above validates every operand without accepting coercions.
  return [a, b, c, d, x, y] as Matrix
}

function box(value: unknown): Rect | null {
  const [l, b, r, t] = array(value)
  if (![l, b, r, t].every(finite)) return null
  return [l, b, r, t] as Rect
}

function multiply([a, b, c, d, x, y]: Matrix, [u, v, w, z, p, q]: Matrix): Matrix {
  return [
    a * u + c * v,
    b * u + d * v,
    a * w + c * z,
    b * w + d * z,
    a * p + c * q + x,
    b * p + d * q + y,
  ]
}

function mapBox([l, b, r, t]: Rect, [a, dy, dx, d, x, y]: Matrix): Rect | null {
  const aligned = dy === 0 && dx === 0
  const quarterTurn = a === 0 && d === 0
  if (!aligned && !quarterTurn) return null
  const x1 = a * l + dx * b + x
  const x2 = a * r + dx * t + x
  const y1 = dy * l + d * b + y
  const y2 = dy * r + d * t + y
  return box([Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)])
}

// PDF.js 6.5 emits a packed DrawOPS path for constructPath. Bounds alone do not prove a clip.
const RECTANGLE_PATH = [0, 1, 1, 1, 4]
function rectangularPath(path: unknown): Rect | null {
  const [data] = array(path)
  if (!(data instanceof Float32Array) || data.length !== 13) return null
  const [start, x, y, line1, x1, y1, line2, x2, y2, line3, x3, y3, close] = data
  const opcodes = [start, line1, line2, line3, close]
  if (!RECTANGLE_PATH.every((op, index) => opcodes[index] === op)) return null
  const horizontalFirst = [y === y1, x1 === x2, y2 === y3, x3 === x].every(Boolean)
  const verticalFirst = [x === x1, y1 === y2, x2 === x3, y3 === y].every(Boolean)
  if (!horizontalFirst && !verticalFirst) return null
  const corners = box([x, y, x2, y2])
  if (!corners) return null
  const [a, b, c, d] = corners
  return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]
}

type Graphics = { matrix: Matrix | null; clip: Rect | null; complex: boolean }
type Walk = {
  state: Graphics
  readonly saved: Graphics[]
  pendingClip: boolean
}

function narrowClip(state: Graphics, bounds: Rect | null): void {
  const mapped = bounds && state.matrix ? mapBox(bounds, state.matrix) : null
  state.clip = mapped && state.clip ? intersect(state.clip, mapped) : null
}

function transform(state: Graphics, values: unknown): void {
  const next = matrix(values)
  state.matrix = state.matrix && next ? multiply(state.matrix, next) : null
}

const clipping = new Set([OPS.clip, OPS.eoClip])
const pathPaints: ReadonlySet<unknown> = new Set([
  OPS.stroke,
  OPS.closeStroke,
  OPS.fill,
  OPS.eoFill,
  OPS.fillStroke,
  OPS.eoFillStroke,
  OPS.closeFillStroke,
  OPS.closeEOFillStroke,
])
const pushState = new Set([OPS.save, OPS.paintFormXObjectBegin, OPS.beginGroup])
const popState = new Set([OPS.restore, OPS.paintFormXObjectEnd, OPS.endGroup])
const complexState = new Set([OPS.setGState, OPS.setFillTransparent, OPS.beginGroup])

function updateGraphics(walk: Walk, op: number, args: readonly unknown[]): void {
  if (pushState.has(op)) walk.saved.push({ ...walk.state })
  if (popState.has(op)) walk.state = walk.saved.pop() ?? { matrix: null, clip: null, complex: true }
  if (op === OPS.transform) transform(walk.state, args)
  if (op === OPS.paintFormXObjectBegin) applyForm(walk.state, args)
  if (complexState.has(op) || textClips(op, args[0])) walk.state.complex = true
}

function updateClipPath(walk: Walk, op: number, path: unknown): void {
  if (clipping.has(op)) walk.pendingClip = true
  // The pending path is consumed by the path-ending operator, not by W or W* alone.
  if (op !== OPS.constructPath || !walk.pendingClip) return
  narrowClip(walk.state, rectangularPath(path))
  walk.pendingClip = false
}

function applyForm(state: Graphics, [placement, bounds]: readonly unknown[]): void {
  if (placement !== null && placement !== undefined) transform(state, placement)
  if (bounds !== null && bounds !== undefined) narrowClip(state, box(bounds))
}

const textClips = (op: number, mode: unknown) =>
  op === OPS.setTextRenderingMode && finite(mode) && mode >= 4

const complexRaster = new Set([
  OPS.paintImageMaskXObject,
  OPS.paintImageMaskXObjectRepeat,
  OPS.paintImageMaskXObjectGroup,
  OPS.paintInlineImageXObjectGroup,
  OPS.paintSolidColorImageMask,
  OPS.paintXObject,
  OPS.setFillColorN,
  OPS.setStrokeColorN,
])

function opaque(image: unknown): boolean {
  if (!image || typeof image !== 'object' || !('kind' in image)) return false
  if (!hasRasterSize(image)) return false
  if (image.kind === ImageKind.GRAYSCALE_1BPP || image.kind === ImageKind.RGB_24BPP) return true
  if (image.kind !== ImageKind.RGBA_32BPP || !('data' in image)) return false
  return opaqueAlpha(image.data, image.width * image.height)
}

function hasRasterSize(image: object): image is { width: number; height: number } {
  if (!('width' in image) || !('height' in image)) return false
  return finite(image.width) && image.width > 0 && finite(image.height) && image.height > 0
}

function opaqueAlpha(data: unknown, pixels: number): boolean {
  if (!(data instanceof Uint8ClampedArray) && !(data instanceof Uint8Array)) return false
  return (
    data.length === pixels * 4 && data.every((value, index) => index % 4 !== 3 || value === 255)
  )
}

const objectAt = (readObject: ReadObject, reference: unknown) =>
  typeof reference === 'string' ? readObject(reference) : Promise.resolve(undefined)

function repeatedMatrices(args: readonly unknown[]): Matrix[] | null {
  const [, width, height, places] = args
  if (!finite(width) || !finite(height) || !(places instanceof Float32Array)) return null
  if (places.length / 2 > MAX_EXACT_PLACEMENTS || places.length % 2 !== 0) return null
  const result: Matrix[] = []
  for (let index = 0; index < places.length; index += 2) {
    const placement = matrix([width, 0, 0, height, places[index], places[index + 1]])
    if (!placement) return null
    result.push(placement)
  }
  return result
}

async function placements(
  readObject: ReadObject,
  op: number,
  args: readonly unknown[],
  walk: Walk,
): Promise<Rect[] | null> {
  if (walk.state.complex || walk.pendingClip) return null
  const inline = op === OPS.paintInlineImageXObject
  const image = inline ? args[0] : await objectAt(readObject, args[0])
  if (!opaque(image)) return null
  const transforms = op === OPS.paintImageXObjectRepeat ? repeatedMatrices(args) : [IDENTITY]
  return transforms ? clipPlacements(walk.state, transforms) : null
}

function clipPlacements({ matrix: current, clip }: Graphics, transforms: readonly Matrix[]) {
  if (!current || !clip) return null
  const result: Rect[] = []
  for (const placement of transforms) {
    const bounds = mapBox(UNIT_SQUARE, multiply(current, placement))
    if (!bounds) return null
    result.push(intersect(clip, bounds))
  }
  return result
}

const plainRaster = new Set([
  OPS.paintImageXObject,
  OPS.paintInlineImageXObject,
  OPS.paintImageXObjectRepeat,
])
const unknownRaster = { hasImages: true, visibleRasters: null } as const
function canCoverRaster(op: number, pathEnd: unknown, placements: readonly Rect[]) {
  const paints = op === OPS.shadingFill || (op === OPS.constructPath && pathPaints.has(pathEnd))
  return paints && placements.some((rect) => area(rect) > 0)
}

const hiddenRasterPossible = (op: number, tag: unknown) =>
  complexRaster.has(op) || (op === OPS.beginMarkedContentProps && tag === 'OC')

async function isType3(readObject: ReadObject, reference: unknown): Promise<boolean> {
  // Glyph procedures can introduce raster paint that is not in the page operator list.
  const font = await objectAt(readObject, reference)
  return Boolean(font && typeof font === 'object' && 'isType3Font' in font && font.isType3Font)
}

/**
 * Read PDF.js operators without rendering; never use the stock approximate image bounds.
 * @param readObject Resolve image and font evidence for this page only.
 * @param pageBox Initial clip in user-space coordinates.
 * @param fnArray Operator identifiers in paint order.
 * @param argsArray Runtime-checked operands from the same PDF.js operator list.
 * @returns Image presence and proven placements, with unknown coverage for unsupported evidence.
 */
export async function visibleRasterPlacements(
  readObject: ReadObject,
  pageBox: Rect,
  fnArray: readonly number[],
  argsArray: readonly unknown[],
): Promise<RasterEvidence> {
  const walk: Walk = {
    state: { matrix: IDENTITY, clip: pageBox, complex: false },
    saved: [],
    pendingClip: false,
  }
  const result: Rect[] = []
  let hasImages = false
  for (const [index, op] of fnArray.entries()) {
    const args = array(argsArray[index])
    const first = args[0]
    if (hiddenRasterPossible(op, first)) return unknownRaster
    if (op === OPS.setFont && (await isType3(readObject, first))) return unknownRaster
    // A later fill or stroke can cover raster paint. Bounds do not prove overlap or opacity.
    if (canCoverRaster(op, first, result)) return unknownRaster
    updateGraphics(walk, op, args)
    updateClipPath(walk, op, args[1])
    if (!plainRaster.has(op)) continue
    hasImages = true
    const images = await placements(readObject, op, args, walk)
    if (!images || result.length + images.length > MAX_EXACT_PLACEMENTS) return unknownRaster
    result.push(...images)
  }
  return { hasImages, visibleRasters: result }
}
