import { resolve } from 'node:path'
import { findWorkspaceRoot, WorkspaceTypertGenerator, writeWorkspaceArtifacts } from '@deepseek-ai/dsh-typert-generator'

const root = findWorkspaceRoot(resolve(process.argv[2] ?? '.'))
const artifacts = new WorkspaceTypertGenerator(root).generateContributors(['host'])
if (artifacts.length !== 1 || !artifacts[0].remote) throw new Error('Exactly one Host contribution with Remote methods expected')
writeWorkspaceArtifacts(root, artifacts)
console.log(`Generated Host + Remote artifacts for ${artifacts[0].package}`)
