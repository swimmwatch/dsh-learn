import { start, sleep, vecs } from './qd.mjs'; import { rmSync } from 'node:fs'
const base = process.cwd() + '/run/c'; rmSync(base, { recursive: true, force: true }); rmSync(base + '2', { recursive: true, force: true })
const V = vecs('4b.docs', 2560), pts = (a, b) => V.slice(a, b).map((vector, k) => ({ id: a + k, vector }))
const conf = { vectors: { size: 2560, distance: 'Cosine' }, shard_number: 1 }
const a = await start(base); await a.c.createCollection('g', conf); await a.c.upsert('g', { wait: true, points: pts(0, 100) })
const b = await start(base + '2', { port: a.port }); await sleep(2000)
console.log('same port: child exit', b.exit, '| own key accepted', await b.c.getCollections().then(() => true, e => e.message), '|', b.log.split('\n').filter(l => /ERROR|in use|panic/i.test(l)).slice(0, 2).join(' ').slice(0, 300)); if (!b.exit) await b.stop()
const c = await start(base); await sleep(1500)
console.log('same data: child exit', c.exit, '| sees', await c.c.count('g').catch(e => e.message))
await a.c.upsert('g', { wait: true, points: pts(100, 200) }).catch(e => console.log('a write', e.message)); await c.c.upsert('g', { wait: true, points: pts(200, 300) }).catch(e => console.log('c write', e.message))
console.log('counts a, c', (await a.c.count('g')).count, (await c.c.count('g')).count); await a.stop(); await c.stop()
const d = await start(base).catch(e => { console.log('reopen fails', e.message.slice(-300)) }); if (d) { console.log('written 300 in two servers, found after reopen', (await d.c.count('g')).count); await d.stop() }
rmSync(base, { recursive: true, force: true }); rmSync(base + '2', { recursive: true, force: true })
