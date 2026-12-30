"""Synthetic exporter checks; no browser, session, network or retained assets."""

import base64
import io
import json
import pathlib
import struct
import subprocess
import tempfile
import unittest
import warnings
import zipfile
import zlib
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
