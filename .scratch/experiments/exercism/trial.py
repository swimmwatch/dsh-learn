#!/usr/bin/env python3
"""Trial runs with an own input in the three pinned images: build and run are told apart by a marker.

Usage: trial.py. Saves trial/<language>-<case>.json. Limits and settings are those proposed for the profiles.
"""
import json, secrets, subprocess, threading, time, uuid
from pathlib import Path
from probe import IMAGES, MIB, archive, docker

HERE = Path(__file__).resolve().parent
TSC = 'const p = require.resolve("typescript/lib/tsc.js"); process.argv = [process.argv[0], p, "--noEmit", "-p", "solution/tsconfig.json"]; require(p)'
PROFILES = {
    "python": dict(shell="sh", user="65534:65534", folder="/solution", main="solution.py", env={},
                   build='python3 -c "import sys; compile(open(sys.argv[1], encoding=\'utf-8\').read(), sys.argv[1], \'exec\')" solution.py',
                   run="python3 -B solution.py"),
    "go": dict(shell="sh", user="1000:1000", folder="/solution", main="solution.go", env={"GOCACHE": "/home/appuser/.cache/go-build", "GODEBUG": "goindex=0"},
               # Without goindex=0 a read-only cache fails for files older than two seconds.
               build="mkdir /tmp/bin && go build -o /tmp/bin/ .",
               run="/tmp/bin/solution"),
    "typescript": dict(shell="bash", user="65534:65534", folder="/opt/test-runner/solution", main="solution.ts", env={"NODE_OPTIONS": "--max-old-space-size=4096"},
                       build=f"cd .. && node -r ./.pnp.cjs -e '{TSC}'",
                       run="node --experimental-transform-types --disable-warning=ExperimentalWarning solution.ts"),
}
SERVICE = {
    "python": {}, "go": {"go.mod": "module solution\n\ngo 1.27\n"},
    "typescript": {"package.json": '{"type":"module"}\n', "tsconfig.json": '{"extends":"../tsconfig.solutions.json","include":["./**/*.ts"],"exclude":[]}\n'},
}
GO = 'package main\n\nimport (\n\t"fmt"\n\t"os"\n)\n\nvar _ = os.Args\n\nfunc main() {\n\tvar n int\n\tfmt.Scan(&n)\n%s}\n'
TS = "import { readFileSync } from 'node:fs'\n\nconst n: number = Number(readFileSync(0, 'utf8'))\n%s"
CASES = {
    "python": {
        "input-and-helper": ("from helper import double\n\nprint(double(int(input())))\n", {"helper.py": "def double(n):\n    return 2 * n\n"}),
        "syntax-error": ("print('a'\n", {}), "exception": ("n = int(input())\nprint(n)\nprint([][n])\n", {}),
        "exit-one": ("print('before')\nraise SystemExit(1)\n", {}), "time-limit": ("print('before', flush=True)\nwhile True:\n    pass\n", {}),
        "memory-limit": ("print('before', flush=True)\nb = []\nwhile True:\n    b.append(bytearray(1048576))\n", {}),
    },
    "go": {
        "input-and-helper": (GO % "\tfmt.Println(double(n))\n", {"helper.go": "package main\n\nfunc double(n int) int { return 2 * n }\n"}),
        "syntax-error": (GO % "\tfmt.Println(\"a)\n", {}), "type-error": (GO % "\tvar text string = n\n\tfmt.Println(text)\n", {}),
        "no-main": ("package solution\n\nfunc Double(n int) int { return 2 * n }\n", {}),
        "exception": (GO % "\tfmt.Println(n)\n\tfmt.Println([]int{}[n])\n", {}), "exit-one": (GO % "\tfmt.Println(\"before\")\n\tos.Exit(1)\n", {}),
        "time-limit": (GO % "\tfmt.Println(\"before\")\n\tfor {\n\t}\n", {}),
        "memory-limit": (GO % "\tfmt.Println(\"before\")\n\tvar b [][]byte\n\tfor {\n\t\tc := make([]byte, 1<<20)\n\t\tfor i := range c {\n\t\t\tc[i] = 1\n\t\t}\n\t\tb = append(b, c)\n\t}\n", {}),
    },
    "typescript": {
        "input-and-helper": (TS % "import { double } from './helper.ts'\nenum Kind { A, B }\nconsole.log(double(n), Kind.B)\n", {"helper.ts": "export const double = (n: number): number => 2 * n\n"}),
        "syntax-error": (TS % "console.log('a'\n", {}), "type-error": (TS % "const text: string = n\nconsole.log(text)\n", {}),
        "exception": (TS % "console.log(n)\nthrow new Error('not ready')\n", {}), "exit-one": (TS % "console.log('before')\nprocess.exit(1)\n", {}),
        "time-limit": (TS % "console.log('before')\nwhile (true) {}\n", {}),
        "memory-heap": (TS % "console.log('before')\nconst b: number[][] = []\nwhile (true) b.push(new Array(131072).fill(1.5))\n", {}),
        "memory-limit": (TS % "console.log('before')\nconst b: Uint8Array[] = []\nwhile (true) b.push(new Uint8Array(1048576).fill(1))\n", {}),
    },
}
EXPECTED = {"input-and-helper": "run 0", "syntax-error": "compile", "type-error": "compile", "no-main": "compile", "exception": "run error",
            "exit-one": "run error", "time-limit": "time", "memory-limit": "memory", "memory-heap": "memory"}


def run(language, case):
    profile, (code, helpers) = PROFILES[language], CASES[language][case]
    marker, name, memory = secrets.token_hex(16), f"dsh-learn-probe-{uuid.uuid4()}", 512 * MIB
    # The files come first on stdin with their exact length, the rest of stdin is the input of the program.
    files = archive({profile["main"]: code, **SERVICE[language], **helpers})
    wrapper = (f'cd {profile["folder"]} || exit 90; head -c "$1" | tar -x || exit 90; ( {profile["build"]} ) </dev/null 1>&2 || exit 91; '
               f'cd {profile["folder"]}; echo "$2" 1>&2; exec {profile["run"]}')
    args = ["docker", "run", "-i", "--pull=never", "--name", name, "--label", "org.dsh-learn.probe=1", "--log-driver", "none",
            "--network", "none", "--ipc", "none", "--ulimit", "msgqueue=0:0", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
            "--pids-limit", "256", "--cpus", "1", "--memory", str(memory), "--memory-swap", str(memory), "--user", profile["user"], "--env", "HOME=/tmp",
            *[part for key, value in profile["env"].items() for part in ("--env", f"{key}={value}")],
            "--tmpfs", "/tmp:rw,exec,nosuid,nodev,size=128m,nr_inodes=5000,mode=1777",
            "--tmpfs", f'{profile["folder"]}:rw,noexec,nosuid,nodev,size=16m,nr_inodes=1000,mode=1777',
            "--entrypoint", profile["shell"], IMAGES[language], "-c", wrapper, "trial", str(len(files)), marker]
    started, result = time.monotonic(), {}
    child = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    thread = threading.Thread(target=lambda: result.update(zip(("out", "err"), child.communicate(files + b"4\n"))))
    thread.start(); thread.join(10)
    timed_out = thread.is_alive()
    if timed_out:
        docker("kill", name); thread.join()
    seconds = round(time.monotonic() - started, 1)
    state = json.loads(docker("inspect", name, "--format", "{{json .State}}").stdout); docker("rm", "-f", name)
    err = result["err"].decode(errors="replace"); before, found, after = err.partition(marker + "\n")
    kind = "time" if timed_out else "memory" if state["OOMKilled"] else "compile" if not found else "run 0" if state["ExitCode"] == 0 else "run error"
    facts = {"image": IMAGES[language], "seconds": seconds, "outcome": kind, "containerExitCode": state["ExitCode"], "oomKilled": state["OOMKilled"],
             "stdout": result["out"].decode(errors="replace")[:2000], "stderr": (after if found else before)[:2000]}
    (HERE / "trial").mkdir(exist_ok=True)
    (HERE / "trial" / f"{language}-{case}.json").write_text(json.dumps(facts, indent=2, ensure_ascii=False) + "\n")
    return facts


if __name__ == "__main__":
    wrong = 0
    for language, cases in CASES.items():
        for case in cases:
            facts = run(language, case); ok = facts["outcome"] == EXPECTED[case]; wrong += not ok
            print(f"{'ok ' if ok else 'BAD'} {language}/{case}: {facts['outcome']} exit={facts['containerExitCode']} {facts['seconds']}s out={facts['stdout'][:40]!r} err={facts['stderr'][:110]!r}", flush=True)
    print("mismatches:", wrong)
