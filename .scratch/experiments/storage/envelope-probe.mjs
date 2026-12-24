// What a record that does not fit, a new table and a newer domain version do to a stored domain.
// Run where the packages of ../rpc are installed, see ../README.md.
import { SqliteStorageBackend } from '@deepseek-ai/dsh-storage-sqlite'
import { DomainFacility, defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
const path = mkdtempSync(tmpdir() + '/probe-') + '/t.db'
const run = async (label, spec, act) => {
  const b = new SqliteStorageBackend({ path, journalMode: 'wal' })
  const ctx = { storage: { backend: { get: () => b } }, logger: { error() {}, warn() {}, info() {} }, emit() {}, effect() {} }
  const f = new DomainFacility(ctx, { backend: 'sqlite' })
  try { const d = await f.open(spec); console.log(label, 'opened', act ? await act(d) : ''); await d.close() }
  catch (e) { console.log(label, 'REFUSED', e.code, '-', e.message.slice(0, 150), e.detail ? JSON.stringify(e.detail) : '') }
  await b.close()
}
const sql = (q, ...a) => { const db = new DatabaseSync(path); db.prepare(q).run(...a); db.close() }
const strict = z.strictObject({ title: z.string() })
const spec = (schema, version = 1, tables = ['courses']) => defineDomain({ name: 'probe', version, tables: Object.fromEntries(tables.map(t => [t, domainTable(schema)])) })
await run('strict, two good records', spec(strict), async d => { await d.table('courses').put('a', { title: 'A' }); await d.table('courses').put('b', { title: 'B' }); return d.table('courses').size })
sql('UPDATE "' + (() => { const db = new DatabaseSync(path); const n = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE '%courses%'").get().name; db.close(); return n })() + '" SET value = ? WHERE key = ?', '{"title":7}', 'b')
await run('strict, one bad record', spec(strict))
await run('z.unknown, one bad record', spec(z.unknown()), async d => JSON.stringify([...d.table('courses').entries()]))
await run('z.unknown, a new table, same version', spec(z.unknown(), 1, ['courses', 'extra']), async d => d.table('extra').size)
await run('older plugin without the new table', spec(z.unknown()), async d => d.table('courses').size)
await run('newer domain version writes', defineDomain({ ...spec(z.unknown(), 2), compatibleVersions: [1] }), async d => d.table('courses').put('c', { v: 2 }))
await run('older plugin after that', spec(z.unknown(), 1))
await run('version 2 again', spec(z.unknown(), 2))
const name = (() => { const db = new DatabaseSync(path); const n = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE '%courses%'").get().name; db.close(); return n })()
sql(`UPDATE "${name}" SET value = ? WHERE key = ?`, '{"title":', 'b')
await run('z.unknown, unparsable JSON in one row', spec(z.unknown(), 2))
