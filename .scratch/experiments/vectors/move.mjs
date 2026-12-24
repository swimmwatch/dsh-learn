// Transfer of vectors 1.19.2 -> 1.21.0 through the API into a new directory; full exact comparison of ranking before and after.
import { start, vecs } from './qd.mjs'; import { rmSync } from 'node:fs'
const A = process.cwd() + '/run/m1', B = process.cwd() + '/run/m2'; for (const d of [A, B]) rmSync(d, { recursive: true, force: true })
const V = vecs('4b.docs', 2560).slice(0, 1305), Q = vecs('4b.q', 2560), conf = { vectors: { size: 2560, distance: 'Cosine', on_disk: true }, shard_number: 1, optimizers_config: { default_segment_number: 1, indexing_threshold: 0 }, hnsw_config: { m: 0 } }
const top = async q => JSON.stringify(await Promise.all(Q.map(async v => (await q.c.query('g', { query: v, limit: 5, params: { exact: true } })).points.map(p => p.id))))
const a = await start(A, { bin: 'bin/q119/qdrant' }); await a.c.createCollection('g', conf); for (let i = 0; i < V.length; i += 100) await a.c.upsert('g', { wait: true, points: V.slice(i, i + 100).map((vector, k) => ({ id: i + k, vector, payload: { fragmentIndex: i + k } })) })
const before = await top(a), t = performance.now(), b = await start(B); await b.c.createCollection('g', conf); let off, n = 0
do { const s = await a.c.scroll('g', { limit: 200, with_vector: true, with_payload: true, offset: off }); await b.c.upsert('g', { wait: true, points: s.points.map(({ id, vector, payload }) => ({ id, vector, payload })) }); n += s.points.length; off = s.next_page_offset } while (off != null)
console.log('moved', n, 'in', Math.round(performance.now() - t), 'ms incl. start; same top-5 for 30 questions:', before === await top(b)); await a.stop(); await b.stop(); for (const d of [A, B]) rmSync(d, { recursive: true, force: true })
