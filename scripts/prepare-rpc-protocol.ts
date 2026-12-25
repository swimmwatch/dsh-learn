import { accessSync, copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'

const source = new URL('.', import.meta.resolve('@deepseek-ai/dsh-typert-protocol/package.json'))
const target = new URL('../packages/protocol-build-only/', import.meta.url)
const types = 'lib/types/'
const entry = `${types}index.d.ts`

accessSync(new URL(entry, source))
mkdirSync(new URL('lib/', target), { recursive: true })
// Replacing the declaration tree also removes files dropped in a newer publication.
rmSync(new URL(types, target), { recursive: true, force: true })
cpSync(new URL(types, source), new URL(types, target), { recursive: true })
copyFileSync(new URL('package.json', source), new URL('package.json', target))
writeFileSync(new URL('tsconfig.json', target), `${JSON.stringify({ files: [entry] }, null, 2)}\n`)
