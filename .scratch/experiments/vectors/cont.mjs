import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { randomBytes } from 'node:crypto'; import { vecs, sleep } from './qd.mjs'
const { QdrantClient } = createRequire(import.meta.url)('@qdrant/js-client-rest'); const sh = c => execSync(c).toString().trim(), V = vecs('4b.docs', 2560)
async function run(label, store) {
  const n = 'dsh-learn-spike-' + randomBytes(3).toString('hex'), key = randomBytes(32).toString('hex'); const t = performance.now()
  process.env.QDRANT__SERVICE__API_KEY = key
  sh(`docker run -d --name ${n} --label dsh-learn-spike=1 -p 127.0.0.1::6333 ${store} --cap-drop ALL --security-opt no-new-privileges -e QDRANT__SERVICE__API_KEY -e QDRANT__TELEMETRY_DISABLED=true -e QDRANT__STORAGE__WAL__WAL_CAPACITY_MB=4 qdrant/qdrant:v1.21.0-unprivileged`)
  const port = sh(`docker port ${n} 6333`).split(':').pop(); const c = new QdrantClient({ url: `http://127.0.0.1:${port}`, apiKey: key, checkCompatibility: false })
  try {
    for (let i = 0; ; i++) { try { await c.getCollections(); break } catch { if (i > 200) { console.log(sh(`docker logs ${n} 2>&1 | tail -5`)); throw new Error('no start') } await sleep(50) } }
    console.log(label, 'ready in', Math.round(performance.now() - t), 'ms, idle', sh(`docker stats --no-stream --format '{{.MemUsage}}' ${n}`), sh(`docker port ${n}`))
    await c.createCollection('g', { vectors: { size: 2560, distance: 'Cosine', on_disk: true }, shard_number: 1, optimizers_config: { default_segment_number: 1, indexing_threshold: 0 } })
    let ok = 0; try { for (let i = 0; i < 6000; i += 100) { await c.upsert('g', { wait: true, points: Array.from({ length: 100 }, (_, k) => ({ id: i + k, vector: V[(i + k) % 2000] })) }); ok = i + 100 } console.log(label, 'wrote', ok) } catch (e) { console.log(label, 'write failed after', ok, '|', e.status, JSON.stringify(e.data ?? e.message).slice(0, 300)) }
    const L = []; for (let i = 0; i < 30; i++) { const t = performance.now(); await c.query('g', { query: V[i], limit: 5 }).catch(e => L.err = e.message); L.push(performance.now() - t) } L.sort((a, b) => a - b); console.log(label, 'query p50', L[15].toFixed(1), 'err', L.err, 'count', (await c.count('g').catch(e => ({ count: e.message }))).count, 'state', sh(`docker inspect -f '{{.State.Status}}' ${n}`), sh(`docker stats --no-stream --format '{{.MemUsage}}' ${n}`))
    if (ok < 6000) { console.log('drop collection:', await c.deleteCollection('g').catch(e => e.message)); await sleep(500); console.log('new collection after drop:', await c.createCollection('h', { vectors: { size: 2560, distance: 'Cosine' }, shard_number: 1 }).catch(e => e.message)) }
  } finally { const t = performance.now(); sh(`docker stop ${n}`); console.log(label, 'stop', Math.round(performance.now() - t), 'ms'); sh(`docker rm -v ${n}`) }
}
await run('volume', '-v dsh-learn-spike-vol:/qdrant/storage'); await run('full disk 48 MB', '--tmpfs /qdrant/storage:size=48m,uid=1000,gid=1000,mode=0700')
