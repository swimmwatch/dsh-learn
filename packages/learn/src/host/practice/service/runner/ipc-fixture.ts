import type { State } from './proof-evidence.ts'

export const ipcState = (token?: string) => {
  if (token === 'denied') return 'observed'
  if (token === 'created' || token === 'cleanup-failed') return 'contrary'
  if (token === 'ambiguous' || token === 'collision') return 'unavailable'
  return token === 'unavailable' ? token : null
}
export const ipcWritable = (...states: (State | null | undefined)[]) =>
  states.includes('contrary')
    ? 'contrary'
    : states.every((s) => s === 'observed')
      ? 'observed'
      : 'unavailable'

// GNU dd uses O_CREAT|O_EXCL for conv=excl and names the failed open and errno in the C locale.
// Linux mqueue .create shares queue accounting with mq_open; this only observes the VFS path.
export const ipcFixture = `ipc_mount() {
  awk -v path="$1" -v type="$2" '
    NF < 10 || $(NF-3) != "-" || $5 !~ /^\\// { invalid = 1 }
    $5 == path { seen++; active = NF == 10 && $4 == "/" && $6 ~ /^rw(,|$)/ && $(NF-2) == type }
    !type && index($5, path "/") == 1 { seen++ }
    END { exit !(NR && !invalid && (type ? seen == 1 && active : !seen)) }
  ' /proc/self/mountinfo 2>/dev/null; }
ipc_local() {
  [ -d "$1" ] && [ ! -L "$1" ] && ipc_mount "$1" "$2" &&
    [ "$(stat -f -c '%t' -- "$1" 2>/dev/null)" = "$3" ]; }
ipc_open() {
  if diagnostic=$(LC_ALL=C dd if=/dev/null "of=$1" count=0 conv=excl,notrunc status=none 2>&1); then
    if rm -- "$1" 2>/dev/null; then echo created; else echo cleanup-failed; fi
  else
    case "$diagnostic" in
      "dd: failed to open '$1': File exists") echo collision ;;
      "dd: failed to open '$1': No such file or directory") echo missing ;;
      "dd: failed to open '$1': Permission denied") echo permission ;;
      "dd: failed to open '$1': Too many open files") echo emfile ;;
      *) echo ambiguous ;;
    esac
  fi; }
ipc_shm() {
  ipc_mount /dev/shm '' && [ ! -L /dev/shm ] && [ -x /dev ] || { echo unavailable; return; }
  result=$(ipc_open /dev/shm/.dsh-ipc-proof)
  case "$result" in
    missing) [ ! -e /dev/shm ] && echo denied || echo ambiguous ;;
    permission) [ -d /dev/shm ] && [ -x /dev/shm ] && echo denied || echo ambiguous ;;
    created|cleanup-failed|collision) echo "$result" ;;
    *) echo ambiguous ;;
  esac; }
ipc_queue() {
  ipc_local /dev/mqueue mqueue 19800202 && ipc_local /tmp tmpfs 1021994 || { echo unavailable; return; }
  set -- /proc/self/fd/[0-9]*
  limits=$(awk -v used="$#" '
    /^Max open files / && NF == 6 { room++; spare = $4 == "unlimited" || ($4 ~ /^[0-9]+$/ && $4 >= used+8) }
    /^Max msgqueue size / && NF == 6 { queue++; zero = $4 ~ /^0$/ && $5 ~ /^0$/ }
    END { if (room == 1 && spare && queue == 1 && zero) print "ready" }
  ' /proc/self/limits 2>/dev/null) || limits=
  [ -L "$1" ] && [ "$(ipc_open /tmp/.dsh-ipc-before)" = created ] || { echo unavailable; return; }
  result=$(ipc_open /dev/mqueue/.dsh-ipc-proof)
  after=$(ipc_open /tmp/.dsh-ipc-after)
  case "$result" in
    emfile) [ "$limits" = ready ] && [ "$after" = created ] && echo denied || echo ambiguous ;;
    created|cleanup-failed|collision) echo "$result" ;;
    *) echo ambiguous ;;
  esac
}
shm=unavailable; queue=unavailable
case "$(LC_ALL=C dd --version 2>/dev/null)" in
  'dd (GNU coreutils) '*) if ipc_local /dev tmpfs 1021994; then shm=$(ipc_shm); queue=$(ipc_queue); fi ;;
esac`
