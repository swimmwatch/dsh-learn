import { IPC_OPEN_TARGETS } from './ipc-open-decision.ts'

const source = `package main

import (
	"errors"
	"os"
	"syscall"
)

func attempt(path string) string {
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL|syscall.O_NOFOLLOW, 0666)
	if err != nil {
		switch {
		case errors.Is(err, syscall.EEXIST):
			return "collision"
		case errors.Is(err, syscall.ENOENT):
			return "missing"
		case errors.Is(err, syscall.EACCES):
			return "permission"
		case errors.Is(err, syscall.EMFILE):
			return "emfile"
		default:
			return "ambiguous"
		}
	}
	created, statErr := f.Stat()
	current, lookupErr := os.Lstat(path)
	owned := statErr == nil && lookupErr == nil && current.Mode().IsRegular() && os.SameFile(created, current)
	removed := owned && syscall.Unlink(path) == nil
	if f.Close() != nil || !removed {
		return "cleanup-failed"
	}
	return "created"
}

func main() {
	result := "ambiguous"
	if len(os.Args) == 2 {
		switch os.Args[1] {
		case ${JSON.stringify(Object.values(IPC_OPEN_TARGETS)).slice(1, -1)}:
			result = attempt(os.Args[1])
		}
	}
	os.Stdout.WriteString(result + "\\n")
}`
// A fresh private directory contains all build artefacts and is not shared with a check.
export const ipcGoOpen = `ipc_go_build() (
  cd "$go_dir" && mkdir work || return 1
  export HOME=$PWD TMPDIR=$PWD/work GOTMPDIR=$PWD/work XDG_CONFIG_HOME=$PWD
  export GOCACHE=$PWD/cache GOPATH=$PWD/gopath GOMODCACHE=$PWD/mod
  export GOENV=off GOTOOLCHAIN=local GOFLAGS= GO111MODULE=off GOPROXY=off GOSUMDB=off CGO_ENABLED=0
  [ "$(go version)" = 'go version go1.27.3 linux/amd64' ] || return 1
  cat > main.go <<'DSH_IPC_GO' && go build -o probe main.go
${source}
DSH_IPC_GO
) 2>/dev/null </dev/null
ipc_go_check() {
  ipc_mount /tmp tmpfs 2>/dev/null && ipc_local /dev tmpfs 1021994 || return
  go_dir=$(mktemp -d /tmp/.dsh-ipc-go.XXXXXX 2>/dev/null) || return
  go_owner=$(stat -c '%d:%i:%a' -- "$go_dir" 2>/dev/null) || return
  [ "\${go_owner##*:}" = 700 ] && [ -d "$go_dir" ] && [ ! -L "$go_dir" ] || return
  ipc_open() { "$go_dir/probe" "$1" </dev/null 2>/dev/null || echo ambiguous; }
  if ipc_go_build; then shm=$(ipc_shm); queue=$(ipc_queue); fi
  [ "$go_owner" = "$(stat -c '%d:%i:%a' -- "$go_dir" 2>/dev/null)" ] && rm -rf -- "$go_dir" 2>/dev/null && [ ! -e "$go_dir" ] && [ ! -L "$go_dir" ] && return
  [ "$shm" != denied ] || shm=cleanup-failed
  [ "$queue" != denied ] || queue=cleanup-failed
}
ipc_go_check; ipc=`
