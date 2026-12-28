/// <reference lib="dom" />
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

import { expect, type Locator, type Page, type TestInfo } from '@playwright/test'

import { resizePane } from './library-appearance.ts'
import { russianDesignCells } from './russian-design-cells.ts'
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
  readRows: () => Promise<ReturnType<typeof nativeRows>>
  reopenLibrary: () => Promise<void>
  capture: (cell: DesignCell, evidence: Capture) => Promise<void>
  block: (cell: DesignCell, reason: string) => void
}

const originals = russianDesignCells.map(([id, group, width, height, name, sha256]) => ({
  id,
  group,
  width,
  height,
  name,
  sha256,
}))

function saveReceipt(info: TestInfo, file: string, value: unknown) {
  writeFileSync(info.outputPath(file), JSON.stringify(value, null, 2), { mode: 0o600, flag: 'wx' })
}

/**
 * Capture the panel, not the Host desktop. Record actual image, scroll and modality facts so an
 * exact-width crop can never be mistaken for a full, neutral design pair.
 * @param context - Authenticated owned pane and native Playwright evidence location.
 * @param groups - Exact archived board families assigned to this isolated capture phase.
 * @returns Scoped capture driver and final row receipt writer.
 */
export function designCapture(
  context: Omit<DesignContext, 'cells' | 'capture' | 'block'>,
  groups: readonly string[],
) {
  const { page, panel, info } = context
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const preserved = new Set(
    (process.env.DSH_LEARN_DESIGN_CAPTURED_IDS ?? '').split(',').filter(Boolean),
  )
  if ([...preserved].some((id) => !originals.some((cell) => cell.id === id)))
    throw new Error('The previous capture list contains an unindexed board')
  const cells = originals.filter((cell) => groups.includes(cell.group) && !preserved.has(cell.id))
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
    const candidate = {
      file: name,
      ...actual,
      bytes: png.length,
      sha256: createHash('sha256').update(png).digest('hex'),
    }
    const value = { id: cell.id, original, status: 'captured', candidate, geometry, evidence }
    saveReceipt(info, `${file(cell.id)}.json`, value)
    receipts.set(cell.id, value)
  }
  return {
    ctx: { ...context, cells, capture, block },
    finish(reason: string) {
      for (const cell of cells) block(cell, reason)
      saveReceipt(info, 'design-batch-rows.json', [...receipts.values()])
    },
  }
}
