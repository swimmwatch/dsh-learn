// Quantised storage only appears after the optimizer builds a segment: check files and size, not just the setting.
import { start, du, vecs, sleep } from './qd.mjs'; import { rmSync, readFileSync } from 'node:fs'; import { execSync } from 'node:child_process'
const all = vecs('4b.docs', 2560), qs = vecs('4b.q', 2560), gold = JSON.parse(readFileSync('data/questions.json')).map(q => q.gold)
const C = 10, N = 1305, dir = process.cwd() + '/run/quant'
for (const [label, quant, th] of [['int8 threshold 0', { scalar: { type: 'int8', quantile: 0.99, always_ram: true } }, 0], ['none built', null, 1000], ['int8 built', { scalar: { type: 'int8', quantile: 0.99, always_ram: true } }, 1000], ['binary built', { binary: { always_ram: true } }, 1000]]) {
  rmSync(dir, { recursive: true, force: true }); const q = await start(dir)
  await q.c.createCollection('c', { vectors: { size: 2560, distance: 'Cosine', on_disk: true }, ...(quant ? { quantization_config: quant } : {}), shard_number: 1, optimizers_config: { default_segment_number: 1, indexing_threshold: th } })
  const t = performance.now()
  for (let i = 0; i < C * N; i += 100) await q.c.upsert('c', { wait: true, points: Array.from({ length: Math.min(100, C * N - i) }, (_, k) => ({ id: i + k, vector: all[(i + k) % 2000], payload: { f: i + k } })) })
  let info; for (;;) { info = await q.c.getCollection('c'); if (info.status === 'green') break; await sleep(200) } const ms = performance.now() - t; await sleep(8000); info = await q.c.getCollection('c')
  const lat = []; let hit = 0; for (let r = 0; r < 3; r++) for (let i = 0; i < 30; i++) { const t = performance.now(); const h = await q.c.query('c', { query: qs[i], limit: 60, params: { quantization: { rescore: true, oversampling: 2 } } }); lat.push(performance.now() - t); const u = [...new Set(h.points.map(p => p.id % 2000))].slice(0, 5); if (!r && u.some(x => gold[i].includes(x))) hit++ }
  lat.sort((a, b) => a - b); const files = execSync(`find ${dir}/storage/collections/c -name '*quant*' -size +10k -printf '%f %k KB; '`).toString()
  console.log(JSON.stringify({ label, points: info.points_count, indexed: info.indexed_vectors_count, segments: info.segments_count, buildMs: ms | 0, p50: +lat[45].toFixed(1), hit5: hit, mem: q.mem(), disk: du(dir) | 0, files: files.slice(0, 200) })); await q.stop()
}
rmSync(dir, { recursive: true, force: true })
