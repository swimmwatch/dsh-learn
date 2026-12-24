#!/usr/bin/env python3
"""Run small harmless solutions through the three pinned Exercism Test Runners.

Usage: probe.py [language[/case] ...]
Each run is a new container: no network, no root, read-only image, limits, removed afterwards.
Saves <language>/<case>/results.json (raw), run.json (facts) and the solution.
"""
import io, json, subprocess, sys, tarfile, threading, time, uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
MIB = 1024 * 1024
IMAGES = {
    "python": "exercism/python-test-runner@sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5",
    "go": "exercism/go-test-runner@sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565",
    "typescript": "exercism/typescript-test-runner@sha256:a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4",
}
SOLUTION = {"python": "probe.py", "go": "probe.go", "typescript": "probe.ts"}
RUNNER = "/opt/test-runner/bin/run.sh"
# User and environment of each proposed profile. EMPTY_CACHE is the Go setting of the first runs, kept for comparison.
PROFILE = {
    "python": ("65534:65534", {}),
    "go": ("1000:1000", {"GOCACHE": "/home/appuser/.cache/go-build", "GODEBUG": "goindex=0"}),
    "typescript": ("65534:65534", {"NODE_OPTIONS": "--max-old-space-size=4096"}),
}
EMPTY_CACHE = ("65534:65534", {})

PY_TEST = '''import unittest

from probe import describe


class ProbeTest(unittest.TestCase):
    def test_open_zero(self):
        self.assertEqual(describe(0), "zero")

    def test_hidden_negative(self):
        self.assertEqual(describe(-7), "negative")

    def test_hidden_large(self):
        self.assertEqual(describe(1000001), "positive")

    def test_open_positive(self):
        self.assertEqual(describe(5), "positive")
'''
# An open and a closed subtest never share a function: its whole code is shown for the open one.
GO_TEST = '''package probe

import "testing"

func check(t *testing.T, input int, want string) {
	t.Helper()
	if got := Describe(input); got != want {
		t.Fatalf("Describe(%d) = %q, want %q", input, got, want)
	}
}

func TestDescribe(t *testing.T) {
	t.Run("open zero", func(t *testing.T) { check(t, 0, "zero") })
}

func TestDescribeHidden(t *testing.T) {
	for _, tc := range []struct {
		name  string
		input int
		want  string
	}{
		{"hidden negative", -7, "negative"},
		{"hidden large", 1000001, "positive"},
	} {
		t.Run(tc.name, func(t *testing.T) { check(t, tc.input, tc.want) })
	}
}

func TestOpenPositive(t *testing.T) { check(t, 5, "positive") }
'''
TS_TEST = '''import { describe as suite, it, expect } from '@jest/globals'
import { describe } from './probe.ts'

suite('Probe', () => {
  it('open zero', () => {
    expect(describe(0)).toEqual('zero')
  })

  it('hidden negative', () => {
    expect(describe(-7)).toEqual('negative')
  })

  it('hidden large', async () => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(describe(1000001)).toEqual('positive')
  })

  it('open positive', async () => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(describe(5)).toEqual('positive')
  })
})
'''
TESTS = {"python": ("probe_test.py", PY_TEST), "go": ("probe_test.go", GO_TEST), "typescript": ("probe.test.ts", TS_TEST)}

PY = '''def describe(number):
%s    if number == 0:
        return "zero"
    return "negative" if number < 0 else "positive"
'''
GO = '''package probe
%s
func Describe(number int) string {
%s	if number == 0 {
		return "zero"
	}
	if number < 0 {
		return "negative"
	}
	return "positive"
}
'''
TS = '''%sexport function describe(number: number): string {
%s  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
'''
CASES = {
    "python": {
        "correct": PY % "",
        "wrong": PY.replace('"negative" if', '"minus" if') % "",
        "syntax-error": "def describe(number)\n    return 'zero'\n",
        "missing-function": "def depict(number):\n    return 'zero'\n",
        "import-exception": "LIMIT = int('not a number')\n\n" + PY % "",
        "exception-one-test": PY % "    if number < 0:\n        return [][5]\n",
        "exception-all-tests": "def describe(number):\n    return {}['missing']\n",
        "solution-assert": PY % "    assert number >= 0\n",
        "recursion": PY % "    if number < 0:\n        return describe(number)\n",
        "exit-one-test": "import sys\n\n\n" + PY % "    if number < 0:\n        sys.exit(3)\n",
        "hard-exit": "import os\n\n\n" + PY % "    if number < 0:\n        os._exit(3)\n",
        "time-limit": PY % "    while number < 0:\n        pass\n",
        "memory-limit": PY % "    if number < 0:\n        blocks = []\n        while True:\n            blocks.append(bytearray(1024 * 1024))\n",
        "hidden-output": PY % "    print('INPUT', number)\n",
        "hidden-output-wrong": PY.replace('"zero"', '"nil"') % "    print('INPUT', number)\n",
        "deferred-output-wrong": "import threading\n\n\n" + PY.replace('"positive"', '"plus"') % "    threading.Timer(0.01, print, ['INPUT', number]).start()\n    if number == 5:\n        threading.Event().wait(0.1)\n",
        "shared-state-wrong": "SEEN = []\n\n\n" + PY.replace('"positive"', '"plus"') % "    SEEN.append(number)\n    print('INPUT', SEEN)\n",
        "long-output": PY % "    print('x' * 200000)\n",
    },
    "go": {
        "correct": GO % ("", ""),
        "wrong": GO.replace('"negative"', '"minus"') % ("", ""),
        "syntax-error": "package probe\n\nfunc Describe(number int) string {\n	return \"zero\n}\n",
        "type-error": GO % ("", "	var text string = number\n	_ = text\n"),
        "missing-function": "package probe\n\nfunc Depict(number int) string {\n	return \"zero\"\n}\n",
        "wrong-signature": "package probe\n\nfunc Describe(number string) string {\n	return \"zero\"\n}\n",
        "both-files-error": "package probe\n\nfunc Depict(number int) string {\n	return number\n}\n",
        "package-init-panic": GO % ("\nvar limit = []int{}[len(\"abc\"):]\n", ""),
        "exception-one-test": GO % ("", "	if number < 0 {\n		return []string{}[number+12]\n	}\n"),
        "exception-last-test": GO % ("", "	if number == 5 {\n		return []string{}[number]\n	}\n"),
        "exception-all-tests": "package probe\n\nfunc Describe(number int) string {\n	panic(\"not ready\")\n}\n",
        "recursion": GO % ("", "	if number < 0 {\n		return Describe(number) + \"\"\n	}\n"),
        "exit-one-test": GO % ("\nimport \"os\"\n", "	if number < 0 {\n		os.Exit(3)\n	}\n"),
        "exit-zero": GO % ("\nimport \"os\"\n", "	if number < 0 {\n		os.Exit(0)\n	}\n"),
        "time-limit": GO % ("", "	for number < 0 {\n	}\n"),
        "memory-limit": GO % ("\nvar blocks [][]byte\n", "	for number < 0 {\n		block := make([]byte, 1<<20)\n		for i := range block {\n			block[i] = 1\n		}\n		blocks = append(blocks, block)\n	}\n"),
        "hidden-output": GO % ("\nimport \"fmt\"\n", "	fmt.Println(\"INPUT\", number)\n"),
        "hidden-output-wrong": GO.replace('"zero"', '"nil"') % ("\nimport \"fmt\"\n", "	fmt.Println(\"INPUT\", number)\n"),
        "deferred-output": GO % ("\nimport (\n	\"fmt\"\n	\"time\"\n)\n", "	go func() {\n		time.Sleep(time.Millisecond)\n		fmt.Println(\"INPUT\", number)\n	}()\n	if number > 0 {\n		time.Sleep(20 * time.Millisecond)\n	}\n"),
        "deferred-output-wrong": GO.replace('"positive"', '"plus"') % ("\nimport (\n	\"fmt\"\n	\"time\"\n)\n", "	go func() {\n		time.Sleep(time.Millisecond)\n		fmt.Println(\"INPUT\", number)\n	}()\n	if number > 0 {\n		time.Sleep(20 * time.Millisecond)\n	}\n"),
        "stderr-output-wrong": GO.replace('"zero"', '"nil"') % ("\nimport \"os\"\n", "	os.Stderr.WriteString(\"INPUT\\n\")\n"),
        "long-output": GO % ("\nimport (\n	\"fmt\"\n	\"strings\"\n)\n", "	fmt.Println(strings.Repeat(\"x\", 200000))\n"),
    },
    "typescript": {
        "correct": TS % ("", ""),
        "wrong": TS.replace("'negative'", "'minus'") % ("", ""),
        "syntax-error": "export function describe(number: number): string {\n  return 'zero'\n",
        "type-error": TS % ("", "  const text: string = number\n"),
        "missing-function": "export function depict(number: number): string {\n  return 'zero'\n}\n",
        "wrong-signature": "export function describe(number: string): string {\n  return 'zero'\n}\n",
        "both-files-error": "export function depict(number: number): string {\n  return number\n}\n",
        "import-exception": TS % ("const settings = JSON.parse('{')\n\n", ""),
        "exception-one-test": TS % ("", "  if (number < 0) throw new TypeError('not ready')\n"),
        "exception-native": TS % ("", "  if (number < 0) return (undefined as unknown as string).toUpperCase()\n"),
        "exception-all-tests": "export function describe(number: number): string {\n  throw new Error('not ready')\n}\n",
        "recursion": TS % ("", "  if (number < 0) return describe(number)\n"),
        "exit-one-test": TS % ("declare const process: { exit(code: number): never }\n\n", "  if (number < 0) process.exit(3)\n"),
        "time-limit": TS % ("", "  while (number < 0) {}\n"),
        "memory-heap": TS % ("const blocks: number[][] = []\n\n", "  while (number < 0) blocks.push(new Array(131072).fill(1.5))\n"),
        "memory-limit": TS % ("const blocks: Uint8Array[] = []\n\n", "  while (number < 0) blocks.push(new Uint8Array(1048576).fill(1))\n"),
        "hidden-output": TS % ("", "  console.log('INPUT', number)\n"),
        "hidden-output-wrong": TS.replace("'zero'", "'nil'") % ("", "  console.log('INPUT', number)\n"),
        "deferred-output": TS % ("", "  setTimeout(() => console.log('INPUT', number), 1)\n"),
        "deferred-output-wrong": TS.replace("'zero'", "'nil'") % ("", "  setTimeout(() => console.log('INPUT', number), 1)\n"),
        "long-output": TS % ("", "  console.log('x'.repeat(200000))\n"),
    },
}
# Same solutions with another set of input files or limits.
EXTRA = {
    ("go", "exception-one-test-taskids"): dict(base="exception-one-test", files={".meta/config.json": '{"files":{"solution":["probe.go"],"test":["probe_test.go"]},"custom":{"taskIdsEnabled":true}}'}),
    ("python", "tests-missing"): dict(base="correct", drop=["probe_test.py"]),
    ("typescript", "tests-missing"): dict(base="correct", drop=["probe.test.ts"]),
    ("go", "tests-missing"): dict(base="correct", drop=["probe_test.go"]),
    ("python", "tests-broken"): dict(base="correct", files={"probe_test.py": "import unittest\n\nfrom probe import describe\n\n\nclass ProbeTest(unittest.TestCase)\n    pass\n"}),
    ("typescript", "tests-broken"): dict(base="correct", files={"probe.test.ts": TS_TEST.replace("toEqual('zero')", "toEqualTo('zero')")}),
    ("go", "tests-broken"): dict(base="correct", files={"probe_test.go": GO_TEST.replace("t.Fatalf", "t.Fatalz")}),
    ("go", "exception-one-test-2"): dict(base="exception-one-test"),
    ("go", "exception-one-test-3"): dict(base="exception-one-test"),
    ("go", "exception-all-tests-2"): dict(base="exception-all-tests"),
    ("go", "correct-empty-cache"): dict(base="correct", profile=EMPTY_CACHE),
    ("go", "correct-module-index"): dict(base="correct", profile=("1000:1000", {"GOCACHE": "/home/appuser/.cache/go-build"})),
    ("go", "exception-one-test-empty-cache"): dict(base="exception-one-test", profile=EMPTY_CACHE),
    ("go", "low-memory-empty-cache"): dict(base="correct", memory=256 * MIB, profile=EMPTY_CACHE),
    ("typescript", "memory-heap-no-option"): dict(base="memory-heap", profile=EMPTY_CACHE),
    ("python", "low-memory"): dict(base="correct", memory=20 * MIB),
    ("go", "low-memory"): dict(base="correct", memory=48 * MIB),
    ("typescript", "low-memory"): dict(base="correct", memory=192 * MIB),
}
MEMORY = {"python": 512 * MIB, "go": 1024 * MIB, "typescript": 1024 * MIB}
TIME = {"python": 15, "go": 20, "typescript": 40}

# The runner's own log goes to stderr; only the report goes to stdout, before the container stops.
WRAPPER = (
    'tar -x -C /solution || exit 90; sh_status=0; '
    '%s "$1" /solution/ /output/ 1>&2 || sh_status=$?; '
    'echo "PROBE exit=$sh_status peak=$(cat /sys/fs/cgroup/memory.peak) $(tr "\\n" " " </sys/fs/cgroup/memory.events)'
    'out_kib=$(du -sk /output | cut -f1) out_files=$(find /output | wc -l) tmp_kib=$(du -sk /tmp | cut -f1) tmp_files=$(find /tmp | wc -l)" 1>&2; '
    '[ -f /output/results.json ] && cat /output/results.json'
)


def docker(*args, **kw):
    return subprocess.run(["docker", *args], capture_output=True, **kw)


def archive(files):
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w") as tar:
        for name, text in files.items():
            info = tarfile.TarInfo(name)
            data = text.encode()
            info.size, info.mode, info.uid, info.gid = len(data), 0o644, 65534, 65534
            tar.addfile(info, io.BytesIO(data))
    return buffer.getvalue()


def run(language, case):
    extra = EXTRA.get((language, case), {})
    code = CASES[language][extra.get("base", case)]
    test_name, test_text = TESTS[language]
    files = {SOLUTION[language]: code, test_name: test_text}
    if language == "go":
        files["go.mod"] = "module probe\n\ngo 1.27\n"
    files.update(extra.get("files", {}))
    for name in extra.get("drop", []):
        del files[name]
    memory = extra.get("memory", MEMORY[language])
    user, env = extra.get("profile", PROFILE[language])
    limit = 60 if extra.get("profile") else TIME[language]
    name = f"dsh-learn-probe-{uuid.uuid4()}"
    out = HERE / language / case
    out.mkdir(parents=True, exist_ok=True)
    for old in out.iterdir():
        old.unlink()
    shell = "bash" if language == "typescript" else "sh"
    size = "384m" if language == "typescript" else "64m"
    args = [
        "docker", "run", "-i", "--pull=never", "--name", name, "--label", "org.dsh-learn.probe=1",
        "--log-driver", "none", "--network", "none", "--ipc", "none", "--ulimit", "msgqueue=0:0", "--read-only", "--cap-drop", "ALL",
        "--security-opt", "no-new-privileges", "--pids-limit", "256", "--cpus", "1",
        "--memory", str(memory), "--memory-swap", str(memory), "--user", user, "--env", "HOME=/tmp",
        *[part for key, value in env.items() for part in ("--env", f"{key}={value}")],
        "--tmpfs", "/tmp:rw,exec,nosuid,nodev,size=512m,nr_inodes=20000,mode=1777",
        "--tmpfs", "/solution:rw,noexec,nosuid,nodev,size=16m,nr_inodes=1000,mode=1777",
        "--tmpfs", f"/output:rw,noexec,nosuid,nodev,size={size},nr_inodes=20000,mode=1777",
        "--entrypoint", shell, IMAGES[language], "-c", WRAPPER % (shell + " " + RUNNER), "probe", "probe",
    ]
    started = time.monotonic()
    child = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    result = {}

    def communicate():
        result["out"], result["err"] = child.communicate(archive(files))

    thread = threading.Thread(target=communicate)
    thread.start()
    thread.join(limit)
    timed_out = thread.is_alive()
    partial = None
    if timed_out:
        probe = docker("exec", name, "cat", "/output/results.json")
        partial = probe.stdout if probe.returncode == 0 else None
        docker("kill", name)
        thread.join()
    seconds = round(time.monotonic() - started, 1)
    state = json.loads(docker("inspect", name, "--format", "{{json .State}}").stdout)
    docker("rm", "-f", name)
    report, log = result["out"], result["err"].decode(errors="replace")
    probe_line = next((line[line.index("PROBE exit="):] for line in reversed(log.splitlines()) if "PROBE exit=" in line), None)
    if report:
        (out / "results.json").write_bytes(report)
    if partial is not None:
        (out / "results-before-kill.txt").write_bytes(partial)
    (out / SOLUTION[language]).write_text(code)
    (out / "log-tail.txt").write_text(log[-3000:])
    facts = {
        "image": IMAGES[language], "user": user, "env": env, "seconds": seconds, "stoppedByTimeLimit": timed_out,
        "containerExitCode": state["ExitCode"], "oomKilled": state["OOMKilled"], "memoryLimitMiB": memory // MIB,
        "runner": probe_line, "resultsJson": bool(report),
    }
    (out / "run.json").write_text(json.dumps(facts, indent=2) + "\n")
    return facts, report


def summary(report):
    if not report:
        return "no results.json"
    try:
        data = json.loads(report)
    except ValueError:
        return f"not JSON ({len(report)} bytes)"
    tests = " ".join(f"{t.get('name')}={t.get('status')}" for t in data.get("tests") or [])
    return f"v{data.get('version')} {data.get('status')} message={'yes' if data.get('message') else data.get('message', 'absent')!r} [{tests}]"


if __name__ == "__main__":
    wanted = sys.argv[1:] or list(CASES)
    todo = [(l, c) for l in CASES for c in [*CASES[l], *(k[1] for k in EXTRA if k[0] == l)] if l in wanted or f"{l}/{c}" in wanted]
    for language, case in todo:
        facts, report = run(language, case)
        print(f"{language}/{case}: {facts['seconds']}s exit={facts['containerExitCode']} oom={facts['oomKilled']} time={facts['stoppedByTimeLimit']} | {facts['runner']}\n    {summary(report)}", flush=True)
