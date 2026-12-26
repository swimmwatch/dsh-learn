import { ipcGoOpen } from './ipc-go-open.ts'
import { IPC_OPEN_TARGETS } from './ipc-open-decision.ts'
import { ipcPythonOpen } from './ipc-python-open.ts'

// The pinned TypeScript image has a different dd banner. Observe the same exclusive VFS open.
const ipcNodeOpen = `const fs = require("node:fs")
const { O_WRONLY, O_CREAT, O_EXCL, O_NOFOLLOW } = fs.constants
const errors = new Map([
  ["EEXIST", "collision"],
  ["ENOENT", "missing"],
  ["EACCES", "permission"],
  ["EMFILE", "emfile"],
])

function attempt(path) {
  let fd
  try {
    fd = fs.openSync(path, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0o666)
  } catch (failure) {
    return errors.get(failure.code) ?? "ambiguous"
  }
  try {
    try {
      const created = fs.fstatSync(fd, { bigint: true })
      const current = fs.lstatSync(path, { bigint: true })
      // Only the private fixture runs here. Leave a changed name untouched.
      if (!current.isFile() || created.dev !== current.dev || created.ino !== current.ino) {
        return "cleanup-failed"
      }
      fs.unlinkSync(path)
    } finally {
      fs.closeSync(fd)
    }
  } catch {
    return "cleanup-failed"
  }
  return "created"
}

const path = process.argv[1]
const targets = ${JSON.stringify(Object.values(IPC_OPEN_TARGETS))}
const supported = process.platform === "linux" && process.release.name === "node" &&
  process.version === "v24.18.0" && process.argv.length === 2 && targets.includes(path) &&
  typeof O_NOFOLLOW === "number"
console.log(supported ? attempt(path) : "ambiguous")`

export const ipcOpenFallback = {
  go: ipcGoOpen,
  python: `ipc_open() { python3 -I -B -c '${ipcPythonOpen}' "$1" </dev/null 2>/dev/null || echo ambiguous; }`,
  typescript: `ipc_open() { node --input-type=commonjs -e '${ipcNodeOpen}' -- "$1" </dev/null 2>/dev/null || echo ambiguous; }`,
} as const
