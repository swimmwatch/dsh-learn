// usage: node qwen.mjs <gguf> <cpu|vk> <threads> <out|-> <n docs> [extra jobs: xquad]
// Spawns an owned llama-server on loopback, embeds, records speed and peak memory, stops it.
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync, appendFileSync, statSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const [, , gguf, be, threads, out, n, extra] = process.argv
const PORT = 18431, key = randomBytes(24).toString('hex')
const free = () => +/MemAvailable:\s+(\d+)/.exec(readFileSync('/proc/meminfo', 'utf8'))[1] / 1024
const need = statSync(gguf).size / 1e6 + 1000
if (free() - need < 3000) { console.log('NOT ENOUGH MEMORY', free() | 0, need | 0); process.exit(3) }
const t0 = performance.now()
const args = ['-m', gguf, '--host', '127.0.0.1', '--port', PORT, '--embedding', '--pooling', 'last', '-c', '8192', '-b', '2048', '-ub', '2048', '-np', process.env.NP || '4', '-t', threads, '-tb', threads, '--no-webui', ...(be === 'cpu' ? ['-ngl', '0'] : ['-ngl', '99'])]
const p = spawn(`bin/llama-${be}/llama-server`, args, { env: { ...process.env, LLAMA_API_KEY: key }, stdio: ['ignore', 'pipe', 'pipe'] })
let log = ''; p.stderr.on('data', d => log += d); p.stdout.on('data', d => log += d)
process.on('exit', () => p.kill('SIGKILL'))
const H = { 'content-type': 'application/json', authorization: `Bearer ${key}` }
for (;;) { if (p.exitCode !== null) { console.log(log.slice(-1500)); process.exit(1) } try { if ((await fetch(`http://127.0.0.1:${PORT}/health`)).ok) break } catch {} await new Promise(r => setTimeout(r, 100)) }
const loadMs = performance.now() - t0
const st = f => { const m = new RegExp(f + ':\\s+(\\d+)').exec(readFileSync(`/proc/${p.pid}/status`, 'utf8')); return Math.round(m[1] / 1024) }
async function emb(input) {
  const r = await fetch(`http://127.0.0.1:${PORT}/v1/embeddings`, { method: 'POST', headers: H, body: JSON.stringify({ input, encoding_format: 'float' }) })
  if (!r.ok) throw new Error(await r.text()); const j = await r.json(); return [j.data.sort((a, b) => a.index - b.index).map(d => d.embedding), j.usage.prompt_tokens]
}
const info = { gguf: gguf.split('/').pop(), be, threads: +threads, np: process.env.NP || '4' }
async function all(texts, file, label, B = 8) {
  const t = performance.now(); let toks = 0; const V = []
  for (let i = 0; i < texts.length; i += B) { const [v, k] = await emb(texts.slice(i, i + B)); toks += k; V.push(...v); if (i % 200 === 0) console.error(label, i, ((performance.now() - t) / 1000) | 0) }
  const sec = (performance.now() - t) / 1000
  if (V.some(v => v.some(x => !Number.isFinite(x)))) console.log('NON FINITE VECTORS')
  if (file !== '-') writeFileSync(`vecs/${file}.f32`, Buffer.from(Float32Array.from(V.flat()).buffer))
  console.log(JSON.stringify({ ...info, label, n: texts.length, dim: V[0].length, sec: +sec.toFixed(1), perSec: +(texts.length / sec).toFixed(2), tokPerSec: +(toks / sec).toFixed(0), avgTok: +(toks / texts.length).toFixed(0), loadMs: loadMs | 0, peakRssMB: st('VmHWM'), anonMB: st('RssAnon'), load1: +readFileSync('/proc/loadavg', 'utf8').split(' ')[0] }))
}
const I = 'Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:'
const Q = JSON.parse(readFileSync('data/questions.json')).map(x => I + x.q)
let docs = readFileSync('data/corpus-2k.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l).text)
docs = +n >= 1305 ? docs.slice(0, +n) : docs.slice(0, 1305).filter((_, i) => i % Math.floor(1305 / +n) === 0).slice(0, +n)
await emb(['warm up'])
const lat = []; for (const q of Q) { const t = performance.now(); await emb([q]); lat.push(performance.now() - t) } lat.sort((a, b) => a - b)
console.log(JSON.stringify({ ...info, queryMsP50: lat[15] | 0, queryMsMax: lat.at(-1) | 0 }))
if (!process.env.OFF) await all(Q, out === '-' ? '-' : out + '.q', 'questions')
if (process.env.OFF) { // one time-boxed chunk of the book, prints where to continue
  const t = performance.now(), cap = +process.env.CAP * 1000; let i = +process.env.OFF, k = 0; const from = i
  while (i < docs.length && performance.now() - t < cap) { const [v, u] = await emb(docs.slice(i, i + 8)); appendFileSync(`vecs/${out}.docs.f32`, Buffer.from(Float32Array.from(v.flat()).buffer)); i += v.length; k += u }
  console.log(JSON.stringify({ ...info, chunk: [from, i], sec: +((performance.now() - t) / 1000).toFixed(1), tok: k, tokPerSec: +(k / (performance.now() - t) * 1000).toFixed(0), peakRssMB: st('VmHWM'), anonMB: st('RssAnon'), load1: +readFileSync('/proc/loadavg', 'utf8').split(' ')[0] }))
} else await all(docs, out === '-' ? '-' : out + '.docs', 'docs')
if (extra === 'xquad') for (const l of ['ru', 'en']) { const x = JSON.parse(readFileSync(`data/xquad.${l}.json`)); await all(x.ctx, `${out}.xq-${l}-ctx`, 'xq ctx ' + l, 4); await all(x.qs.map(t => I + t.q), `${out}.xq-${l}-q`, 'xq q ' + l, 16) }
writeFileSync(`log-server-${info.gguf}-${be}.txt`, log); p.kill('SIGTERM')
