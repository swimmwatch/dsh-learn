#!/usr/bin/env python3
"""Columns of an empty result, storage classes and a second statement in the pinned SQLite image.

Usage: sql_types.py. Saves sql/types-<case>.json. Reads the image through sql.py's container().
"""
import json
from pathlib import Path
from probe import archive
import importlib.util, sys, io, contextlib

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("sql_runs", HERE / "sql.py")
source = (HERE / "sql.py").read_text().split("\nfor name in RUNNER")[0]
sql = type(sys)("sql_runs"); sql.__file__ = str(HERE / "sql.py"); exec(compile(source, "sql.py", "exec"), sql.__dict__)

SETUP = "CREATE TABLE t(n, r REAL, s TEXT);\nINSERT INTO t VALUES (14, 14.0, '14.0'), (NULL, 1e300, 'it''s'), (x'00ff', -0.5, 'a' || char(10) || 'b,c');\n"
CASES = {
    "classes": "SELECT n, r, s FROM t",
    "empty": "SELECT n AS id, count(*) AS total, n AS id FROM t WHERE n = 99 GROUP BY n -- nothing found",
    "expressions": "SELECT 7 / 2 AS a, 7 / 2.0 AS b, avg(r) AS c, '7' AS d, CAST('7' AS INTEGER) AS e, 9223372036854775807 AS f, 0.1 + 0.2 AS g FROM t",
    "infinity": "SELECT 1e999 AS a, -1e999 AS b",
    "controls": "SELECT char(27) || '[31m' AS a, char(0) AS b, 'Привет' AS c, '' AS d",
    "second-statement": "SELECT 1 AS x; SELECT 2 AS y",
    "second-silent": "SELECT 1 AS x; DELETE FROM t",
    "semicolon-comment": "SELECT 1 AS x ; -- done\n/* really */ ",
    "unknown-column": "SELECT town FROM t",
    "unknown-table": "SELECT 1 FROM missing",
    "endless": "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT x FROM n LIMIT 1",
    "no-table": "DELETE FROM t",
    "insert-returning": "INSERT INTO t(n) VALUES (1) RETURNING n",
}
# 1: data. 2: a view is only prepared, not run: columns even without rows, and the text of the first statement. 3: the query itself, values as literals.
SCRIPT = ("tar -x -C /solution; cd /solution; sqlite3 -bail -safe /tmp/run.db < setup.sql 1>&2 || exit 81; q=\"$(cat query.sql)\"; "
          "sqlite3 -bail -safe -json /tmp/run.db \"CREATE TEMP VIEW dsh_result AS $q\n\" "
          "\"SELECT (SELECT json_group_array(name) FROM pragma_table_info('dsh_result')) AS columns, (SELECT sql FROM temp.sqlite_schema WHERE name = 'dsh_result') AS statement\" || exit 82; "
          "printf '\\036'; exec sqlite3 -bail -safe -quote -noheader -separator \"$(printf '\\037')\" -newline \"$(printf '\\036')\" /tmp/run.db \"$q\"")
if __name__ == "__main__":
    for case, query in CASES.items():
        out, err, facts = sql.container([SCRIPT, "types"], archive({"setup.sql": SETUP, "query.sql": query}))
        head, _, rest = out.decode(errors="replace").partition("\x1e")
        record = {"image": sql.IMAGE, "query": query, **facts, "prepared": head, "rows": [r.split("\x1f") for r in rest.split("\x1e") if r], "stderr": err[:300]}
        (HERE / "sql" / f"types-{case}.json").write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n")
        print(f"{case}: exit={facts['containerExitCode']} prepared={head.strip()[:230]!r}\n   rows={record['rows']} err={err[:110]!r}")
