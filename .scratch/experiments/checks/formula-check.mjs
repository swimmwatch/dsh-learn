// Check of the proposed equivalence rule for formulas (docs/contracts/entities/server-only.md, FormulaKey).
// Run: node formula-check.mjs
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const FUNCTIONS = { sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log: (x, base) => (base === undefined ? Math.log(x) : Math.log(x) / Math.log(base)), sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan }
const CONSTANTS = { pi: Math.PI, e: Math.E }
const POINTS = 40, NEEDED = 30, MORE_POINTS = 1000, SAME = 1e-9, OTHER = 1e-6, ROUNDING = 1e-12

export function parse(text, variables, functions) {
  const tokens = text.replaceAll('−', '-').match(/\s*(?:\d+(?:\.\d+)?|[A-Za-z]\w*|\*\*|[-+*/^(),])|\s*\S/g)?.map((t) => t.trim()).filter(Boolean) ?? []
  let at = 0
  const fail = () => { throw new SyntaxError(`token ${at + 1}`) }
  const take = (...options) => (options.includes(tokens[at]) ? tokens[at++] : null)
  const sum = () => { let left = product(), op; while ((op = take('+', '-'))) left = [op, left, product()]; return left }
  const product = () => { let left = unary(), op; while ((op = take('*', '/'))) left = [op, left, unary()]; return left }
  const unary = () => (take('-') ? ['neg', unary()] : take('+') ? unary() : power())
  const power = () => { const base = atom(); return take('^', '**') ? ['^', base, unary()] : base }
  const atom = () => {
    const token = tokens[at++]
    if (token === '(') { const inner = sum(); if (!take(')')) fail(); return inner }
    if (/^\d/.test(token ?? '')) return Number(token)
    if (variables.includes(token)) return token
    if (Object.hasOwn(CONSTANTS, token)) return CONSTANTS[token]
    if (functions.includes(token) && Object.hasOwn(FUNCTIONS, token) && take('(')) { const inner = [sum()]; if (token === 'log' && take(',')) inner.push(sum()); if (!take(')')) fail(); return [token, ...inner] }
    return fail()
  }
  const tree = sum()
  return at === tokens.length ? tree : fail()
}

// Value and the largest intermediate value: rounding errors are proportional to it.
function evaluate(node, values) {
  if (typeof node === 'number') return [node, Math.abs(node)]
  if (typeof node === 'string') return [values[node], Math.abs(values[node])]
  const [op, ...rest] = node, parts = rest.map((n) => evaluate(n, values)), [a, b] = parts.map((p) => p[0])
  const value = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '/' ? a / b : op === '^' ? a ** b : op === 'neg' ? -a : FUNCTIONS[op](a, b)
  return [value, Math.max(Math.abs(value), ...parts.map((p) => p[1]))]
}

function random(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// The points follow from the key, the ranges and the values of the variant, never from an identifier:
// the check of a step and every submission meet the same points.
export function points(key, ranges, values, count = POINTS) {
  const next = random(createHash('sha256').update(JSON.stringify([key, ranges, values])).digest().readInt32LE(0))
  return Array.from({ length: count }, () => ({ ...values, ...Object.fromEntries(Object.entries(ranges).map(([name, [min, max]]) => [name, min + (max - min) * next()])) }))
}

export function compare(key, answer, places) {
  // The key first, at every point: a key without a value is a mistake of the check, whatever the answer is.
  if (places.some((values) => !Number.isFinite(evaluate(key, values)[0]))) return 'undecided'
  let same = 0
  for (const values of places) {
    const [k, ks] = evaluate(key, values), [a, as] = evaluate(answer, values)
    if (!Number.isFinite(a)) return 'different'
    const gap = Math.abs(k - a), size = Math.max(Math.abs(k), Math.abs(a))
    if (gap <= SAME * size) same++
    else if (gap > OTHER * size && gap > ROUNDING * Math.max(ks, as)) return 'different'
  }
  return same >= NEEDED ? 'equivalent' : 'undecided'
}

// Before a step is ready: the key has a value at its 40 points and at 1,000 further ones, and equals itself.
export function keyIsUsable(key, ranges, values = {}, functions = Object.keys(FUNCTIONS)) {
  const tree = parse(key, [...Object.keys(ranges), ...Object.keys(values)], functions)
  const places = points(key, ranges, values, POINTS + MORE_POINTS)
  return places.every((place) => Number.isFinite(evaluate(tree, place)[0])) && compare(tree, tree, places.slice(0, POINTS)) === 'equivalent'
}

// A calculated number is given with 12 significant digits. It does not fit when rounding changes it by more than 1e-14 of its size.
export function calculated(expression, values, functions = Object.keys(FUNCTIONS)) {
  const [value] = evaluate(parse(expression, Object.keys(values), functions), values)
  const rounded = Number(value.toPrecision(12))
  return { value: rounded, fits: Number.isFinite(value) && Math.abs(value - rounded) <= 1e-14 * Math.abs(value) }
}

const all = Object.keys(FUNCTIONS), r = { a: [-10, 10], b: [-10, 10], x: [1, 10], m: [1, 100], n: [1, 100] }
const outcome = (key, answer, ranges = r, values = {}) => { const names = [...Object.keys(ranges), ...Object.keys(values)]; return compare(parse(key, names, all), parse(answer, names, all), points(key, ranges, values)) }
const check = (key, answer, expected, ranges, values) => assert.equal(outcome(key, answer, ranges, values), expected, `${key} ~ ${answer}`)
check('(a+b)^2', 'a^2+2*a*b+b^2', 'equivalent')
check('(a+b)^2', 'a^2+b^2', 'different')
check('sqrt(x^2)', 'x', 'equivalent')
check('sqrt(a^2)', 'a', 'different')
check('1', 'sin(x)^2+cos(x)^2', 'equivalent')
check('sin(2*x)', '2*sin(x)*cos(x)', 'equivalent')
check('ln(x)', 'log(x, 10)', 'different')
check('ln(x)', 'log(x)', 'equivalent')
check('log(x, 10)', 'ln(x)/ln(10)', 'equivalent')
check('x^3', 'x**3', 'equivalent')
check('ln(x^2)/2', 'ln(x)', 'different', { x: [-5, 5] })
check('0.00000000006674*m*n/x^2', '0.00000000006674*n*m/(x*x)', 'equivalent')
check('0.00000000006674*m*n/x^2', '0.00000000006674*m*n/x', 'different')
check('(x^2-1)/(x-1)', 'x+1', 'equivalent')
check('exp(x)', 'e^x', 'equivalent')
check('-x^2', '-(x^2)', 'equivalent')
check('-x^2', '(-x)^2', 'different')
check('2^-x', '1/2^x', 'equivalent')
check('x', 'x+0.0000005*x', 'undecided')
check('2*-x', '-2*x', 'equivalent')
check('+x', 'x', 'equivalent')
check('k*x+2', '2+x*k', 'equivalent', { x: [1, 10] }, { k: 7 })
check('k*x+2', '7*x+2', 'equivalent', { x: [1, 10] }, { k: 7 })
check('k*x+2', '4*x+2', 'different', { x: [1, 10] }, { k: 7 })
// A key without a value at a point never makes an answer wrong. Preparation refuses such a key.
assert.equal(keyIsUsable('sqrt(x)', { x: [-0.1, 10] }), false)
assert.equal(keyIsUsable('sqrt(x)', { x: [0, 10] }), true)
assert.equal(keyIsUsable('1/(x-a)', { x: [1, 10] }, { a: 20 }), true)
check('sqrt(x)', 'sqrt(x)', 'undecided', { x: [-10, 10] })
for (let max = 1; max <= 500; max++) check('sqrt(x)', 'x+100', 'undecided', { x: [-10, max / 50] })
// Zero only up to rounding: right or undecided, never wrong, whatever the points are.
for (let max = 2; max < 2000; max++) assert.notEqual(outcome('0', 'sin(x)^2+cos(x)^2-1', { x: [1, max] }), 'different')
// The same input gives the same points, another value of the variant gives others.
assert.deepEqual(points('k*x', { x: [0, 1] }, { k: 7 }), points('k*x', { x: [0, 1] }, { k: 7 }))
assert.notDeepEqual(points('k*x', { x: [0, 1] }, { k: 7 }), points('k*x', { x: [0, 1] }, { k: 4 }))
// Calculated numbers.
assert.deepEqual(calculated('a+2', { a: 7 }), { value: 9, fits: true })
for (const [text, fits] of [['0.1+0.2', true], ['1/8', true], ['123456789012', true], ['a/3', false], ['sqrt(2)', false]]) assert.equal(calculated(text, { a: 7 }).fits, fits, text)
for (const bad of ['a^2+', '2x', '0,5', 'sin(a, b)', 'log(a, )', 'y+1', 'sin x', 'min(a)', '(a', 'a)', '', '1e5', 'constructor(a)']) assert.throws(() => parse(bad, ['a', 'b', 'x'], all), SyntaxError, bad)
assert.throws(() => parse('sin(x)', ['x'], ['cos']), SyntaxError)
for (let max = 1; max <= 500; max++) {
  check('(a+b)^2', 'a^2+2*a*b+b^2', 'equivalent', { a: [-max, 10], b: [-10, max] })
  check('tan(x)', 'sin(x)/cos(x)', 'equivalent', { x: [-max, 10] })
}
console.log('formula rule: all cases passed')
