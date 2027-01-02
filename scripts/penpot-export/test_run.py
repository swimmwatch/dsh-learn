"""Synthetic exporter checks; no browser, session, network or retained assets."""

import base64
import concurrent.futures
import errno
import hashlib
import io
import json
import os
import pathlib
import stat
import struct
import subprocess
import sys
import tempfile
import threading
import unittest
import warnings
import zipfile
import zlib
from http import HTTPStatus
from unittest.mock import patch

import run


def ident(n):
    return f'00000000-0000-0000-0000-{n:012d}'


def spec(rows, excluded=None):
    return dict(origin='https://penpot.example.invalid', file=ident(900), boards=rows,
                exclude=[] if excluded is None else excluded)


def row(n, page=100, width=2):
    return dict(id=ident(n), page=ident(page), width=width)


def chunk(kind, data):
    return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))


def png(pixels=b'\0\xff\0\0\0\xff\0'):
    ihdr = struct.pack('>IIBBBBB', 2, 1, 8, 2, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(pixels)) + chunk(b'IEND', b'')


def archive(entries):
    stream = io.BytesIO()
    with warnings.catch_warnings(), zipfile.ZipFile(stream, 'w', compression=zipfile.ZIP_DEFLATED) as zipped:
        warnings.simplefilter('ignore', UserWarning)  # Deliberately duplicate a member in one test.
        for name, blob in entries:
            zipped.writestr(name, blob)
    return stream.getvalue()


class ExportPlanTests(unittest.TestCase):
    def test_partitions_by_page_in_input_order_and_splits_five_into_four_and_one(self):
        rows = [row(1), row(2, 200), row(3), row(4), row(5), row(6)]
        batches = run.plan(spec(rows))
        self.assertEqual([[r['id'] for r in b] for b in batches],
                         [[ident(1), ident(3), ident(4), ident(5)], [ident(6)], [ident(2)]])

    def test_rejects_duplicate_previous_and_noncanonical_ids(self):
        for data in (spec([row(1), row(1, 200)]), spec([row(1)], [ident(1)]),
                     spec([dict(row(1), id='../../bad')])):
            with self.subTest(data=data), self.assertRaises(run.ExportError):
                run.plan(data)

    def test_rejects_credentials_route_fragments_and_non_numeric_width(self):
        for origin in ('https://name@penpot.example.invalid', 'https://penpot.example.invalid/#route',
                       'https://penpot.example.invalid/api', 'https://penpot.example.invalid:99999',
                       'https://penpot.example.invalid:', 'https://[v1.xyz]', 'https://256.0.0.1',
                       'https://127.1', 'https://0x7f.0.0.1'):
            with self.subTest(origin=origin), self.assertRaises(run.ExportError):
                run.plan(dict(spec([row(1)]), origin=origin))
        with self.assertRaisesRegex(run.ExportError, 'width'):
            run.plan(spec([row(1, width=True)]))

    def test_plan_rejects_duplicate_json_fields_before_interpreting_manifest(self):
        text = json.dumps(spec([row(1)], [ident(2)]))
        text = text[:-1] + ', "exclude": []}'
        with tempfile.TemporaryDirectory() as temp:
            manifest = pathlib.Path(temp) / 'boards.json'
            manifest.write_text(text, encoding='utf-8')
            with self.assertRaisesRegex(run.ExportError, 'Duplicate manifest field'):
                run.main(['plan', str(manifest)])

    def test_plan_rejects_huge_json_integer_without_raw_error(self):
        with tempfile.TemporaryDirectory() as temp:
            manifest = pathlib.Path(temp) / 'boards.json'
            fields = json.dumps(spec([row(1, width=12345)]))
            manifest.write_text(fields.replace('"width": 12345', '"width": ' + '9' * 5000), encoding='utf-8')
            with self.assertRaisesRegex(run.ExportError, 'Invalid manifest JSON|Invalid board width'):
                run.main(['plan', str(manifest)])

    def test_plan_and_existing_output_never_call_browser(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(run, 'cli_result') as cli:
            path = pathlib.Path(temp)
            manifest = path / 'boards.json'
            manifest.write_text(json.dumps(spec([row(1)])), encoding='utf-8')
            with patch('sys.stdout', io.StringIO()) as out:
                run.main(['plan', str(manifest)])
            self.assertIn('1 boards; 1 page-scoped batches', out.getvalue())
            with self.assertRaisesRegex(run.ExportError, 'Output already exists'):
                run.main(['run', str(manifest), temp])
            cli.assert_not_called()

    def test_browser_cli_failure_does_not_expose_raw_output(self):
        failed = subprocess.CompletedProcess(['synthetic'], 3, 'untrusted response', 'raw diagnostic')
        with patch.object(run.subprocess, 'run', return_value=failed):
            with self.assertRaisesRegex(run.ExportError, r'^eval: browser CLI exited 3$'):
                run.cli_result(['eval', '--stdin'], 'synthetic')

    def test_idle_browser_daemon_does_not_trigger_eval_or_create_output(self):
        with tempfile.TemporaryDirectory() as temp:
            path = pathlib.Path(temp)
            manifest, output = path/'boards.json', path/'output'
            manifest.write_text(json.dumps(spec([row(1)])), encoding='utf-8')
            with patch.object(run, 'cli_result', return_value={'active': True, 'runtime': {'browserLaunched': False}}) as cli:
                with self.assertRaisesRegex(run.ExportError, 'No active Penpot editor'):
                    run.main(['run', str(manifest), str(output)])
            cli.assert_called_once_with(['session', 'info'])
            self.assertFalse(output.exists())


def browser_result(result):
    reply = {'success': True, 'data': {'result': result}}
    return subprocess.CompletedProcess(['synthetic'], 0, json.dumps(reply), 'raw diagnostic')


class BrowserRequestTests(unittest.TestCase):
    def request(self, operation):
        return run.browser_request(spec([row(1)]), '/* PENPOT_EXPORT_REQUEST */ null', operation)

    def test_revision_preserves_the_editor_refusal_code(self):
        result = {'error': 'editor-origin-file-guard'}
        with patch.object(run.subprocess, 'run', return_value=browser_result(result)):
            with self.assertRaisesRegex(run.ExportError, r'^revision: editor-origin-file-guard$'):
                self.request('revision')

    def test_only_exact_payload_codes_for_the_requested_operation_are_reported(self):
        cases = {
            'revision': ('revision-schema', 'revision-metadata-schema', 'transit-map', 'transit-content-type',
                         'request-guard', 'invalid-response-json', 'fetch-TimeoutError', 'fetch-AbortError',
                         'fetch-TypeError', 'unexpected-client-error'),
            'submit': ('job-schema',),
            'poll': ('asset-uri', 'asset-guard'),
            'download': ('zip-content-type', 'zip-body', 'zip-byte-limit'),
        }
        for operation, codes in cases.items():
            for code in codes:
                with self.subTest(operation=operation, code=code):
                    with patch.object(run.subprocess, 'run', return_value=browser_result({'error': code})), \
                            self.assertRaises(run.ExportError) as error:
                        self.request(operation)
                    self.assertEqual(str(error.exception), f'{operation}: {code}')

        for result in ('untrusted response text', {'error': ['revision-schema']}, {'error': 'zip-body'},
                       {'error': 'revision-schema\nhttps://unsafe.example.invalid/private?token=fake'},
                       {'error': 'revision-schema', 'http': HTTPStatus.OK}):
            with self.subTest(result=result), self.assertRaisesRegex(run.ExportError, r'^revision: invalid browser result$'):
                with patch.object(run.subprocess, 'run', return_value=browser_result(result)):
                    self.request('revision')

    def test_uses_only_valid_integer_http_statuses_without_response_text(self):
        for status in (HTTPStatus.UNAUTHORIZED, HTTPStatus.SERVICE_UNAVAILABLE):
            result = {'http': status, 'body': 'untrusted response body'}
            with self.subTest(status=status):
                with patch.object(run.subprocess, 'run', return_value=browser_result(result)), \
                        self.assertRaises(run.ExportError) as error:
                    self.request('revision')
                self.assertEqual(str(error.exception), f'revision: HTTP {status.value}')
        for status in (False, None, '401', 200.0, 0, 99, 600, 123456789):
            with self.subTest(status=status), self.assertRaisesRegex(run.ExportError, r'^revision: invalid browser result$'):
                with patch.object(run.subprocess, 'run', return_value=browser_result({'http': status})):
                    self.request('revision')

    def test_cli_process_and_envelope_failures_use_fixed_diagnostics(self):
        untrusted = 'untrusted CLI text https://unsafe.example.invalid/private?token=fake'
        cases = (
            (subprocess.TimeoutExpired('synthetic', 1, output=untrusted), 'browser command timed out'),
            (OSError(untrusted), 'browser CLI unavailable or invalid response'),
            (subprocess.CompletedProcess([], 0, untrusted, untrusted), 'invalid CLI response'),
            (subprocess.CompletedProcess([], 0, json.dumps({'success': False, 'error': untrusted}), untrusted),
             'browser CLI failed'),
            (subprocess.CompletedProcess([], 0, json.dumps({'success': True, 'data': untrusted}), untrusted),
             'invalid CLI data'),
        )
        for result, diagnostic in cases:
            values = {'side_effect': result} if isinstance(result, Exception) else {'return_value': result}
            with self.subTest(diagnostic=diagnostic):
                with patch.object(run.subprocess, 'run', **values), self.assertRaises(run.ExportError) as error:
                    self.request('revision')
                self.assertEqual(str(error.exception), f'eval: {diagnostic}')


class ReadRevisionTests(unittest.TestCase):
    def setUp(self):
        self.root = pathlib.Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.manifest = self.root / 'boards.json'
        self.output = self.root / 'revision.json'
        self.manifest.write_text(json.dumps(spec([row(1)], [ident(1)])), encoding='utf-8')
        self.stdout = self.enterContext(patch('sys.stdout', io.StringIO()))
        active = json.dumps({'success': True, 'data': {'active': True, 'runtime': {'browserLaunched': True}}})
        self.active_session = subprocess.CompletedProcess(['synthetic'], 0, active, '')
        self.token = {'file': ident(900), 'project': ident(901), 'revn': 42, 'modifiedMs': 1730000000000}

    def invoke(self, *args):
        run.main(['revision', str(self.manifest), str(self.output), *args])

    def test_saves_only_validated_token_with_no_submit_or_reservation(self):
        result = dict(self.token, http=HTTPStatus.OK, untrusted='not a token field')
        previous = self.manifest.read_bytes()
        with patch.object(run.subprocess, 'run', side_effect=[self.active_session, browser_result(result)]) as cli:
            self.invoke()
        prefix = ['agent-browser', '--session', 'penpot-editor', '--restore-save', 'never', '--json']
        self.assertEqual([call.args[0] for call in cli.call_args_list],
                         [prefix + ['session', 'info'], prefix + ['eval', '--stdin']])
        payload = cli.call_args.kwargs['input'].splitlines()[1].removeprefix('  const request = ')
        self.assertEqual(json.loads(payload), {
            'origin': 'https://penpot.example.invalid', 'file': ident(900), 'op': 'revision',
        })
        self.assertEqual(json.loads(self.output.read_text(encoding='utf-8')), self.token)
        self.assertEqual(stat.S_IMODE(self.output.stat().st_mode), 0o600)
        self.assertEqual(self.stdout.getvalue(), 'Revision verified; private token saved.\n')
        self.assertEqual(self.manifest.read_bytes(), previous)
        self.assertEqual(set(self.root.iterdir()), {self.manifest, self.output})

    def test_refused_or_incomplete_revision_never_writes_a_token(self):
        cases = (
            ({'error': 'editor-origin-file-guard'}, 'revision: editor-origin-file-guard'),
            ({'http': HTTPStatus.UNAUTHORIZED}, 'revision: HTTP 401'),
            (dict(self.token, http=HTTPStatus.OK, file=ident(902)), 'Wrong revision target'),
            (dict(self.token, http=HTTPStatus.OK, project='untrusted project'), 'Wrong revision target'),
            ({'http': HTTPStatus.OK, 'file': ident(900), 'project': ident(901), 'revn': 42}, 'Invalid revision metadata'),
            (dict(self.token, http=HTTPStatus.OK, revn=True), 'Invalid revision metadata'),
            (dict(self.token, http=HTTPStatus.OK, modifiedMs=-1), 'Invalid revision metadata'),
            (dict(self.token, http=HTTPStatus.OK, modifiedMs=9007199254740992), 'Invalid revision metadata'),
        )
        for result, diagnostic in cases:
            with self.subTest(result=result):
                with patch.object(run.subprocess, 'run', side_effect=[self.active_session, browser_result(result)]), \
                        self.assertRaises(run.ExportError) as error:
                    self.invoke()
                self.assertEqual(str(error.exception), diagnostic)
                self.assertFalse(self.output.exists())
        self.assertEqual(self.stdout.getvalue(), '')

    def test_missing_session_stops_before_revision_eval(self):
        data = {'active': True, 'runtime': {'browserLaunched': False}}
        reply = subprocess.CompletedProcess([], 0, json.dumps({'success': True, 'data': data}), '')
        with patch.object(run.subprocess, 'run', return_value=reply) as cli:
            with self.assertRaisesRegex(run.ExportError, r'^No active Penpot editor; use the standard connector first$'):
                self.invoke()
        self.assertEqual(cli.call_count, 1)
        self.assertFalse(self.output.exists())

    def test_revision_refuses_approval_existing_output_and_deliberate_evidence_paths_offline(self):
        with patch.object(run.subprocess, 'run') as cli:
            with self.assertRaisesRegex(run.ExportError, 'does not take an approval'):
                self.invoke('--deliberate-current', 'private.json')
            self.output.write_text('prior evidence', encoding='utf-8')
            with self.assertRaisesRegex(run.ExportError, r'^Revision output already exists$'):
                self.invoke()
            deliberate = self.root / 'deliberate-current'
            receipts = deliberate / 'receipts'
            receipts.mkdir(parents=True)
            with patch.object(run, 'DELIBERATE_ROOT', deliberate):
                with self.assertRaisesRegex(run.ExportError, 'outside the deliberate operation tree'):
                    run.main(['revision', str(self.manifest), str(receipts / 'not-a-receipt.json')])
            cli.assert_not_called()
        self.assertEqual(self.output.read_text(encoding='utf-8'), 'prior evidence')
        self.assertEqual(list(receipts.iterdir()), [])


@unittest.skipUnless(sys.platform == 'linux', 'Deliberate operations require the Linux worker')
class DeliberateCurrentTests(unittest.TestCase):
    def setUp(self):
        self.checkout = pathlib.Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.trust = self.checkout / '.local/penpot-export/deliberate-current'
        for name in ('approvals', 'history', 'outputs', 'receipts'):
            (self.trust / name).mkdir(parents=True)
        self.enterContext(patch.object(run, 'DELIBERATE_ROOT', self.trust, create=True))
        self.enterContext(patch.object(run, 'CHECKOUT_ROOT', self.checkout, create=True))
        self.cli = self.enterContext(patch.object(run, 'cli_result'))
        self.stdout = self.enterContext(patch('sys.stdout', io.StringIO()))
        self.operation = ident(888)
        self.manifest = self.checkout / 'current.json'
        self.spec = spec([row(1), row(2)], [ident(1), ident(2), ident(3)])
        self.old = self.trust / 'history' / 'prior-manifest.json'
        self.old.write_text(json.dumps(spec([row(4)], self.spec['exclude'])), encoding='utf-8')
        self.unknown = self.trust / 'history' / 'prior-outcomes.tsv'
        self.unknown.write_text(
            'outcome\tlabel\troot\twidth\theight\n'
            f'old-submit-unknown-no-retry\tboard A\t{ident(1)}\t2\t1\n'
            f'old-submit-unknown-no-retry\tboard B\t{ident(2)}\t2\t1\n'
            f'old-submit-unknown-no-retry\tboard C\t{ident(3)}\t2\t1\n', encoding='utf-8')
        self.output = self.trust / 'outputs' / self.operation
        self.receipt = self.trust / 'receipts' / (self.operation + '.json')
        self.approval = self.trust / 'approvals' / 'approved.json'
        self.token = dict(file=ident(900), project=ident(901), revn=42, modifiedMs=10)
        self.record = dict(kind='penpot-deliberate-current-v1', operationId=self.operation,
                           output=f'outputs/{self.operation}', revision=self.token,
                           history=dict(exclusionManifest=self.evidence(self.old),
                                        unknownEvidence=self.evidence(self.unknown),
                                        roots=[dict(row(1), line=2), dict(row(2), line=3)]))
        self.save_scope()

    @staticmethod
    def evidence(path):
        return dict(name=path.name, sha256=hashlib.sha256(path.read_bytes()).hexdigest())

    def save_approval(self):
        self.approval.write_text(json.dumps(self.record), encoding='utf-8')

    def save_scope(self):
        self.manifest.write_text(json.dumps(self.spec), encoding='utf-8')
        self.record['manifestSha256'] = hashlib.sha256(self.manifest.read_bytes()).hexdigest()
        self.save_approval()

    def invoke(self, action, *extra, approval='approved.json'):
        run.main([action, str(self.manifest), *map(str, extra), '--deliberate-current', approval])

    def test_exact_approved_plan_is_offline_and_leaves_all_evidence_unchanged(self):
        before = {p: p.read_bytes() for p in (self.old, self.unknown, self.manifest, self.approval)}
        with self.assertRaisesRegex(run.ExportError, 'previously addressed'):
            run.main(['plan', str(self.manifest)])
        self.invoke('plan')
        self.invoke('plan')  # Preflight reads; it never spends the approval.
        self.assertIn('2 boards; 1 page-scoped batches', self.stdout.getvalue())
        self.assertIn('only run consumes', self.stdout.getvalue())
        self.cli.assert_not_called()
        self.assertFalse(self.output.exists())
        self.assertFalse(self.receipt.exists())
        self.assertEqual({p: p.read_bytes() for p in before}, before)

    def fake_run(self, request):
        self.cli.return_value = {'active': True, 'runtime': {'browserLaunched': True}}
        with patch.object(run.time, 'sleep'), patch.object(run, 'browser_request', side_effect=request):
            self.invoke('run')

    def test_exact_run_claims_before_post_and_keeps_old_history_and_new_output_separate(self):
        historical = {p: p.read_bytes() for p in (self.old, self.unknown)}
        calls = []
        ids = [ident(1), ident(2)]
        raw = archive([(id_ + '.png', png()) for id_ in ids])

        def request(manifest, _source, op, **options):
            calls.append((op, options))
            self.assertEqual(manifest, self.spec)  # Exclusions were never removed to make it run.
            if op == 'revision':
                return dict(http=200, **self.token)
            if op == 'submit':
                receipt = json.loads(self.receipt.read_bytes())
                self.assertEqual(receipt['event'], 'reserved')
                self.assertEqual({k: receipt[k] for k in self.record}, self.record)
                self.assertEqual(receipt['approvalSha256'], self.evidence(self.approval)['sha256'])
                events = [json.loads(line) for line in (self.output / 'ledger.jsonl').read_text().splitlines()]
                self.assertEqual([event['event'] for event in events],
                                 ['deliberate-current', 'revision-baseline', 'submit-intent'])
                self.assertEqual(events[0]['operationId'], self.operation)
                self.assertEqual(events[1]['revn'], 42)
                return dict(http=200, id=ident(902), state='queued', backend='browser', total=2)
            if op == 'poll':
                return dict(http=200, id=ident(902), state='ended', done=2, total=2,
                            path='/assets/by-id/' + ident(903))
            return dict(http=200, zip=base64.b64encode(raw).decode(), bytes=len(raw))

        self.fake_run(request)
        self.cli.assert_called_once_with(['session', 'info'])
        self.assertEqual([op for op, _ in calls], ['revision', 'submit', 'poll', 'download', 'revision'])
        self.assertEqual(calls[0], ('revision', {}))
        self.assertEqual(calls[1], ('submit', dict(page=ident(100), ids=ids)))
        self.assertEqual(calls[-1], ('revision', dict(project=ident(901))))
        self.assertEqual({p: p.read_bytes() for p in historical}, historical)
        result = json.loads((self.output / 'manifest.json').read_bytes())
        self.assertEqual((result['revn'], result['count'], [board['id'] for board in result['boards']]),
                         (42, 2, ids))

    def test_plan_rejects_changes_to_the_approved_manifest_before_any_claim(self):
        approved = self.manifest.read_bytes()
        changes = (
            (b'penpot.example.invalid', b'other.example.invalid'),
            (ident(900).encode(), ident(906).encode()),
            (ident(100).encode(), ident(101).encode()),
            (ident(1).encode(), ident(4).encode()),
            (b'"width": 2', b'"width": 22'),
            (b', "' + ident(3).encode() + b'"', b''),
        )
        for old, new in changes:
            with self.subTest(field=old):
                self.manifest.write_bytes(approved.replace(old, new))
                with self.assertRaisesRegex(run.ExportError, 'manifest digest mismatch'):
                    self.invoke('plan')
        self.assertFalse(self.receipt.exists())
        self.cli.assert_not_called()

    def test_plan_rejects_dropped_old_exclusions_even_if_new_manifest_digest_matches(self):
        self.spec['exclude'].remove(ident(3))
        self.save_scope()
        with self.assertRaisesRegex(run.ExportError, 'retained exclusions or target'):
            self.invoke('plan')
        self.cli.assert_not_called()
        self.assertFalse(self.receipt.exists())

    def test_plan_checks_old_evidence_bytes_and_exact_root_reference(self):
        prior = self.unknown.read_bytes()
        self.unknown.write_bytes(prior + b'changed\n')
        with self.assertRaisesRegex(run.ExportError, 'Historical evidence digest mismatch'):
            self.invoke('plan')
        self.unknown.write_bytes(prior)
        self.record['history']['roots'][0]['line'] = 3  # Exists but is for the other root.
        self.save_approval()
        with self.assertRaisesRegex(run.ExportError, 'not an exact historical unknown row'):
            self.invoke('plan')
        self.record['history']['roots'][0].update(line=2, page=ident(101))
        self.save_approval()
        with self.assertRaisesRegex(run.ExportError, 'roots do not match the scope'):
            self.invoke('plan')
        self.cli.assert_not_called()
        self.assertFalse(self.receipt.exists())

    def test_digest_bound_row_still_needs_unknown_status_root_column_and_exact_width(self):
        prior = self.unknown.read_bytes()
        alterations = ((b'old-submit-unknown-no-retry', b'previously-verified'),
                       (f'board A\t{ident(1)}'.encode(), f'{ident(1)}\t{ident(4)}'.encode()),
                       (f'{ident(1)}\t2\t1'.encode(), f'{ident(1)}\t20\t1'.encode()))
        for old, new in alterations:
            with self.subTest(field=old):
                self.unknown.write_bytes(prior.replace(old, new, 1))
                self.record['history']['unknownEvidence'] = self.evidence(self.unknown)
                self.save_approval()
                with self.assertRaisesRegex(run.ExportError, 'not an exact historical unknown row'):
                    self.invoke('plan')
        self.assertFalse(self.receipt.exists())
        self.cli.assert_not_called()

    def test_only_bound_output_is_allowed_and_an_existing_output_is_not_reused(self):
        with self.assertRaisesRegex(run.ExportError, 'not an output argument'):
            self.invoke('run', self.output.with_name('different-output'))
        self.record['output'] = 'outputs/different-output'
        self.save_approval()
        with self.assertRaisesRegex(run.ExportError, 'does not bind the fixed output'):
            self.invoke('plan')
        self.record['output'] = f'outputs/{self.operation}'
        self.save_approval()
        self.output.mkdir()
        with self.assertRaisesRegex(run.ExportError, 'Output already exists'):
            self.invoke('run')
        self.cli.assert_not_called()
        self.assertFalse(self.receipt.exists())

    def test_unknown_submit_stays_spent_after_output_moves_and_approval_is_copied_or_replaced(self):
        calls = []

        def request(_manifest, _source, op, **_options):
            calls.append(op)
            if op == 'revision':
                return dict(http=200, **self.token)
            raise run.ExportError('synthetic unknown submit outcome')

        with self.assertRaisesRegex(run.ExportError, 'unknown submit outcome'):
            self.fake_run(request)
        self.assertEqual(calls, ['revision', 'submit'])
        self.assertFalse((self.output / 'manifest.json').exists())
        self.assertIn('"event": "stopped"', (self.output / 'ledger.jsonl').read_text())
        keep = self.receipt.read_bytes()
        moved = self.output.with_name('retained-output')
        self.output.rename(moved)
        self.approval.with_name('copy.json').write_bytes(self.approval.read_bytes())
        self.record['revision']['revn'] = 43
        self.save_approval()
        for name in ('approved.json', 'copy.json'):
            for action in ('plan', 'run'):
                with self.subTest(approval=name, action=action):
                    with self.assertRaisesRegex(run.ExportError, 'already consumed'):
                        self.invoke(action, approval=name)
        self.assertFalse(self.output.exists())
        self.assertEqual(self.receipt.read_bytes(), keep)
        self.cli.assert_called_once_with(['session', 'info'])

    def test_unreadable_receipt_is_still_spent(self):
        self.receipt.write_bytes(b'')
        with self.assertRaisesRegex(run.ExportError, 'already consumed'):
            self.invoke('run')
        self.record.update(operationId=ident(887), output=f'outputs/{ident(887)}')
        self.save_approval()
        with self.assertRaisesRegex(run.ExportError, 'Unreadable or invalid deliberate receipt'):
            self.invoke('run')
        self.cli.assert_not_called()
        self.assertFalse(self.output.exists())

    def test_changed_operation_id_and_overlapping_scope_stay_spent(self):
        self.cli.return_value = {'active': False}
        with self.assertRaisesRegex(run.ExportError, 'No active Penpot editor'):
            self.invoke('run')
        self.record.update(operationId=ident(887), output=f'outputs/{ident(887)}')
        self.record['revision']['revn'] = 43
        for rows, lines in (([row(1, page=101)], [2]), ([row(3), row(2), row(1)], [4, 3, 2])):
            with self.subTest(rows=rows):
                self.spec['boards'] = rows
                self.record['history']['roots'] = [dict(board, line=line) for board, line in zip(rows, lines)]
                self.save_scope()
                for action in ('plan', 'run'):
                    with self.assertRaisesRegex(run.ExportError, 'overlaps a consumed deliberate scope'):
                        self.invoke(action)
        self.assertEqual(list(self.receipt.parent.iterdir()), [self.receipt])
        self.cli.assert_called_once_with(['session', 'info'])

    def test_receipt_must_bind_its_name_and_scope_to_a_well_formed_approval(self):
        invalid = dict(event='reserved', time='2027-01-02T00:00:00+00:00',
                       scope=dict(origin=self.spec['origin'], file=ident(900), page=ident(100),
                                  roots=[ident(3)]),
                       approvalSha256=self.evidence(self.approval)['sha256'], **self.record)
        self.record.update(operationId=ident(887), output=f'outputs/{ident(887)}')
        self.save_approval()
        matching_scope = dict(invalid['scope'], roots=[ident(1), ident(2)])
        bad_fields = ({}, {'scope': dict(matching_scope, file=ident(906))},
                      {'scope': dict(matching_scope, page=ident(101))}, {'output': 'outputs/unbound'},
                      {'history': None}, {'revision': None}, {'manifestSha256': 'wrong'},
                      {'approvalSha256': None}, {'time': 'invalid+00:00'})
        for fields in bad_fields:
            with self.subTest(fields=fields):
                # Put the requested roots out of the stored scope where possible; corruption is
                # not an excuse to consider any operation unspent.
                entry = invalid | ({'scope': matching_scope} if fields else {}) | fields
                self.receipt.write_text(json.dumps(entry), encoding='utf-8')
                with self.assertRaisesRegex(run.ExportError, 'Unreadable or invalid deliberate receipt'):
                    self.invoke('plan')
        self.receipt.write_text(json.dumps(invalid | {'scope': matching_scope}), encoding='utf-8')
        self.receipt.rename(self.receipt.with_name(ident(889) + '.json'))
        with self.assertRaisesRegex(run.ExportError, 'Unreadable or invalid deliberate receipt'):
            self.invoke('run')
        self.cli.assert_not_called()

    def test_alternate_approval_paths_and_symlinked_receipt_directory_are_refused(self):
        with self.assertRaisesRegex(run.ExportError, 'Expected an evidence filename'):
            self.invoke('plan', approval='approvals/approved.json')
        alternate = self.checkout / 'alternate-receipts'
        self.receipt.parent.rename(alternate)
        self.receipt.parent.symlink_to(alternate, target_is_directory=True)
        with self.assertRaisesRegex(run.ExportError, 'noncanonical deliberate evidence directory'):
            self.invoke('run')
        self.assertEqual(list(alternate.iterdir()), [])
        self.cli.assert_not_called()

    def test_concurrent_claim_is_never_replaced_after_offline_check(self):
        open_ = os.open

        def competing_claim(path, *args, **kwargs):
            if path == self.receipt.name and args[0] & os.O_EXCL:
                self.receipt.write_bytes(b'other runner reserved this operation')
            return open_(path, *args, **kwargs)

        with patch.object(run.os, 'open', side_effect=competing_claim):
            with self.assertRaisesRegex(run.ExportError, 'already consumed'):
                self.invoke('run')
        self.assertEqual(self.receipt.read_bytes(), b'other runner reserved this operation')
        self.cli.assert_not_called()

    def test_two_preflighted_overlapping_runs_cannot_both_reserve(self):
        import fcntl

        self.cli.return_value = {'active': False}
        self.approval.with_name('other.json').write_text(
            json.dumps(self.record | dict(operationId=ident(887), output=f'outputs/{ident(887)}')),
            encoding='utf-8')
        barrier = threading.Barrier(2, timeout=5)
        lock = fcntl.flock

        def lock_after_both_preflights(fd, mode):
            barrier.wait()
            return lock(fd, mode)

        def reserve(name):
            try:
                self.invoke('run', approval=name)
            except run.ExportError as error:
                return str(error)
            self.fail('Synthetic unavailable editor must stop the runner')

        with patch.object(fcntl, 'flock', side_effect=lock_after_both_preflights):
            with concurrent.futures.ThreadPoolExecutor(2) as workers:
                outcomes = set(workers.map(reserve, ('approved.json', 'other.json')))
        self.assertEqual(outcomes, {'No active Penpot editor; use the standard connector first',
                                    'Requested root overlaps a consumed deliberate scope; reconcile its receipt'})
        self.assertEqual(len(list(self.receipt.parent.iterdir())), 1)
        self.cli.assert_called_once_with(['session', 'info'])

    def test_failed_receipt_file_sync_never_connects_and_keeps_the_claim(self):
        directories = [self.receipt.parent, self.trust, self.trust.parent, self.trust.parent.parent, self.checkout]
        names = {path.stat().st_ino: path.name for path in directories}
        synced = []

        def fail_file_sync(fd):
            metadata = os.fstat(fd)
            if stat.S_ISDIR(metadata.st_mode):
                synced.append(names[metadata.st_ino])
            else:
                synced.append('file')
                raise OSError('synthetic failed receipt sync')

        with patch.object(run.os, 'fsync', side_effect=fail_file_sync):
            with self.assertRaisesRegex(OSError, 'failed receipt sync'):
                self.invoke('run')
        self.assertEqual(synced, ['file', 'receipts', 'deliberate-current', 'penpot-export', '.local', self.checkout.name])
        with self.assertRaisesRegex(run.ExportError, 'already consumed'):
            self.invoke('run')
        self.cli.assert_not_called()
        self.assertFalse(self.output.exists())

    def test_unsupported_ancestor_sync_stops_before_browser_and_keeps_the_claim(self):
        ancestor = self.trust.parent.stat().st_ino
        sync = os.fsync

        def fail_ancestor_sync(fd):
            if os.fstat(fd).st_ino == ancestor:
                raise OSError(errno.ENOTSUP, 'synthetic directory sync unavailable')
            return sync(fd)

        with patch.object(run.os, 'fsync', side_effect=fail_ancestor_sync):
            with self.assertRaisesRegex(OSError, 'directory sync unavailable'):
                self.invoke('run')
        with self.assertRaisesRegex(run.ExportError, 'already consumed'):
            self.invoke('run')
        self.cli.assert_not_called()
        self.assertFalse(self.output.exists())

    def test_different_current_revision_spends_operation_without_any_post(self):
        calls = []

        def request(_manifest, _source, op, **_options):
            calls.append(op)
            return dict(http=200, **(self.token | {'modifiedMs': 11}))

        with self.assertRaisesRegex(run.ExportError, 'Current revision does not match'):
            self.fake_run(request)
        self.assertEqual(calls, ['revision'])
        self.assertTrue(self.receipt.is_file())
        self.assertFalse((self.output / 'manifest.json').exists())
        with self.assertRaisesRegex(run.ExportError, 'already consumed'):
            self.invoke('plan')


class ExportBytesTests(unittest.TestCase):
    def test_exact_membership_preserves_png_bytes_and_rejects_wrong_width(self):
        name, blob = ident(1)+'.png', png()
        raw = archive([(name, blob)])
        [(actual, data, meta)] = run.inspect_zip(raw, [row(1)])
        self.assertEqual((actual, data, meta['width'], meta['height']), (name, blob, 2, 1))
        with self.assertRaisesRegex(run.ExportError, 'Board width'):
            run.inspect_zip(raw, [row(1, width=3)])
        for members in ([(name, blob), ('../x.png', blob)], [(name, blob), (name, blob)], []):
            with self.subTest(count=len(members)), self.assertRaisesRegex(run.ExportError, 'entry set'):
                run.inspect_zip(archive(members), [row(1)])

    def test_png_signature_crc_pixel_length_and_row_filters(self):
        blob = bytearray(png())
        blob[16] ^= 1
        for data, error in ((b'not PNG', 'signature'), (blob, 'CRC'), (png(b'\0'), 'pixel stream'),
                            (png(b'\x05\0\0\0\0\0\0'), 'row filter'), (png()+b'\0', 'PNG end')):
            with self.subTest(error=error), self.assertRaisesRegex(run.ExportError, error):
                run.validate_png(data)

    def test_zip_does_not_accept_a_nul_truncated_member_name(self):
        name = ident(1)+'.png'
        raw = archive([(name+'-junk', png())]).replace((name+'-junk').encode(), (name+'\0junk').encode())
        with self.assertRaisesRegex(run.ExportError, 'entry set'):
            run.inspect_zip(raw, [row(1)])

    def test_png_rejects_an_unknown_critical_chunk_with_valid_crc(self):
        blob = png()
        with self.assertRaisesRegex(run.ExportError, 'Unknown critical'):
            run.validate_png(blob[:33]+chunk(b'ABCD', b'')+blob[33:])


class ExportRunTests(unittest.TestCase):
    def export(self, mode):
        manifest = spec([row(n) for n in range(1, 6)])
        wanted = run.plan(manifest)
        calls, posted = [], []
        revision_number = 42

        def request(op, **args):
            nonlocal revision_number
            calls.append(op)
            token = dict(http=200, file=ident(900), project=ident(901), revn=revision_number, modifiedMs=10)
            if op == 'revision':
                return token
            if op == 'submit':
                ledger = [json.loads(line) for line in (out/'ledger.jsonl').read_text().splitlines()]
                self.assertEqual(ledger[-1]['event'], 'submit-intent')
                self.assertEqual(ledger[-1]['ids'], args['ids'])
                posted.append(args['ids'])
                if mode == 'unknown':
                    raise run.ExportError('submit: browser command timed out')
                if mode == 'malformed-ack':
                    return dict(http=200, id=ident(902))
                return dict(http=200, id=ident(902), state='queued', backend='browser', total=len(args['ids']))
            if op == 'poll':
                return dict(http=200, id=ident(902), state='ended', done=len(posted[-1]),
                            total=len(posted[-1]), path='/assets/by-id/'+ident(903))
            self.assertEqual(op, 'download')
            if mode == 'changed':
                revision_number += 1
            raw = archive([(id_+'.png', png()) for id_ in posted[-1]])
            return dict(http=200, zip=base64.b64encode(raw).decode(), bytes=len(raw))

        with tempfile.TemporaryDirectory() as temp, patch.object(run.time, 'sleep'):
            out = pathlib.Path(temp) / 'new-batch'
            write = run.write_new

            def interrupted_write(path, data):
                if path.name == ident(2)+'.png':
                    write(path, data[:8])
                    raise OSError('synthetic disk failure')
                write(path, data)

            if mode == 'valid':
                self.assertEqual(run.run_export(request, out, manifest, wanted), 5)
                self.assertEqual(list(map(len, posted)), [4, 1])
                self.assertEqual(calls, ['revision', *(['submit', 'poll', 'download', 'revision'] * 2)])
                summary = json.loads((out/'manifest.json').read_text())
                self.assertEqual((summary['count'], summary['revn']), (5, 42))
                self.assertEqual((out/'png'/(ident(1)+'.png')).read_bytes(), png())
            elif mode == 'partial-write':
                with patch.object(run, 'write_new', side_effect=interrupted_write), self.assertRaises(OSError):
                    run.run_export(request, out, manifest, wanted)
                self.assertEqual(len(posted), 1)
                self.assertTrue((out/'batch-01.zip').is_file())
                self.assertFalse((out/'manifest.json').exists())
                self.assertIn('"event": "stopped"', (out/'ledger.jsonl').read_text())
                self.assertNotIn('"event": "verified"', (out/'ledger.jsonl').read_text())
            else:
                message = {'changed': 'Revision changed', 'unknown': 'timed out',
                           'malformed-ack': 'Unexpected submit response'}[mode]
                with self.assertRaisesRegex(run.ExportError, message):
                    run.run_export(request, out, manifest, wanted)
                self.assertEqual(len(posted), 1)
                self.assertFalse((out/'manifest.json').exists())
                self.assertEqual(list((out/'png').iterdir()), [])
                self.assertEqual((out/'batch-01.zip').exists(), mode == 'changed')
                self.assertIn('"event": "stopped"', (out/'ledger.jsonl').read_text())
                if mode == 'malformed-ack':
                    ledger = [json.loads(line) for line in (out/'ledger.jsonl').read_text().splitlines()]
                    self.assertEqual(ledger[-2]['event'], 'submitted')
                    self.assertEqual(ledger[-2]['jobId'], ident(902))
            with self.assertRaises(FileExistsError):
                run.run_export(request, out, manifest, wanted)

    def test_complete_run_is_sequential_and_read_back(self):
        self.export('valid')

    def test_changed_revision_keeps_raw_zip_and_stops_before_next_submit(self):
        self.export('changed')

    def test_unknown_submit_keeps_intent_and_never_resubmits(self):
        self.export('unknown')

    def test_malformed_submit_ack_keeps_job_id_but_does_not_poll_or_resubmit(self):
        self.export('malformed-ack')

    def test_partial_png_write_does_not_certify_the_batch_in_the_ledger(self):
        self.export('partial-write')
