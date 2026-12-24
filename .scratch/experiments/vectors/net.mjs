import { start, sleep } from './qd.mjs'; import { rmSync } from 'node:fs'
const d = process.cwd() + '/run/net'; rmSync(d, { recursive: true, force: true })
const q = await start(d, { wrap: ['strace', '-f', '-e', 'trace=connect,sendto', '-o', process.cwd() + '/run/strace.txt'] }); await q.c.getCollections(); await sleep(70000); process.kill(q.p.pid, 'SIGTERM'); await sleep(1500); rmSync(d, { recursive: true, force: true }); process.exit()
