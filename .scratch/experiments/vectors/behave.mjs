import { start, du, vecs, sleep, freePort } from './qd.mjs'; import { rmSync, statSync } from 'node:fs'; import { execSync, spawn } from 'node:child_process'
const sh = c => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim() } catch (e) { return 'ERR ' + (e.stdout + e.stderr).trim().slice(0, 300) } }
const log = (k, v) => console.log(k.padEnd(34), typeof v === 'string' ? v : JSON.stringify(v))
const V = vecs('4b.docs', 2560), base = process.cwd() + '/run/b'; rmSync(base, { recursive: true, force: true })
const conf = { vectors: { size: 2560, distance: 'Cosine', on_disk: true }, shard_number: 1, optimizers_config: { default_segment_number: 1, indexing_threshold: 0 }, hnsw_config: { m: 0 } }
const pts = (a, b) => V.slice(a, b).map((vector, k) => ({ id: a + k, vector, payload: { f: a + k } }))
// 1. safety
let q = await start(base); const u = `http://127.0.0.1:${q.port}`
log('listening sockets', sh(`ss -ltnp | grep pid=${q.p.pid} | awk '{print $4}'`).replace(/\n/g, ' '))
const code = async (p, h = {}) => (await fetch(u + p, { headers: h })).status
log('no key /collections', await code('/collections')); log('bad key', await code('/collections', { 'api-key': 'x' })); log('good key', await code('/collections', { 'api-key': q.key }))
for (const p of ['/healthz', '/readyz', '/livez', '/', '/metrics', '/telemetry', '/dashboard']) log('no key ' + p, await code(p))
log('config mode / dir mode', [(statSync(base + '/config.yaml').mode & 0o777).toString(8), (statSync(base).mode & 0o777).toString(8)])
log('key visible in process args', sh(`tr '\\0' ' ' < /proc/${q.p.pid}/cmdline`).includes(q.key))
const o = await (await fetch(u + '/')).json(); log('version', o.version)
// 2. port taken; same data directory twice
const s2 = await start(base + '2', { port: q.port }).then(x => (x.stop(), 'STARTED'), e => e.message.replace(/\s+/g, ' ').slice(-260)); log('second server, same port', s2)
const s3 = await start(base, {}).then(async x => { await x.stop(); return 'STARTED on the same data directory' }, e => e.message.replace(/\s+/g, ' ').slice(-260)); log('second server, same data', s3)
await q.stop('SIGKILL'); rmSync(base, { recursive: true, force: true })
// 3. SIGKILL in the middle of building, 3 rounds
for (let r = 0; r < 3; r++) {
  rmSync(base, { recursive: true, force: true }); q = await start(base); await q.c.createCollection('g1', conf); let acked = 0
  const w = (async () => { try { for (let i = 0; i < 1300; i += 50) { await q.c.upsert('g1', { wait: true, points: pts(i, i + 50) }); acked = i + 50 } } catch {} })()
  await sleep(250 + r * 250); q.p.kill('SIGKILL'); await w; const q2 = await start(base); const n = (await q2.c.count('g1', { exact: true })).count
  const got = []; let off; do { const s = await q2.c.scroll('g1', { limit: 500, with_vector: true, offset: off }); got.push(...s.points); off = s.next_page_offset } while (off != null)
  const bad = got.filter(p => p.vector.length !== 2560 || Math.abs(p.vector[0] - V[p.id][0]) > 1e-5 || p.payload.f !== p.id).length
  for (let i = 0; i < 1300; i += 100) await q2.c.upsert('g1', { wait: true, points: pts(i, i + 100) })
  log(`killed round ${r + 1}`, { acked, foundAfterRestart: n, lostAcked: Math.max(0, acked - n), corrupted: bad, restartMs: q2.startMs, afterRepeat: (await q2.c.count('g1', { exact: true })).count }); await q2.stop()
}
// 4. server not running
q = await start(base); await q.stop(); let t = performance.now(); log('server down', await q.c.count('g1').then(() => 'OK?', e => `${e.name}: ${e.message} / ${e.cause?.code ?? e.cause?.cause?.code} in ${Math.round(performance.now() - t)} ms`))
// 5. versions: 1.20 -> 1.21, back to 1.20, 1.19 -> 1.21
for (const [a, b] of [['q120', 'qdrant'], ['qdrant', 'q120'], ['q119', 'qdrant']]) {
  rmSync(base, { recursive: true, force: true }); q = await start(base, { bin: `bin/${a}/qdrant` }); await q.c.createCollection('g1', conf); for (let i = 0; i < 1300; i += 100) await q.c.upsert('g1', { wait: true, points: pts(i, i + 100) }); await q.stop()
  log(`data ${a} opened by ${b}`, await start(base, { bin: `bin/${b}/qdrant` }).then(async x => { const n = (await x.c.count('g1', { exact: true })).count; const h = await x.c.query('g1', { query: V[7], limit: 1 }); await x.stop(); return `count ${n}, nearest to #7 is #${h.points[0].id}` }, e => e.message.replace(/\s+/g, ' ').slice(-300)))
}
rmSync(base, { recursive: true, force: true }); rmSync(base + '2', { recursive: true, force: true })
// 6. damaged data directory
q = await start(base); await q.c.createCollection('g1', conf); await q.c.upsert('g1', { wait: true, points: pts(0, 100) }); await q.stop(); sh(`echo broken > ${base}/storage/collections/g1/config.json`)
log('damaged collection file', await start(base).then(async x => { const r = await x.c.getCollections().then(c => 'started, collections ' + JSON.stringify(c.collections), e => e.message); await x.stop(); return r }, e => 'does not start: ' + e.message.replace(/\s+/g, ' ').slice(-250)))
rmSync(base, { recursive: true, force: true })
