// usage: node bench.mjs <layout: per|shared> <courses> <dim> <mode: float32|float16|int8|bq> [index: exact|hnsw]
import { start, du, vecs, sleep } from './qd.mjs'
import { rmSync, existsSync, readFileSync } from 'node:fs'
const [, , layout, C, dim, mode, index = 'exact'] = process.argv; const N = 1305, D = +dim
const src = existsSync('vecs/4b13k.docs.f32') ? '4b13k.docs' : '4b.docs'
const all = vecs(src, 2560, D), qs = vecs('4b.q', 2560, D)
const gold = JSON.parse(readFileSync('data/questions.json')).map(q => q.gold)
const dir = `${process.cwd()}/run/bench`; rmSync(dir, { recursive: true, force: true })
const q = await start(dir); const idle = q.mem(), idleDisk = du(dir)
const conf = {
  vectors: { size: D, distance: 'Cosine', ...(mode === 'float16' ? { datatype: 'float16' } : {}), on_disk: true },
  ...(mode === 'int8' ? { quantization_config: { scalar: { type: 'int8', quantile: 0.99, always_ram: true } } } : {}),
  ...(mode === 'bq' ? { quantization_config: { binary: { always_ram: true } } } : {}),
  shard_number: 1, on_disk_payload: true,
  optimizers_config: { default_segment_number: 1, ...(index === 'exact' ? { indexing_threshold: 0 } : { indexing_threshold: 5000 }) },
  hnsw_config: layout === 'shared' ? { m: 0, payload_m: index === 'exact' ? 0 : 16 } : { m: index === 'exact' ? 0 : 16 },
}
const name = c => layout === 'per' ? `course_${c}` : 'all'
const pid = i => `00000000-0000-4000-8000-${i.toString(16).padStart(12, '0')}`
async function mk(n) { await q.c.createCollection(n, conf); if (layout === 'shared') await q.c.createPayloadIndex(n, { field_name: 'courseId', field_schema: { type: 'keyword', is_tenant: true }, wait: true }); await q.c.createPayloadIndex(n, { field_name: 'version', field_schema: 'keyword', wait: true }) }
let t = performance.now(); if (layout === 'shared') await mk('all')
for (let c = 0; c < +C; c++) {
  if (layout === 'per') await mk(name(c))
  for (let i = 0; i < N; i += 100) await q.c.upsert(name(c), { wait: true, points: Array.from({ length: Math.min(100, N - i) }, (_, k) => ({ id: pid(c * N + i + k), vector: all[(c * N + i + k) % all.length], payload: { ...(layout === 'shared' ? { courseId: `c${c}` } : {}), version: `m${(i + k) % 5}/1`, resultNumber: 1, fragmentIndex: i + k, part: 0 } })) })
}
const buildMs = performance.now() - t
for (let i = 0; i < 600; i++) { const s = await Promise.all([...new Set(Array.from({ length: +C }, (_, c) => name(c)))].map(n => q.c.getCollection(n))); if (s.every(x => x.status === 'green')) break; await sleep(100) }
const greenMs = performance.now() - t; await sleep(6000)
const versions = [0, 1, 2, 3, 4].map(m => `m${m}/1`)
const ask = (c, v) => q.c.query(name(c), { query: v, limit: 5, with_payload: true, params: index === 'exact' ? { exact: mode === 'float32' || mode === 'float16', ...(mode === 'int8' || mode === 'bq' ? { quantization: { rescore: true, oversampling: 3 } } : {}) } : {}, filter: { must: [...(layout === 'shared' ? [{ key: 'courseId', match: { value: `c${c}` } }] : []), { key: 'version', match: { any: versions } }] } })
const lat = []; let hit = 0
for (let r = 0; r < 5; r++) for (let i = 0; i < qs.length; i++) { const t = performance.now(); const h = await ask(0, qs[i]); lat.push(performance.now() - t); if (!r && h.points.some(p => gold[i].includes(p.payload.fragmentIndex))) hit++ }
lat.sort((a, b) => a - b); const mem = q.mem(), disk = du(dir)
t = performance.now(); if (layout === 'per') await q.c.deleteCollection(name(0)); else await q.c.delete('all', { wait: true, filter: { must: [{ key: 'courseId', match: { value: 'c0' } }] } })
const delMs = performance.now() - t; await sleep(7000); const diskAfter = du(dir)
let left = 0; if (layout === 'shared') left = (await ask(0, qs[0])).points.length
const st = await q.stop(); const q2 = await start(dir); const restart = q2.startMs, memR = q2.mem(); await q2.stop()
console.log(JSON.stringify({ layout, courses: +C, dim: D, mode, index, src, startMs: q.startMs, idleRss: idle.rss, idleDisk: +idleDisk.toFixed(1), buildMs: buildMs | 0, greenMs: greenMs | 0, p50: +lat[75].toFixed(1), p95: +lat[142].toFixed(1), hit5: `${hit}/30`, rss: mem.rss, anon: mem.anon, diskMB: +disk.toFixed(1), delMs: delMs | 0, diskAfterDel: +diskAfter.toFixed(1), left, stopMs: st.ms, restartMs: restart, rssAfterRestart: memR.rss }))
rmSync(dir, { recursive: true, force: true })
