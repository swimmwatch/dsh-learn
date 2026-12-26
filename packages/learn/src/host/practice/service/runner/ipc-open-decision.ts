export const IPC_OPEN_TARGETS = {
  shm: '/dev/shm/.dsh-ipc-proof',
  queue: '/dev/mqueue/.dsh-ipc-proof',
  before: '/tmp/.dsh-ipc-before',
  after: '/tmp/.dsh-ipc-after',
} as const

// Only a successful exclusive create authorizes removal of this exact object.
export const ipcOpenDecision = `ipc_open() {
  if diagnostic=$(ipc_create "$1"); then
    if ipc_remove "$1"; then echo created; else echo cleanup-failed; fi
  else
    case "$diagnostic" in
      "dd: failed to open '$1': File exists") echo collision ;;
      "dd: failed to open '$1': No such file or directory") echo missing ;;
      "dd: failed to open '$1': Permission denied") echo permission ;;
      "dd: failed to open '$1': Too many open files") echo emfile ;;
      *) echo ambiguous ;;
    esac
  fi; }`
