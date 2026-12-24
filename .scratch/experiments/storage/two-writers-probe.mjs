// Two backends on one database file: when the file appears, and what the second writer does.
// Run where the packages of ../rpc are installed, see ../README.md.
import { SqliteStorageBackend } from '@deepseek-ai/dsh-storage-sqlite'
import { DomainFacility, defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import { z } from 'zod'
import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
const path = mkdtempSync(tmpdir() + '/probe-') + '/t.db'
const backend = () => new SqliteStorageBackend({ path, journalMode: 'wal' })
const open = b => new DomainFacility({ storage: { backend: { get: () => b } }, logger: { error() {} }, emit() {}, effect() {} }, { backend: 'sqlite' })
  .open(defineDomain({ name: 'probe', version: 1, tables: { courses: domainTable(z.unknown()) } }))
const b1 = backend(); await new Promise(r => setTimeout(r, 200)); console.log('file exists after the constructor alone:', existsSync(path))
const d1 = await open(b1), b2 = backend(), d2 = await open(b2)
await d1.table('courses').put('a', 'first'); console.log('second sees:', d2.table('courses').get('a'))
await d2.table('courses').put('a', 'second'); console.log('first still sees:', d1.table('courses').get('a'))
await d1.close(); await b1.close(); await d2.close(); await b2.close()
const b3 = backend(), d3 = await open(b3); console.log('on disk:', d3.table('courses').get('a')); await d3.close(); await b3.close()
