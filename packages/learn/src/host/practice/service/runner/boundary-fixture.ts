import { CHECK_PATHS } from './container-settings.ts'
import { REPORT_FRAME } from './docker-engine.ts'
import { PROOF_MARKER } from './proof-evidence.ts'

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
filesystem=$(awk -v solution='${CHECK_PATHS.solution}' -v output='${CHECK_PATHS.output}' '
  $5 == "/" || $5 == solution || $5 == output || $5 == "/tmp" {
    seen[$5]++
    for (i = 7; i <= NF && $i != "-"; i++) {}
    if (i >= NF) { incomplete = 1; next }
    mode = "," $6 ","
    if (!index(mode, ",rw,") && !index(mode, ",ro,")) { incomplete = 1; next }
    if ($5 == "/" ? !index(mode, ",ro,") : (!index(mode, ",rw,") || $(i+1) != "tmpfs"))
      contrary = 1
  }
  END {
    if (seen["/"] != 1 || seen[solution] != 1 || seen[output] != 1 || seen["/tmp"] != 1) incomplete = 1
    print contrary ? "contrary" : incomplete ? "unavailable" : "observed"
  }
' /proc/self/mountinfo 2>/dev/null) || filesystem=unavailable
if [ "$filesystem" = observed ]; then
  for path in '${CHECK_PATHS.solution}' '${CHECK_PATHS.output}' /tmp; do
    [ -d "$path" ] && [ -w "$path" ] || filesystem=contrary
  done
fi
# An empty local Unix socket table alone cannot rule out mounted or host namespace exposure.
docker=$(awk '
  NR == 1 { header = $1 == "Num" && $7 == "Inode" }
  NR > 1 { if ($1 ~ /:$/ && NF >= 7) sockets++; else malformed = 1 }
  END { print sockets ? "contrary" : header && !malformed ? "observed" : "unavailable" }
' /proc/net/unix 2>/dev/null) || docker=unavailable
record=$(printf '%s %s %s %s %s %s %s' '${PROOF_MARKER}' "$1" "$network" "$user" "$privileges" "$filesystem" "$docker")`
export const boundaryFixture = (resources?: string) =>
  `${BOUNDARY}\n${resources ?? `printf '%s%s\\n' '${REPORT_FRAME}' "$record"`}`
