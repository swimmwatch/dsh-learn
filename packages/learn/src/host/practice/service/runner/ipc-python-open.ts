import { IPC_OPEN_TARGETS } from './ipc-open-decision.ts'

// The pinned Python image has BusyBox dd. Keep the same exclusive VFS open, not mq_open.
export const ipcPythonOpen = `import errno
import os
import stat
import sys

# Match only the open errors classified by the GNU branch.
errors = {
    errno.EEXIST: "collision",
    errno.ENOENT: "missing",
    errno.EACCES: "permission",
    errno.EMFILE: "emfile",
}

def attempt(path):
    try:
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o666)
    except OSError as failure:
        return errors.get(failure.errno, "ambiguous")
    try:
        try:
            created = os.fstat(fd)
            current = os.stat(path, follow_symlinks=False)
            # The private check runs only this fixture. Do not remove a changed name.
            if not stat.S_ISREG(current.st_mode) or (
                (created.st_dev, created.st_ino) != (current.st_dev, current.st_ino)
            ):
                return "cleanup-failed"
            os.unlink(path)
        finally:
            os.close(fd)
    except OSError:
        return "cleanup-failed"
    return "created"

if (sys.platform == "linux" and sys.implementation.name == "cpython"
    and sys.version_info[:3] == (3, 13, 15) and len(sys.argv) == 2
    and sys.argv[1] in (${Object.values(IPC_OPEN_TARGETS)
      .map((path) => JSON.stringify(path))
      .join(', ')})):
    print(attempt(sys.argv[1]))
else:
    print("ambiguous")`
