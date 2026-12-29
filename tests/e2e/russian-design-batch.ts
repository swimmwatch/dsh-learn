/// <reference lib="dom" />
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

import { expect, type Locator, type Page, type TestInfo } from '@playwright/test'

import { resizePane } from './library-appearance.ts'
import {
  NARROW_OUTLINE_RECOVERY,
  russianDesignCells,
  russianDesignSupplementCells,
} from './russian-design-cells.ts'
import type { nativeRows } from './russian-reading-route.ts'

export type DesignCell = Readonly<{
  id: string
  group: string
  width: number
  height: number
  name: string
}>

type Capture = {
  state: string
  source: 'native' | 'synthetic'
  qualifier?: string
  focus?: boolean
}

export type DesignContext = {
  page: Page
  panel: Locator
  info: TestInfo
  cells: readonly DesignCell[]
  fullHeight: boolean
  narrowOutlineSelection: 'pairs' | 'errors' | undefined
  readRows: () => Promise<ReturnType<typeof nativeRows>>
  reopenLibrary: () => Promise<void>
  observeOrdinaryProgram: (button: Locator, open: () => Promise<void>) => Promise<void>
  capture: (cell: DesignCell, evidence: Capture) => Promise<void>
  block: (cell: DesignCell, reason: string) => void
}

const originals = [...russianDesignCells, ...russianDesignSupplementCells].map(
  ([id, group, width, height, name, sha256]) => ({
    id,
    group,
    width,
    height,
    name,
    sha256,
  }),
)
const normalIds = new Set<string>(russianDesignCells.map(([id]) => id))
const narrowOutline = originals.filter(({ group }) => group === NARROW_OUTLINE_RECOVERY)
const narrowOutlineErrors = narrowOutline.filter(({ name }) => name.startsWith('02 Errors / '))

function exactSelection(requested: ReadonlySet<string>, cells: readonly DesignCell[]) {
  return requested.size === cells.length && cells.every(({ id }) => requested.has(id))
}

function assertNarrowSelection(
  requested: ReadonlySet<string>,
  preserved: ReadonlySet<string>,
): DesignContext['narrowOutlineSelection'] {
  if (!narrowOutline.some(({ id }) => requested.has(id))) return
  if (preserved.size > 0 || process.env.DSH_LEARN_DESIGN_READING_WITNESS)
    throw new Error(
      'Do not combine a narrow outline selection with preserved boards or other witnesses',
    )
  if (exactSelection(requested, narrowOutline)) return 'pairs'
  if (exactSelection(requested, narrowOutlineErrors)) return 'errors'
  throw new Error('Select exactly all twelve narrow outline boards or exactly the six error boards')
}

function saveReceipt(info: TestInfo, file: string, value: unknown) {
  writeFileSync(info.outputPath(file), JSON.stringify(value, null, 2), { mode: 0o600, flag: 'wx' })
}

function assertCaptureSize(
  original: DesignCell,
  actual: Pick<DesignCell, 'width' | 'height'>,
  overflow: readonly object[],
) {
  expect(actual.width).toBe(original.width)
  if (original.group === NARROW_OUTLINE_RECOVERY) {
    expect(overflow).toEqual([])
    expect(actual.height).toBe(original.height)
  }
}

/**
 * Extend the actual native viewport, not a document style or a stitched screenshot. The bounded
 * second measurement accounts for the native Host layout settling after a viewport resize.
 * @param panel - Visible Learn scrollport after applying the exact board width.
 */
async function extendPaneViewport(panel: Locator) {
  const page = panel.page()
  for (let attempt = 0; attempt < 2; attempt++) {
    const extent = await panel.evaluate((node) => node.scrollHeight - node.clientHeight)
    const viewport = page.viewportSize()
    if (!viewport || extent <= 1) return
    await page.setViewportSize({ width: viewport.width, height: viewport.height + extent + 2 })
    await panel.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              resolve()
            })
          })
        }),
    )
  }
}

/**
 * Capture the panel, not the Host desktop. Record actual image, scroll and modality facts so an
 * exact-width crop can never be mistaken for a full, neutral design pair.
 * @param context - Authenticated owned pane and native Playwright evidence location.
 * @param groups - Exact archived board families assigned to this isolated capture phase.
 * @param accepts - Optional discriminator when two owners share a board-family label.
 * @returns Scoped capture driver and final row receipt writer.
 */
export function designCapture(
  context: Omit<
    DesignContext,
    'cells' | 'capture' | 'block' | 'fullHeight' | 'narrowOutlineSelection'
  >,
  groups: readonly string[],
  accepts: (cell: DesignCell) => boolean = () => true,
) {
  const { page, panel, info } = context
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const preserved = new Set(
    (process.env.DSH_LEARN_DESIGN_CAPTURED_IDS ?? '').split(',').filter(Boolean),
  )
  const requested = new Set(
    (process.env.DSH_LEARN_DESIGN_FULL_IDS ?? '').split(',').filter(Boolean),
  )
  const fullHeight = requested.size > 0
  if ([...preserved, ...requested].some((id) => !originals.some((cell) => cell.id === id)))
    throw new Error('The design capture selection contains an unindexed board')
  const narrowOutlineSelection = assertNarrowSelection(requested, preserved)
  const selection = fullHeight ? requested : normalIds
  const cells = originals.filter(
    (cell) =>
      groups.includes(cell.group) &&
      selection.has(cell.id) &&
      !preserved.has(cell.id) &&
      accepts(cell),
  )
  const receipts = new Map<string, unknown>()
  const file = (id: string) => `design-${id}`
  const block = (cell: DesignCell, reason: string) => {
    if (!receipts.has(cell.id)) receipts.set(cell.id, { id: cell.id, status: 'blocked', reason })
  }
  /**
   * @param cell - Indexed original.
   * @param evidence - Observed UI state and data origin.
   */
  async function capture(cell: DesignCell, evidence: Capture) {
    const original = cells.find((candidate) => candidate.id === cell.id)
    if (!original || receipts.has(cell.id))
      throw new Error('Unowned or repeated design board capture')
    const box = await panel.boundingBox()
    const viewport = page.viewportSize()
    if (!box || !viewport) throw new Error('Cannot measure the native design pane')
    const nativeChrome = viewport.height - box.height
    await page.setViewportSize({ width: 2300, height: Math.round(original.height + nativeChrome) })
    let measuredWidth = await resizePane(panel, splitter, original.width)
    if (Math.round(measuredWidth) !== original.width)
      measuredWidth = await resizePane(panel, splitter, original.width)
    if (Math.round(measuredWidth) !== original.width) {
      block(
        cell,
        `Native resize requested ${String(original.width)} px, observed ${String(measuredWidth)} px`,
      )
      return
    }
    if (fullHeight) await extendPaneViewport(panel)
    await page.mouse.move(0, 0)
    const geometry = await panel.evaluate((node, keepFocus) => {
      const active = node.ownerDocument.activeElement
      if (!keepFocus && active instanceof HTMLElement && node.contains(active)) active.blur()
      node.scrollTop = 0
      const viewport = node.getBoundingClientRect()
      const vertical = [node, ...node.querySelectorAll<HTMLElement>('*')].filter((child) => {
        if (!(child instanceof HTMLElement) || !child.checkVisibility()) return false
        const { overflowY } = getComputedStyle(child)
        return (
          ['auto', 'scroll', 'hidden', 'clip'].includes(overflowY) &&
          child.scrollHeight > child.clientHeight + 1
        )
      })
      for (const child of vertical) child.scrollTop = 0
      return {
        locale: node.ownerDocument.documentElement.lang,
        baseLight:
          !node.ownerDocument.body.hasAttribute('data-ds-dark-theme') &&
          !node.ownerDocument.body.hasAttribute('data-dsh-claude-style'),
        focusedInPane: node.contains(node.ownerDocument.activeElement),
        pointerOutside: viewport.left > 0 || viewport.top > 0,
        pane: { client: node.clientHeight, scroll: node.scrollHeight, top: node.scrollTop },
        overflowY: vertical.map((child) => ({
          client: child.clientHeight,
          scroll: child.scrollHeight,
          top: child.scrollTop,
        })),
      }
    }, evidence.focus ?? false)
    expect(geometry.baseLight).toBe(true)
    expect(geometry.pointerOutside).toBe(true)
    expect(geometry.focusedInPane).toBe(evidence.focus ?? false)
    const name = `${file(cell.id)}.png`
    const path = info.outputPath(name)
    await panel.screenshot({ path, scale: 'css', animations: 'disabled' })
    const png = readFileSync(path)
    const actual = { width: png.readUInt32BE(16), height: png.readUInt32BE(20) }
    assertCaptureSize(original, actual, geometry.overflowY)
    const candidate = {
      file: name,
      ...actual,
      bytes: png.length,
      sha256: createHash('sha256').update(png).digest('hex'),
    }
    const value = {
      id: cell.id,
      original,
      status: 'captured',
      fullHeightSupplement: fullHeight,
      candidate,
      geometry,
      evidence,
    }
    saveReceipt(info, `${file(cell.id)}.json`, value)
    receipts.set(cell.id, value)
  }
  return {
    ctx: { ...context, cells, fullHeight, narrowOutlineSelection, capture, block },
    finish(reason: string) {
      for (const cell of cells) block(cell, reason)
      saveReceipt(info, 'design-batch-rows.json', [...receipts.values()])
    },
  }
}
