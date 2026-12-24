// Owned, isolated Qdrant process: start, readiness, stop, memory, disk.
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:net'
import { createRequire } from 'node:module'
const { QdrantClient } = createRequire(import.meta.url)('@qdrant/js-client-rest')
export const freePort = () => new Promise(r => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)) }) })
export const sleep = ms => new Promise(r => setTimeout(r, ms))
const live = new Set(); process.on('exit', () => { for (const p of live) p.kill('SIGKILL') })
export async function start(dir, { bin = 'bin/qdrant/qdrant', port, extra = {}, wrap } = {}) {
  mkdirSync(dir, { recursive: true, mode: 0o700 }); port ??= await freePort()
  const key = randomBytes(32).toString('hex')
  writeFileSync(`${dir}/config.yaml`, JSON.stringify({ // JSON is valid YAML
    log_level: 'INFO', telemetry_disabled: true,
    storage: { storage_path: `${dir}/storage`, snapshots_path: `${dir}/snapshots`, wal: { wal_capacity_mb: 4 }, ...extra.storage },
    service: { host: '127.0.0.1', http_port: port, grpc_port: null, enable_cors: false, api_key: key },
  }), { mode: 0o600 })
  const cmd = [process.cwd() + '/' + bin, '--config-path', `${dir}/config.yaml`, '--disable-telemetry']
  const t0 = performance.now()
  const p = wrap ? spawn(wrap[0], [...wrap.slice(1), ...cmd], { cwd: dir }) : spawn(cmd[0], cmd.slice(1), { cwd: dir, env: { PATH: process.env.PATH } })
  live.add(p); const q = { p, port, key, dir, log: '' }
  p.stdout.on('data', d => q.log += d); p.stderr.on('data', d => q.log += d); p.on('exit', (c, s) => { q.exit = [c, s]; live.delete(p) })
  for (;;) {
    if (q.exit) throw new Error('qdrant exited ' + q.exit + q.log.slice(-800))
    try { if ((await fetch(`http://127.0.0.1:${port}/readyz`)).ok) break } catch {}
    await sleep(20)
  }
  q.startMs = Math.round(performance.now() - t0)
  q.c = new QdrantClient({ url: `http://127.0.0.1:${port}`, apiKey: key, checkCompatibility: false })
  q.mem = () => { const s = readFileSync(`/proc/${p.pid}/status`, 'utf8'); const g = k => Math.round(+new RegExp(k + ':\\s+(\\d+)').exec(s)[1] / 1024); return { rss: g('VmRSS'), anon: g('RssAnon'), peak: g('VmHWM') } }
  q.stop = async (sig = 'SIGTERM') => { const t = performance.now(); p.kill(sig); while (!q.exit) await sleep(10); return { ms: Math.round(performance.now() - t), exit: q.exit } }
  return q
}
export const du = d => +execFileSync('du', ['-sk', d]).toString().split('\t')[0] / 1024
export function vecs(file, dim, to = dim) { // MRL: keep the first `to` numbers, normalise again
  const b = readFileSync(`vecs/${file}.f32`), a = new Float32Array(b.buffer, b.byteOffset, b.length / 4), out = []
  for (let i = 0; i < a.length; i += dim) { const v = Array.from(a.subarray(i, i + to)); const n = Math.hypot(...v); out.push(v.map(x => x / n)) }
  return out
}
