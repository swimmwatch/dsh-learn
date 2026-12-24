#!/usr/bin/env python3
"""Apply the report rules of docs/contracts/exercises.md to every saved report and compare outcomes."""
import json, re
from pathlib import Path

HERE = Path(__file__).resolve().parent
NAMES = {
    'python': ['Probe > open zero', 'Probe > hidden negative', 'Probe > hidden large', 'Probe > open positive'],
    'go': ['TestDescribe/ open zero', 'TestDescribeHidden/ hidden negative', 'TestDescribeHidden/ hidden large', 'TestOpenPositive'],
    'typescript': ['Probe > open zero', 'Probe > hidden negative', 'Probe > hidden large', 'Probe > open positive'],
}
RUNNER = ('Unexpected ExitCode.', '[no test files]', 'cannot be ran by the test-runner', 'was not subjected to any type or execution tests')


def clean(text):
    return re.sub(r'\x1b\[[0-9;]*m', '', text or '')


def report_error(language, report):
    text = clean(report.get('message'))
    if not text or any(mark in text for mark in RUNNER):
        return None, 'runner'
    if language == 'python':
        places = re.findall(r'(?:File "[^"]*?|^|[ (])\.?(?:solution\.)?(probe(?:_test)?)\.py(?:", line \d+|:\d+:)', text, re.M)
        last = [line for line in text.splitlines() if line.strip()][-1]
        kind = re.match(r'(?:E\s+)?\s*(\w+)', last)[1]
        phase = 'compile' if kind in ('SyntaxError', 'IndentationError', 'TabError', 'ImportError', 'ModuleNotFoundError') else 'run'
        return phase, 'unknown' if not places else 'tests' if places[-1] == 'probe_test' else 'solution'
    if language == 'go':
        phase = 'run' if text.startswith('panic:') else 'compile'
        own, other = re.search(r'[./]probe\.go:\d+', text), re.search(r'[./]probe_test\.go:\d+', text)
    else:
        phase = 'compile' if report['version'] == 1 else 'run'
        own, other = re.search(r'^probe\.ts\(\d+', text, re.M), re.search(r'^probe\.test\.ts\(\d+', text, re.M)
    return phase, 'solution' if own else 'tests' if other else 'unknown'


def failure(language, test):
    if test['status'] == 'pass':
        return None
    text = clean(test.get('message')).strip()
    if language == 'python':
        return 'wrong-answer' if text.startswith('AssertionError') else 'runtime-error'
    if language == 'go':
        return 'wrong-answer' if test['status'] == 'fail' and not re.search(r'^panic:', text, re.M) else 'runtime-error'
    return 'wrong-answer' if text.startswith('Error: expect(') else 'runtime-error'


def outcome(directory, reference_passes):
    language = directory.parent.name
    run = json.loads((directory / 'run.json').read_text())
    if run['stoppedByTimeLimit']:
        return 'time-limit'
    if run['oomKilled']:
        return 'memory-limit'
    path = directory / 'results.json'
    if not path.exists():
        return 'failed: interrupted'
    try:
        report = json.loads(path.read_text())
    except ValueError:
        return 'failed: report-invalid'
    if report['status'] == 'error':
        phase, source = report_error(language, report)
        if source == 'runner' or (source != 'solution' and not reference_passes):
            return 'failed: checker-error'
        return 'compile-error' if phase == 'compile' else 'runtime-error'
    tests = [t for t in report.get('tests') or [] if t.get('message') != 'This test was not executed.']
    names = [t['name'] for t in tests]
    failures = {t['name']: failure(language, t) for t in tests}
    if len(set(names)) != len(names) or set(names) - set(NAMES[language]) or report['version'] == 1:
        return 'failed: report-invalid'
    missing = [n for n in NAMES[language] if n not in names]
    bad = [n for n in names if failures[n]]
    if (report['status'] == 'pass' and (missing or bad)) or (report['status'] == 'fail' and not bad):
        return 'failed: report-invalid'
    if missing:
        failures[bad[-1]] = 'runtime-error'
        failures.update(dict.fromkeys(missing, 'runtime-error'))
    kinds = {k for k in failures.values() if k}
    return 'tests-passed' if not kinds else 'tests-failed' if 'wrong-answer' in kinds else 'runtime-error'


def expected(language, case):
    if case == 'correct-module-index':
        return 'failed: checker-error'  # A wrong setting of the profile: the reference solution fails too
    base = re.sub(r'(-taskids|-[23]|-empty-cache|-no-option)$', '', case)
    if base == 'memory-heap':
        return 'failed: report-invalid' if case.endswith('-no-option') else 'memory-limit'
    if (language, base) in {('typescript', 'missing-function'), ('typescript', 'wrong-signature')}:
        return 'runtime-error' if base == 'missing-function' else 'tests-failed'
    if (language, base) == ('typescript', 'tests-broken'):
        return 'runtime-error'  # Found at preparation: the reference solution does not pass either
    return {
        'correct': 'tests-passed', 'hidden-output': 'tests-passed', 'deferred-output': 'tests-passed', 'long-output': 'tests-passed',
        'wrong': 'tests-failed', 'solution-assert': 'tests-failed', 'hidden-output-wrong': 'tests-failed', 'deferred-output-wrong': 'tests-failed',
        'shared-state-wrong': 'tests-failed', 'stderr-output-wrong': 'tests-failed',
        'syntax-error': 'compile-error', 'type-error': 'compile-error', 'missing-function': 'compile-error', 'wrong-signature': 'compile-error', 'both-files-error': 'compile-error',
        'import-exception': 'runtime-error', 'package-init-panic': 'runtime-error', 'exception-one-test': 'runtime-error', 'exception-native': 'runtime-error',
        'exception-last-test': 'runtime-error', 'exception-all-tests': 'runtime-error', 'exit-zero': 'runtime-error',
        'recursion': 'memory-limit' if language == 'go' else 'runtime-error',
        'exit-one-test': 'failed: report-invalid' if language == 'typescript' else 'runtime-error',
        'hard-exit': 'failed: interrupted', 'time-limit': 'time-limit', 'memory-limit': 'memory-limit', 'low-memory': 'memory-limit', 'low-memory-build': 'memory-limit',
        'tests-missing': 'failed: checker-error', 'tests-broken': 'failed: checker-error',
    }[base]


wrong = total = 0
for directory in sorted(p for l in NAMES for p in (HERE / l).iterdir()):
    language, case = directory.parent.name, directory.name
    got, want = outcome(directory, reference_passes=not case.startswith('tests-') and case != 'correct-module-index'), expected(language, case)
    total += 1
    if got != want:
        wrong += 1
        print(f'{language}/{case}: {got}, expected {want}')
print(f'{total} reports, {wrong} mismatches')
