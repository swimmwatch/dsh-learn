import { REPORT_FRAME } from './docker-engine.ts'
import { filesystemObservation } from './filesystem-observation.ts'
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
${filesystemObservation}
# An empty local Unix socket table alone cannot rule out mounted or host namespace exposure.
docker=$(awk '
  NR == 1 { header = $1 == "Num" && $7 == "Inode" }
  NR > 1 { if ($1 ~ /:$/ && NF >= 7) sockets++; else malformed = 1 }
  END { print sockets ? "contrary" : header && !malformed ? "observed" : "unavailable" }
' /proc/net/unix 2>/dev/null) || docker=unavailable
record=$(printf '%s %s %s %s %s %s %s' '${PROOF_MARKER}' "$1" "$network" "$user" "$privileges" "$filesystem" "$docker")`
export const boundaryFixture = (resources?: string) =>
  `${BOUNDARY}\n${resources ?? `printf '%s%s\\n' '${REPORT_FRAME}' "$record"`}`
