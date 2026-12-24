// After the second server refuses to start on the same data, does the first one stay healthy?
import { start, vecs } from './qd.mjs'; import { rmSync } from 'node:fs'
const base = process.cwd() + '/run/c'; rmSync(base, { recursive: true, force: true }); const V = vecs('4b.docs', 2560), pts = (a, b) => V.slice(a, b).map((vector, k) => ({ id: a + k, vector }))
const a = await start(base); await a.c.createCollection('g', { vectors: { size: 2560, distance: 'Cosine' }, shard_number: 1 }); await a.c.upsert('g', { wait: true, points: pts(0, 100) })
console.log('second on same data:', await start(base).then(() => 'STARTED', e => e.message.match(/Wal error.*/)?.[0] ?? 'failed'))
await a.c.upsert('g', { wait: true, points: pts(100, 300) }); console.log('first still writes, count', (await a.c.count('g')).count); await a.stop()
const d = await start(base); console.log('after reopen', (await d.c.count('g')).count); await d.stop(); rmSync(base, { recursive: true, force: true })
