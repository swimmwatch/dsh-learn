import { CHECK_PATHS } from './container-settings.ts'

// Only the confirmed file masks from the ordinary Docker defaults are candidates.
const NULL_MASKS = '/proc/interrupts /proc/kcore /proc/keys /proc/latency_stats /proc/timer_list'
// Match stat st_dev via Linux include/linux/kdev_t.h:new_encode_dev (exact 32-bit arithmetic).
const filesystemMountDecision = `
  function backingDevice(pair, sep, major, minor) {
    if (pair !~ /^(0|[1-9][0-9]*):(0|[1-9][0-9]*)$/) return -1
    sep=index(pair, ":"); major=substr(pair, 1, sep-1)+0; minor=substr(pair, sep+1)+0
    if (major>4095 || minor>1048575) return -1
    return major*256 + minor%256 + int(minor/256)*1048576
  }
  BEGIN { area[solution]=area[output]=area["/tmp"]=1; kernel["/proc"]="proc"; kernel["/dev"]="tmpfs"
    kernel["/dev/pts"]="devpts"; kernel["/dev/mqueue"]="mqueue"
    if (nullIdentity ~ /^character special file[|]1:3[|][0-9]+[|](0|[1-9][0-9]*)$/) {
      split(nullIdentity, identity, "[|]"); nullBacking=identity[4]+0
      if (nullBacking<=4294967295) {
        n=split(masks, paths, " "); for (j=1; j<=n; j++) verified[paths[j]]=1
      }
    } }
  {
    path=$5; mode="," $6 ","; rw=index(mode, ",rw,")>0; ro=index(mode, ",ro,")>0
    for (i=7; i<=NF && $i!="-"; i++) {}
    if (i!=NF-3 || substr(path,1,1)!="/" || substr($4,1,1)!="/" || $3 !~ /^[0-9]+:[0-9]+$/ || rw==ro || seen[path]++) { incomplete=1; next }
    for (parent in area) if (index(path, parent "/")==1) incomplete=1
    type=$(i+1)
    nullMask=path in verified && backingDevice($3)==nullBacking && $4=="/null" && type=="tmpfs" && $6=="rw,nosuid"
    if (path=="/" && rw) contrary=1
    else if (path in area) { if (!rw || type!="tmpfs" || $4!="/" || used[$3]++) contrary=1 }
    else if (rw && !nullMask && (!(path in kernel) || kernel[path]!=type || $4!="/")) incomplete=1
    if (path=="/dev" && rw) dev=1
    if ((path=="/dev/pts" || path=="/dev/mqueue") && kernel[path]==type && $4=="/") interface[path]=1
  }
  END { if (!seen["/"] || (dev && (!interface["/dev/pts"] || !interface["/dev/mqueue"]))) incomplete=1
    for (path in area) if (!seen[path]) incomplete=1
    print contrary ? "contrary" : incomplete ? "unavailable" : dev ? "check-dev" : "observed" }`

// Match the exact node, not just its device class. Do not follow symlinks.
export const filesystemMountCheck = `null_identity() { LC_ALL=C stat -c '%F|%t:%T|%i|%d' -- "$1" 2>/dev/null; }
null_identity_result=$(null_identity /dev/null) || null_identity_result=
masks=
case "$null_identity_result" in
  'character special file|1:3|'*)
    for path in ${NULL_MASKS}; do
      identity=$(null_identity "$path") || continue
      [ "$identity" != "$null_identity_result" ] || masks="$masks $path"
    done ;;
esac
filesystem=$(awk -v solution='${CHECK_PATHS.solution}' -v output='${CHECK_PATHS.output}' \
  -v nullIdentity="$null_identity_result" -v masks="$masks" \
  '${filesystemMountDecision}' /proc/self/mountinfo 2>/dev/null) || filesystem=unavailable`

export const filesystemObservation = `${filesystemMountCheck}
if [ "$filesystem" = check-dev ]; then
  # A device tmpfs is not a storage area only when its visible directories cannot hold user files.
  filesystem=observed
  [ -d /dev ] && [ ! -L /dev ] && [ -r /dev ] && [ -x /dev ] && [ ! -w /dev ] || filesystem=unavailable
  for path in /dev/* /dev/.[!.]* /dev/..?*; do
    [ ! -e "$path" ] && [ ! -L "$path" ] && continue
    case "$path" in /dev/pts|/dev/mqueue) continue ;; esac
    [ -c "$path" ] || [ -L "$path" ] || { filesystem=unavailable; break; }; done; fi
if [ "$filesystem" = observed ]; then
  for path in '${CHECK_PATHS.solution}' '${CHECK_PATHS.output}' /tmp; do
    [ -d "$path" ] && [ ! -L "$path" ] && [ -w "$path" ] && [ -x "$path" ] || filesystem=contrary
  done; fi`
