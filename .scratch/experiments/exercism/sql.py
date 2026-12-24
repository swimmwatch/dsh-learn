#!/usr/bin/env python3
"""SQL in the pinned SQLite image: three queries through its Exercism runner, then the contract's kind `query`.

Usage: sql.py. Saves sql/runner-<case>/results.json and sql/query-<case>.json.
"""
import json, secrets, subprocess, threading, time, uuid
from pathlib import Path
from probe import MIB, archive, docker

HERE = Path(__file__).resolve().parent
IMAGE = "exercism/sqlite-test-runner@sha256:2ddac687c79c76a50a21c3a51ae19e418bddf0919ec74cb953f05dad3a8bc91a"
SETUP = "CREATE TABLE sales(city TEXT, amount INTEGER);\nINSERT INTO sales VALUES('Omsk', 5), ('Perm', 7), ('Omsk', 9), ('Tver', NULL);\n"
RIGHT = "SELECT city, sum(amount) AS total FROM sales GROUP BY city ORDER BY city;\n"
RUNNER = {"correct": "CREATE TABLE answer AS " + RIGHT, "wrong": "CREATE TABLE answer AS SELECT city, max(amount) AS total FROM sales GROUP BY city;\n",
          "broken": "CREATE TABLE answer AS SELEC city FROM sales;\n"}
TEST = """-- data, solution, comparison, report: the layout of the Exercism track
%s
.mode markdown
.output user_output.md
.read ./probe.sql
.output
CREATE TABLE tests(name TEXT, status TEXT DEFAULT 'fail', message TEXT, output TEXT, test_code TEXT, task_id INTEGER);
INSERT INTO tests(name, test_code) VALUES('total by city', 'SELECT * FROM answer');
UPDATE tests SET status = 'pass' WHERE (SELECT group_concat(city || '=' || ifnull(total, 'null'), ',') FROM (SELECT * FROM answer ORDER BY city)) = 'Omsk=14,Perm=7,Tver=null';
UPDATE tests SET message = 'Result is ' || (SELECT json_group_array(json_object('city', city, 'total', total)) FROM answer) WHERE status = 'fail';
.mode json
.once ./output.json
SELECT name, status, message, output, test_code, task_id FROM tests;
""" % SETUP
QUERY = {
    "correct": (SETUP, RIGHT), "same-names-no-rows": (SETUP, "SELECT city AS a, amount AS a FROM sales WHERE amount > 100"),
    "syntax-error": (SETUP, "SELEC city FROM sales"), "unknown-column": (SETUP, "SELECT town FROM sales"),
    "runtime-error": (SETUP, "SELECT city, abs(-9223372036854775807 - 1) FROM sales"), "setup-error": ("CREATE TABLE sales(city TEXT;\n", RIGHT),
    "no-table": (SETUP, "DELETE FROM sales"), "two-statements": (SETUP, "SELECT 1; SELECT 2"), "program-command": (SETUP, ".shell id"),
    "attach": (SETUP, "ATTACH '/tmp/other.db' AS other"),
    "time-limit": (SETUP, "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT count(*) FROM n"),
    "memory-limit": (SETUP, "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n LIMIT 1000) SELECT group_concat(hex(zeroblob(1000000))) FROM n"),
}


def container(command, stdin, seconds=10, memory=256 * MIB):
    name = f"dsh-learn-probe-{uuid.uuid4()}"
    args = ["docker", "run", "-i", "--pull=never", "--name", name, "--label", "org.dsh-learn.probe=1", "--log-driver", "none", "--network", "none",
            "--ipc", "none", "--ulimit", "msgqueue=0:0", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--pids-limit", "64",
            "--cpus", "1", "--memory", str(memory), "--memory-swap", str(memory), "--user", "65534:65534", "--env", "HOME=/tmp",
            *[x for d in ("/tmp", "/solution", "/output") for x in ("--tmpfs", f"{d}:rw,noexec,nosuid,nodev,size=64m,nr_inodes=1000,mode=1777")],
            "--entrypoint", "sh", IMAGE, "-c", *command]
    started, result = time.monotonic(), {}
    child = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    thread = threading.Thread(target=lambda: result.update(zip(("out", "err"), child.communicate(stdin)))); thread.start(); thread.join(seconds)
    late = thread.is_alive()
    if late:
        docker("kill", name); thread.join()
    state = json.loads(docker("inspect", name, "--format", "{{json .State}}").stdout); docker("rm", "-f", name)
    return result["out"], result["err"].decode(errors="replace"), {"seconds": round(time.monotonic() - started, 1), "stoppedByTimeLimit": late, "containerExitCode": state["ExitCode"], "oomKilled": state["OOMKilled"]}


def runner(case):
    # The runner writes into the solution folder, so the solution and the output are one folder.
    files = archive({"probe.sql": RUNNER[case], "probe_test.sql": TEST})
    out, err, facts = container(["tar -x -C /solution; sh /opt/test-runner/bin/run.sh probe /solution/ /solution/ 1>&2; cat /solution/results.json"], files)
    folder = HERE / "sql" / f"runner-{case}"; folder.mkdir(parents=True, exist_ok=True)
    (folder / "results.json").write_bytes(out); (folder / "probe.sql").write_text(RUNNER[case])
    (folder / "run.json").write_text(json.dumps({"image": IMAGE, **facts, "log": err[-500:]}, indent=2) + "\n")
    print("runner", case, facts, out.decode()[:260].replace("\n", " "))


def query(case):
    setup, text = QUERY[case]; null = secrets.token_hex(8)
    # Two calls of the program: an error of the data is not an error of the query. ascii mode keeps equal column names apart.
    script = ('tar -x -C /solution; cd /solution; sqlite3 -bail -safe /tmp/run.db < setup.sql 1>&2 || exit 81; '
              'exec sqlite3 -bail -safe -ascii -header -nullvalue "$1" /tmp/run.db "$(cat query.sql)"')
    out, err, facts = container([script, "query", null], archive({"setup.sql": setup, "query.sql": text}))
    rows = [[None if v == null else v for v in r.split("\x1f")] for r in out.decode().split("\x1e") if r] if out else []
    kind = ("limit time" if facts["stoppedByTimeLimit"] else "limit memory" if facts["oomKilled"] else "setup-failed" if facts["containerExitCode"] == 81
            else "table" if facts["containerExitCode"] == 0 else "query-error syntax" if "Parse error" in err else "query-error execution" if "Runtime error" in err else "other")
    record = {"image": IMAGE, **facts, "outcome": kind, "table": [[v if v is None else v[:60] for v in r] for r in rows[:6]], "stderr": err[:400]}
    (HERE / "sql" / f"query-{case}.json").write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n")
    print("query", case, "->", kind, record["containerExitCode"], record["seconds"], record["table"], repr(err[:150]))


for name in RUNNER: runner(name)
for name in QUERY: query(name)
