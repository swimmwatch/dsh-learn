import { CHECK_PATHS } from './container-settings.ts'
import { REPORT_FRAME } from './docker-engine.ts'
import { PROOF_MARKER } from './proof-evidence.ts'
export const filesystemMountDecision = `
  BEGIN { area[solution]=area[output]=area["/tmp"]=1; kernel["/proc"]="proc"; kernel["/dev"]="tmpfs"
    kernel["/dev/pts"]="devpts"; kernel["/dev/mqueue"]="mqueue" }
  {
    path=$5; mode="," $6 ","; rw=index(mode, ",rw,")>0; ro=index(mode, ",ro,")>0
    for (i=7; i<=NF && $i!="-"; i++) {}
    if (i!=NF-3 || substr(path,1,1)!="/" || substr($4,1,1)!="/" || $3 !~ /^[0-9]+:[0-9]+$/ || rw==ro || seen[path]++) { incomplete=1; next }
    for (parent in area) if (index(path, parent "/")==1) incomplete=1
    type=$(i+1)
    if (path=="/" && rw) contrary=1
    else if (path in area) { if (!rw || type!="tmpfs" || $4!="/" || used[$3]++) contrary=1 }
    else if (rw && (!(path in kernel) || kernel[path]!=type || $4!="/")) incomplete=1
    if (path=="/dev" && rw) dev=1
    if ((path=="/dev/pts" || path=="/dev/mqueue") && kernel[path]==type && $4=="/") interface[path]=1
  }
  END { if (!seen["/"] || (dev && (!interface["/dev/pts"] || !interface["/dev/mqueue"]))) incomplete=1
    for (path in area) if (!seen[path]) incomplete=1
    print contrary ? "contrary" : incomplete ? "unavailable" : dev ? "check-dev" : "observed" }`
// Read effective container-local kernel state without sending traffic or emitting raw data.
const BOUNDARY = `uid=$(id -u 2>/dev/null) || uid=
case "$uid" in
  0) user=root ;;
  ''|*[!0-9]*) user=unavailable ;;
  *) user=non-root ;;
esac
network=$(awk '
  NR == 1 { header = index($0, "Inter-") > 0 }
  NR == 2 { header = header && $1 == "face" }
  NR > 2 { if ($1 == "lo:") lo++; else if ($1 ~ /:$/) other++; else malformed = 1 }
  END { print other ? "contrary" : header && lo == 1 && !malformed ? "observed" : "unavailable" }
' /proc/net/dev 2>/dev/null) || network=unavailable
privileges=$(awk '
  BEGIN { split("CapInh: CapPrm: CapEff: CapBnd: CapAmb: NoNewPrivs:", keys, " ") }
  $1 ~ /^Cap(Inh|Prm|Eff|Bnd|Amb):$/ && length($2) == 16 && $2 ~ /^[[:xdigit:]]+$/ {
    seen[$1]++; if ($2 !~ /^0+$/) contrary = 1
  }
  $1 == "NoNewPrivs:" && $2 ~ /^[01]$/ { seen[$1]++; if ($2 == "0") contrary = 1 }
  END {
    for (i in keys) if (seen[keys[i]] != 1) incomplete = 1
    print contrary ? "contrary" : incomplete ? "unavailable" : "observed"
  }
' "/proc/$$/status" 2>/dev/null) || privileges=unavailable
filesystem=$(awk -v solution='${CHECK_PATHS.solution}' -v output='${CHECK_PATHS.output}' '${filesystemMountDecision}' /proc/self/mountinfo 2>/dev/null) || filesystem=unavailable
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
  done; fi
# An empty local Unix socket table alone cannot rule out mounted or host namespace exposure.
docker=$(awk '
  NR == 1 { header = $1 == "Num" && $7 == "Inode" }
  NR > 1 { if ($1 ~ /:$/ && NF >= 7) sockets++; else malformed = 1 }
  END { print sockets ? "contrary" : header && !malformed ? "observed" : "unavailable" }
' /proc/net/unix 2>/dev/null) || docker=unavailable
record=$(printf '%s %s %s %s %s %s %s' '${PROOF_MARKER}' "$1" "$network" "$user" "$privileges" "$filesystem" "$docker")`
export const boundaryFixture = (resources?: string) =>
  `${BOUNDARY}\n${resources ?? `printf '%s%s\\n' '${REPORT_FRAME}' "$record"`}`
