// Cost of the allowed selectors of a `web` exercise: css-select against one pass over the page.
// Run: NODE_PATH does not work for modules, so copy this file next to node_modules with
//   npm i parse5@8.1.1 parse5-htmlparser2-tree-adapter@8 css-select@7.0.0 css-tree@3.2.1
import assert from 'node:assert/strict'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { fileURLToPath } from 'node:url'
import { parse } from 'parse5'
import { adapter } from 'parse5-htmlparser2-tree-adapter'
import { selectAll } from 'css-select'
import * as csstree from 'css-tree'

const NAME = String.raw`[A-Za-z_][\w-]*`
const PART = new RegExp(String.raw`^(${NAME})?((?:\.${NAME}|#${NAME}|\[${NAME}(?:="[^"\]]*")?\])*)$`)
export function read(selector) {
  if (selector.length > 200) throw new RangeError('too-long')
  return selector.split(',').map((one) => {
    const tokens = one.trim().replace(/\s*>\s*/g, ' >').split(/\s+/)
    if (tokens.length > 4) throw new RangeError('too-long')
    return tokens.map((token) => {
      const child = token.startsWith('>'), m = PART.exec(child ? token.slice(1) : token)
      if (!m || !(m[1] || m[2])) throw new SyntaxError('format')
      // A repeated test, .a.a, counts once: otherwise 200 characters hold 100 tests of one class.
      const tests = [...new Map([...m[2].matchAll(/\.([\w-]+)|#([\w-]+)|\[([\w-]+)(?:="([^"\]]*)")?\]/g)].map((t) => [t[0], t])).values()]
      return { child, name: m[1]?.toLowerCase(), classes: tests.filter((t) => t[1]).map((t) => t[1]), attributes: tests.filter((t) => !t[1]).map((t) => (t[2] ? ['id', t[2]] : [t[3], t[4]])) }
    })
  })
}
const fits = (part, node) => (!part.name || part.name === node.name)
  && (part.classes.length === 0 || part.classes.every((c) => node.classes.has(c)))
  && (part.attributes.length === 0 || part.attributes.every(([key, value]) => Object.hasOwn(node.attribs, key) && (value === undefined || node.attribs[key] === value)))
// Elements in document order, prepared once for all rules.
export function elements(root) {
  const list = [], stack = root.children.toReversed().map((node) => [node, -1])
  while (stack.length) {
    const [node, parent] = stack.pop()
    if (!node.attribs) continue
    list.push({ name: node.name, attribs: node.attribs, parent, classes: new Set((node.attribs.class ?? '').split(/\s+/)) })
    for (const child of node.children.toReversed()) stack.push([child, list.length - 1])
  }
  return list
}
// For every element: which first parts of a selector end at it (here), and at it or an ancestor (below). Time is elements times parts.
export function count(list, selectors) {
  const found = new Uint8Array(list.length), here = new Uint8Array(list.length), below = new Uint8Array(list.length)
  for (const parts of selectors) {
    const last = 1 << (parts.length - 1)
    for (let n = 0; n < list.length; n++) {
      const { parent } = list[n], above = parent < 0 ? 0 : below[parent], direct = parent < 0 ? 0 : here[parent]
      let bits = 0
      for (let i = 0; i < parts.length; i++) if ((i === 0 || ((parts[i].child ? direct : above) >> (i - 1)) & 1) && fits(parts[i], list[n])) bits |= 1 << i
      here[n] = bits; below[n] = above | bits
      if (bits & last) found[n] = 1
    }
  }
  return found.reduce((sum, one) => sum + one, 0)
}
const page = (html) => parse(html, { treeAdapter: adapter })
const fill = (open, close, size = 256 * 1024) => { const n = Math.floor(size / (open.length + close.length)); return open.repeat(n) + close.repeat(n) }
const deep30 = () => { const one = Array.from({ length: 30 }, (_, i) => `<div class="c${i} card" id="i${i}"><p lang="ru">text`).join('') + '</p></div>'.repeat(30); return one.repeat(Math.floor(262144 / one.length)) }
const MANY = Array.from({ length: 66 }, (_, i) => String.fromCharCode(97 + (i % 26), 97 + Math.floor(i / 26)))
const open = (tag, size = 256 * 1024) => tag.repeat(Math.floor(size / tag.length))
const PAGES = {
  'ordinary, depth 30': deep30, 'nested div': () => fill('<div>', '</div>'), 'nested i': () => fill('<i>', '</i>'), '1000 nested div': () => fill('<div>', '</div>', 11000),
  'nested i, not closed': () => open('<i>'), 'flat p, not closed': () => open('<p>'), 'flat p, closed': () => fill('<p>', '</p>').replace(/^.*$/s, () => '<p></p>'.repeat(37449)),
  'flat p with a class, not closed': () => open('<p class=a>'), 'flat p with 66 classes, not closed': () => open(`<p class="${MANY.join(' ')}">`), 'nested i with a class, not closed': () => open('<i class=a>'),
}
const SELECTORS = ['h1', 'div div div', 'x div div', 'x div div div', '.a .b > .c [data-x="1"]']
const list = (one, times) => Array.from({ length: times }, () => one).join(',')
// Sets of selectors of one exercise.
const SETS = {
  '400 parts: 4 x (i i i x) x 25': Array(4).fill(list('i i i x', 25)), '400 parts: 4 x (p p p p) x 25': Array(4).fill(list('p p p p', 25)), '400 parts: 4 x (i i i i) x 25': Array(4).fill(list('i i i i', 25)), '400 parts: 10 x (.a .a .a .a) x 10': Array(10).fill(list('.a .a .a .a', 10)),
  '400 parts: 4 x (x) x 100': Array(4).fill(list('x', 100)),
  '400 parts: 50 x (.c0 div .card p) x 2': Array(50).fill(list('.c0 div .card p', 2)),
  'one part of 100 classes x 50': Array(50).fill('.a'.repeat(100)), '4 parts of 25 classes x 50': Array(50).fill(Array(4).fill('.a'.repeat(24)).join(' ')),
  'one part of 66 different classes x 50': Array(50).fill(MANY.map((c) => `.${c}`).join('')),
  'without the common limit: 50 x (i i i x) x 25': Array(50).fill(list('i i i x', 25)),
}
if (isMainThread) {
  const small = page('<main><h1 class="a b">1</h1><section id="s"><p lang="ru">2</p><div><p>3</p></div></section></main>')
  for (const s of ['h1', '.a.b', 'main p', 'section > p', '#s p[lang="ru"]', 'p[lang]', 'main > p', 'h1, p', 'x p', 'div p', 'section div > p', 'H1'])
    assert.equal(count(elements(small), read(s)), selectAll(s, small).length, s)
  // Names of elements ignore case, classes and identifiers do not.
  for (const [s, n] of [['H1', 1], ['MAIN > P', 0], ['Section > P', 1], ['.A', 0], ['#S', 0]]) assert.equal(count(elements(small), read(s)), n, s)
  // !important is no part of the value.
  const declared = []
  csstree.walk(csstree.parse('h1 { color: red !important; margin: 0!important; top: 1px }'), { visit: 'Declaration', enter: (d) => declared.push([csstree.generate(d.value), Boolean(d.important)]) })
  assert.deepEqual(declared, [['red', true], ['0', true], ['1px', false]])
  for (const bad of ['p:has(a)', '*', 'a + b', 'a ~ b', '', 'a >', 'a[', 'p::before']) assert.throws(() => read(bad), SyntaxError, bad)
  assert.throws(() => read('a b c d e'), RangeError)
  const one = (task, limit = 5000) => new Promise((resolve) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: task }), timer = setTimeout(() => { worker.terminate(); resolve(`over ${limit} ms`) }, limit)
    worker.on('message', (m) => { clearTimeout(timer); resolve(m) }); worker.on('error', (e) => { clearTimeout(timer); resolve(e.name) })
  })
  for (const name of Object.keys(PAGES).slice(0, 4)) {
    console.log(`${name}: ${await one({ name, how: 'parse' })}`)
    for (const selector of SELECTORS) console.log(`  ${selector}: css-select ${await one({ name, set: [selector], how: 'library' })}, one pass ${await one({ name, set: [selector], how: 'pass' })}`)
  }
  for (const [title, set] of Object.entries(SETS)) {
    console.log(title)
    for (const name of Object.keys(PAGES)) console.log(`  ${name}: ${await one({ name, set, how: 'pass' }, 12000)}`)
  }
  process.exit(0)
} else {
  const { name, how, set = [] } = workerData, started = performance.now(), root = page(PAGES[name]()), parsed = performance.now()
  const prepared = how === 'pass' ? elements(root) : null, ready = performance.now()
  let found = 0
  for (const s of set) found += how === 'pass' ? count(prepared, read(s)) : selectAll(s, root).length
  const ms = (from, to) => Math.round(to - from), now = performance.now()
  parentPort.postMessage(how === 'parse' ? `parsing ${ms(started, parsed)} ms` : how === 'pass' ? `${ms(started, now)} ms in all, search ${ms(ready, now)} (${prepared.length} elements, ${found} found)` : `${ms(parsed, now)} ms (${found})`)
}
