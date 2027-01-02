"""Run the verified Penpot editor export protocol without retaining browser state."""

import argparse
import base64
import collections
import datetime
import hashlib
import io
import ipaddress
import json
import os
import pathlib
import re
import stat
import struct
import subprocess
import sys
import time
import urllib.parse
import zipfile
import zlib
from http import HTTPStatus


BATCH_SIZE = 4
MAX_BOARD_WIDTH = 15000
HTTP_STATUS_LIMIT = 600
JS_MAX_SAFE_INTEGER = 2**53 - 1
ZIP_LIMIT = 8 * 1024 * 1024
PNG_LIMIT = 12 * 1024 * 1024
PNG_SIGNATURE = b'\x89PNG\r\n\x1a\n'
UUID_PATTERN = r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}'
REQUEST_MARKER = '/* PENPOT_EXPORT_REQUEST */ null'
CLI = ['agent-browser', '--session', 'penpot-editor', '--restore-save', 'never', '--json']
# Only fixed codes emitted by browser.js may cross the diagnostics boundary.
COMMON_BROWSER_ERRORS = {'editor-origin-file-guard', 'fetch-TimeoutError', 'fetch-AbortError',
                         'fetch-TypeError', 'unexpected-client-error'}
TRANSIT_ERRORS = {'request-guard', 'transit-map', 'transit-content-type', 'invalid-response-json'}
ASSET_ERRORS = {'asset-uri', 'asset-guard'}
BROWSER_ERRORS = {
    'revision': TRANSIT_ERRORS | {'revision-schema', 'revision-metadata-schema'},
    'submit': TRANSIT_ERRORS | {'job-schema'},
    'poll': TRANSIT_ERRORS | ASSET_ERRORS | {'job-schema'},
    'download': ASSET_ERRORS | {'zip-content-type', 'zip-body', 'zip-byte-limit'},
}
CHECKOUT_ROOT = pathlib.Path(__file__).resolve().parents[2]
DELIBERATE_ROOT = CHECKOUT_ROOT / '.local/penpot-export/deliberate-current'
DELIBERATE_KIND = 'penpot-deliberate-current-v1'
APPROVAL_FIELDS = {'kind', 'operationId', 'output', 'revision', 'manifestSha256', 'history'}
SPENT_OPERATION = 'Deliberate operation already consumed; reconcile its receipt'
INVALID_RECEIPT = 'Unreadable or invalid deliberate receipt; reconcile before running'
INPUT_LIMIT = 256 * 1024


class ExportError(ValueError):
    """An error safe to report without echoing inputs or upstream response bodies."""


def require(ok, message):
    if not ok:
        raise ExportError(message)


def id_ok(value):
    return isinstance(value, str) and re.fullmatch(UUID_PATTERN, value) is not None


def digest_ok(value):
    return isinstance(value, str) and re.fullmatch(r'[a-f0-9]{64}', value) is not None


def origin_ok(value):
    if not isinstance(value, str) or not re.fullmatch(r'https?://[a-z0-9.\[\]:-]+', value):
        return False
    try:
        url = urllib.parse.urlsplit(value)
        default = 443 if url.scheme == 'https' else 80
        host, port = url.hostname, url.port
        if not host or port in (0, default):
            return False
        if url.netloc.startswith('['):
            host = f'[{ipaddress.IPv6Address(host).compressed}]'
        elif re.fullmatch(r'(?:[0-9]+|0x[0-9a-f]*)', host.rstrip('.').rsplit('.', 1)[-1]):
            # Browsers treat a numeric final label as an IPv4 address, not a DNS name.
            host = str(ipaddress.IPv4Address(host))
        return url.netloc == host + (f':{port}' if port else '')
    except ValueError:
        return False


def unique_fields(pairs):
    fields = dict(pairs)
    require(len(fields) == len(pairs), 'Duplicate manifest field')
    return fields


def bounded_bytes(stream, label):
    raw = stream.read(INPUT_LIMIT + 1)
    require(len(raw) <= INPUT_LIMIT, f'{label} is too large')
    return raw


def read_bounded(path, label):
    with path.open('rb') as input_file:
        return bounded_bytes(input_file, label)


def parse_json(raw, label):
    try:
        return json.loads(raw, object_pairs_hook=unique_fields)
    except ExportError:
        raise
    except (ValueError, RecursionError):
        raise ExportError(f'Invalid {label} JSON') from None


def plan(spec, *, deliberate=False, revision_only=False):
    require(isinstance(spec, dict) and set(spec) == {'origin', 'file', 'boards', 'exclude'},
            'Expected origin, file, boards and exclude in the manifest')
    require(origin_ok(spec['origin']) and id_ok(spec['file']), 'Invalid editor origin or file UUID')
    excluded = spec['exclude']
    require(isinstance(excluded, list) and all(map(id_ok, excluded)), 'Invalid excluded board UUIDs')
    boards = spec['boards']
    require(isinstance(boards, list) and 1 <= len(boards) <= 512, 'Expected 1–512 boards')
    groups, seen, excluded = collections.defaultdict(list), set(), set(excluded)
    for row in boards:
        require(isinstance(row, dict) and {'page', 'id'} <= row.keys() <= {'page', 'id', 'width'},
                'Expected page and id, with optional width, for each board')
        require(id_ok(row['page']) and id_ok(row['id']), 'Invalid page or board UUID')
        require(row['id'] not in seen and (deliberate or revision_only or row['id'] not in excluded),
                'Duplicate or previously addressed board')
        if deliberate:
            require(row['id'] in excluded and type(row.get('width')) is int,
                    'Deliberate boards need an existing exclusion and an exact width')
        width = row.get('width')
        require(width is None or (type(width) is int and 1 <= width <= MAX_BOARD_WIDTH), 'Invalid board width')
        groups[row['page']].append(row)
        seen.add(row['id'])
    return [group[i:i+BATCH_SIZE] for group in groups.values()
            for i in range(0, len(group), BATCH_SIZE)]


def evidence_dir(name):
    path = DELIBERATE_ROOT / name
    require(path.is_dir() and path.resolve() == path, 'Missing or noncanonical deliberate evidence directory')
    return path


def evidence_name_ok(value):
    return isinstance(value, str) and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,127}', value) is not None


def read_evidence(directory, name, label):
    require(evidence_name_ok(name), 'Expected an evidence filename, not a path')
    path = evidence_dir(directory) / name
    require(stat.S_ISREG(path.lstat().st_mode), 'Expected a regular deliberate evidence file')
    return read_bounded(path, label)


def require_absent(path, message):
    try:
        path.lstat()
    except FileNotFoundError:
        return
    raise ExportError(message)


def read_history(descriptor):
    raw = read_evidence('history', descriptor['name'], 'Historical evidence')
    require(descriptor['sha256'] == digest(raw), 'Historical evidence digest mismatch')
    return raw


def history_refs(history):
    require(isinstance(history, dict) and set(history) == {'exclusionManifest', 'unknownEvidence', 'roots'},
            'Invalid historical provenance')
    for key in ('exclusionManifest', 'unknownEvidence'):
        descriptor = history[key]
        require(isinstance(descriptor, dict) and set(descriptor) == {'name', 'sha256'}
                and evidence_name_ok(descriptor['name']) and digest_ok(descriptor['sha256']),
                'Invalid historical evidence reference')
    roots = history['roots']
    require(isinstance(roots, list) and 1 <= len(roots) <= BATCH_SIZE, 'Invalid historical roots')
    for root in roots:
        require(isinstance(root, dict) and set(root) == {'page', 'id', 'width', 'line'}
                and id_ok(root['page']) and id_ok(root['id'])
                and type(root['width']) is int and 1 <= root['width'] <= MAX_BOARD_WIDTH
                and type(root['line']) is int and root['line'] >= 1, 'Invalid historical root reference')
    return roots


def validate_history(history, spec):
    roots = history_refs(history)
    old_bytes = read_history(history['exclusionManifest'])
    old = parse_json(old_bytes, 'historical exclusion manifest')
    require(isinstance(old, dict) and all(old.get(key) == spec[key] for key in ('origin', 'file', 'exclude')),
            'Historical exclusion manifest does not match the retained exclusions or target')
    lines = read_history(history['unknownEvidence']).splitlines()
    require(len(roots) == len(spec['boards']), 'Historical roots do not match the scope')
    for root, board in zip(roots, spec['boards']):
        require(all(root[key] == board[key] for key in ('page', 'id', 'width')),
                'Historical roots do not match the scope')
        line = root['line']
        require(line <= len(lines), 'Invalid historical evidence line')
        columns = lines[line - 1].split(b'\t')
        require(len(columns) == 5 and columns[0] == b'old-submit-unknown-no-retry'
                and columns[2] == board['id'].encode('ascii') and columns[3] == str(board['width']).encode('ascii'),
                'Evidence line is not an exact historical unknown row')


def expected_revision_ok(token, file_id):
    return (isinstance(token, dict) and set(token) == {'file', 'project', 'revn', 'modifiedMs'}
            and token['file'] == file_id and id_ok(token['project'])
            and all(type(token[key]) is int and token[key] >= 0 for key in ('revn', 'modifiedMs')))


def deliberate_preflight(name, raw_manifest, spec):
    require(sys.platform == 'linux', 'Deliberate operations require the Linux worker')
    raw = read_evidence('approvals', name, 'Approval')
    approval = parse_json(raw, 'approval')
    require(isinstance(approval, dict) and set(approval) == APPROVAL_FIELDS and approval['kind'] == DELIBERATE_KIND,
            'Invalid deliberate approval record')
    operation = approval['operationId']
    require(id_ok(operation), 'Invalid deliberate operation UUID')
    receipt = evidence_dir('receipts') / (operation + '.json')
    output = evidence_dir('outputs') / operation
    scope = dict(origin=spec['origin'], file=spec['file'], page=spec['boards'][0]['page'],
                 roots=sorted(board['id'] for board in spec['boards']))
    directory_fd = os.open(receipt.parent, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        require_unspent(directory_fd, receipt.name, scope)
    finally:
        os.close(directory_fd)
    require(approval['output'] == f'outputs/{operation}', 'Deliberate approval does not bind the fixed output')
    require_absent(output, 'Output already exists; reconcile its ledger')
    require(approval['manifestSha256'] == digest(raw_manifest), 'Deliberate manifest digest mismatch')
    require(expected_revision_ok(approval['revision'], spec['file']), 'Invalid approved revision metadata')
    validate_history(approval['history'], spec)
    return approval, digest(raw), output, receipt, scope


def read_consumed_scope(directory_fd, name):
    try:
        id_, suffix = name[:-5], name[-5:]
        require(suffix == '.json' and id_ok(id_), INVALID_RECEIPT)
        flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
        fd = os.open(name, flags, dir_fd=directory_fd)
        with os.fdopen(fd, 'rb') as stream:
            require(stat.S_ISREG(os.fstat(fd).st_mode), INVALID_RECEIPT)
            entry = parse_json(bounded_bytes(stream, 'Receipt'), 'receipt')
        fields = APPROVAL_FIELDS | {'time', 'event', 'approvalSha256', 'scope'}
        require(isinstance(entry, dict) and set(entry) == fields and entry['kind'] == DELIBERATE_KIND
                and entry['event'] == 'reserved' and entry['operationId'] == id_, INVALID_RECEIPT)
        scope = entry['scope']
        require(isinstance(scope, dict) and set(scope) == {'origin', 'file', 'page', 'roots'}, INVALID_RECEIPT)
        roots = scope['roots']
        require(origin_ok(scope['origin']) and id_ok(scope['file']) and id_ok(scope['page'])
                and isinstance(roots, list) and 1 <= len(roots) <= BATCH_SIZE and all(map(id_ok, roots))
                and roots == sorted(set(roots)), INVALID_RECEIPT)
        require(entry['output'] == f'outputs/{id_}' and expected_revision_ok(entry['revision'], scope['file'])
                and digest_ok(entry['manifestSha256']) and digest_ok(entry['approvalSha256']), INVALID_RECEIPT)
        timestamp = entry['time']
        require(isinstance(timestamp, str) and timestamp.endswith('+00:00')
                and datetime.datetime.fromisoformat(timestamp).tzinfo == datetime.timezone.utc, INVALID_RECEIPT)
        refs = history_refs(entry['history'])
        require(sorted(ref['id'] for ref in refs) == roots and all(ref['page'] == scope['page'] for ref in refs),
                INVALID_RECEIPT)
        return scope
    except (OSError, ValueError):
        raise ExportError(INVALID_RECEIPT) from None


def require_unspent(directory_fd, receipt_name, scope):
    entries = os.listdir(directory_fd)
    require(receipt_name not in entries, SPENT_OPERATION)
    for name in entries:
        prior = read_consumed_scope(directory_fd, name)
        same_file = prior['origin'] == scope['origin'] and prior['file'] == scope['file']
        # A manifest treats a root UUID as unique per file; changing its page or width cannot reset it.
        require(not same_file or set(prior['roots']).isdisjoint(scope['roots']),
                'Requested root overlaps a consumed deliberate scope; reconcile its receipt')


def sync_receipt_directories(directory_fd, directory):
    os.fsync(directory_fd)
    # Sync each containing entry, including directories just provisioned by the operator.
    for ancestor in directory.parents:
        fd = os.open(ancestor, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)
        if ancestor == CHECKOUT_ROOT:
            break


def reserve_deliberate(approval, approval_hash, receipt, scope):
    import fcntl

    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    evidence = dict(time=now, event='reserved', approvalSha256=approval_hash, scope=scope, **approval)
    payload = (json.dumps(evidence, indent=2) + '\n').encode('utf-8')
    directory_fd = os.open(receipt.parent, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fcntl.flock(directory_fd, fcntl.LOCK_EX)
        # Scanning and creating one receipt under the same lock reserves ID and roots together.
        require_unspent(directory_fd, receipt.name, scope)
        try:
            flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL
            fd = os.open(receipt.name, flags, 0o400, dir_fd=directory_fd)
        except FileExistsError:
            raise ExportError(SPENT_OPERATION) from None
        try:
            with os.fdopen(fd, 'wb') as stream:
                stream.write(payload)
                stream.flush()
                os.fsync(stream.fileno())
        finally:
            # A partial or failed reservation is also spent. Never remove the claim.
            sync_receipt_directories(directory_fd, receipt.parent)
    finally:
        os.close(directory_fd)
    return {key: evidence[key] for key in ('operationId', 'manifestSha256', 'approvalSha256')}


def cli_result(arguments, source=None, timeout=24):
    label = arguments[0]
    try:
        command = subprocess.run([*CLI, *arguments], input=source, capture_output=True,
                                 encoding='utf-8', timeout=timeout, check=False)
    except subprocess.TimeoutExpired:
        raise ExportError(f'{label}: browser command timed out') from None
    except (OSError, UnicodeError):
        raise ExportError(f'{label}: browser CLI unavailable or invalid response') from None
    require(command.returncode == 0, f'{label}: browser CLI exited {command.returncode}')
    try:
        reply = json.loads(command.stdout)
    except (ValueError, RecursionError):
        raise ExportError(f'{label}: invalid CLI response') from None
    require(isinstance(reply, dict) and reply.get('success') is True, f'{label}: browser CLI failed')
    data = reply.get('data')
    require(isinstance(data, dict), f'{label}: invalid CLI data')
    return data


def browser_request(spec, source, op, timeout=24, **args):
    require(isinstance(op, str) and op in BROWSER_ERRORS, 'Invalid browser operation')
    request = dict(origin=spec['origin'], file=spec['file'], op=op, **args)
    rendered = source.replace(REQUEST_MARKER, json.dumps(request), 1)
    reply = cli_result(['eval', '--stdin'], rendered, timeout).get('result')
    invalid = f'{op}: invalid browser result'
    require(isinstance(reply, dict), invalid)
    if reply.keys() == {'error'}:
        code = reply['error']
        if isinstance(code, str) and (code in COMMON_BROWSER_ERRORS or code in BROWSER_ERRORS[op]):
            raise ExportError(f'{op}: {code}')
    status = reply.get('http')
    require('error' not in reply and type(status) is int and HTTPStatus.CONTINUE <= status < HTTP_STATUS_LIMIT,
            invalid)
    require(HTTPStatus.OK <= status < HTTPStatus.MULTIPLE_CHOICES, f'{op}: HTTP {status}')
    return reply


def revision(request, file_id, project=None):
    result = request('revision', **({'project': project} if project else {}))
    require(result.get('file') == file_id and id_ok(result.get('project')), 'Wrong revision target')
    require(all(type(result.get(key)) is int and 0 <= result[key] <= JS_MAX_SAFE_INTEGER
                for key in ('revn', 'modifiedMs')),
            'Invalid revision metadata')
    return {key: result[key] for key in ('file', 'project', 'revn', 'modifiedMs')}


def record(output, event, **details):
    line = dict(time=datetime.datetime.now(datetime.timezone.utc).isoformat(), event=event, **details)
    with (output / 'ledger.jsonl').open('a', encoding='utf-8') as ledger:
        ledger.write(json.dumps(line) + '\n')
        ledger.flush()
        os.fsync(ledger.fileno())


def write_new(path, data):
    with path.open('xb') as stream:
        stream.write(data)


def validate_png(data):
    require(data.startswith(PNG_SIGNATURE), 'Invalid PNG signature')
    offset, dimensions, idat, ended = 8, None, [], False
    palette, idat_closed = False, False
    while offset < len(data):
        require(len(data)-offset >= 12, 'Truncated PNG chunk')
        size, kind = struct.unpack_from('>I4s', data, offset)
        require(offset+12+size <= len(data), 'PNG chunk outside file')
        chunk = data[offset+8:offset+8+size]
        crc = struct.unpack_from('>I', data, offset+8+size)[0]
        require(zlib.crc32(chunk, zlib.crc32(kind)) == crc, 'PNG CRC mismatch')
        require(re.fullmatch(rb'[A-Za-z]{2}[A-Z][A-Za-z]', kind), 'Invalid PNG chunk name')
        if kind[:1].isupper():
            require(kind in (b'IHDR', b'PLTE', b'IDAT', b'IEND'), 'Unknown critical PNG chunk')
        if offset == 8 or kind == b'IHDR':
            require(offset == 8 and kind == b'IHDR' and size == 13, 'Unexpected IHDR')
            width, height, depth, color, compression, filters, interlace = struct.unpack('>IIBBBBB', chunk)
            require(0 < width <= 15000 and 0 < height <= 15000 and width*height <= 28_000_000,
                    'PNG size out of bounds')
            require((depth, color) in ((8, 2), (8, 6)) and (compression, filters, interlace) == (0, 0, 0),
                    'Unexpected Chromium PNG format')
            dimensions = (width, height, 1 + width*(4 if color == 6 else 3))
        offset += size+12
        if kind == b'PLTE':
            require(not palette and not idat and 3 <= size <= 768 and size % 3 == 0,
                    'Invalid PNG palette')
            palette = True
        if kind == b'IDAT':
            require(not idat_closed, 'Nonconsecutive PNG data chunks')
            idat.append(chunk)
        elif idat:
            idat_closed = True
        if kind == b'IEND':
            require(size == 0 and offset == len(data), 'Invalid PNG end')
            ended = True
            break
    require(dimensions and ended and idat, 'Incomplete PNG structure')
    width, height, row = dimensions
    decoder = zlib.decompressobj()
    try:
        pixels = decoder.decompress(b''.join(idat), row*height+1)
    except zlib.error:
        raise ExportError('Invalid PNG compressed data') from None
    require(decoder.eof and not decoder.unused_data and not decoder.unconsumed_tail
            and len(pixels) == row*height, 'PNG pixel stream length mismatch')
    require(all(value <= 4 for value in pixels[::row]), 'Invalid PNG row filter')
    return width, height


def inspect_zip(raw, rows):
    expected = {row['id']+'.png' for row in rows}
    try:
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            members = archive.infolist()
            names = [entry.orig_filename for entry in members]
            require(len(names) == len(expected) and set(names) == expected, 'ZIP entry set mismatch')
            by_name = {entry.orig_filename: entry for entry in members}
            result = []
            for row in rows:
                name = row['id']+'.png'
                entry = by_name[name]
                require(entry.compress_type in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED), 'Unsupported ZIP compression')
                require(0 < entry.file_size <= PNG_LIMIT, 'Invalid ZIP member size')
                with archive.open(entry) as member:
                    blob = member.read(PNG_LIMIT + 1)
                require(0 < len(blob) <= PNG_LIMIT, 'Invalid extracted PNG size')
                width, height = validate_png(blob)
                require(row.get('width') in (None, width), 'Board width does not match the manifest')
                result.append((name, blob, dict(id=row['id'], page=row['page'], width=width,
                                                height=height, bytes=len(blob), sha256=digest(blob))))
            return result
    except (zipfile.BadZipFile, RuntimeError, NotImplementedError, EOFError, UnicodeError, zlib.error):
        raise ExportError('Invalid or unsupported ZIP member') from None


def digest(blob):
    return hashlib.sha256(blob).hexdigest()


def fetch_batch(request, output, rows, batch, token):
    page, ids = rows[0]['page'], [row['id'] for row in rows]
    record(output, 'submit-intent', batch=batch, page=page, ids=ids, revn=token['revn'])
    job = request('submit', page=page, ids=ids)
    job_id = job.get('id')
    require(id_ok(job_id), 'Missing export job UUID; reconcile the submit intent before retrying')
    record(output, 'submitted', batch=batch, jobId=job_id, http=job['http'])
    require(job.get('total') == len(ids) and job.get('backend') == 'browser'
            and job.get('state') in ('queued', 'running', 'ended'), 'Unexpected submit response')
    deadline = time.monotonic() + 45
    while True:
        require(deadline - time.monotonic() > 2, 'Export job exceeded the poll budget')
        time.sleep(2)
        remaining = deadline - time.monotonic()
        require(remaining > 0, 'Export job exceeded the poll budget')
        job = request('poll', id=job_id, timeout=min(24, remaining))
        require(job.get('id') == job_id, 'Wrong export job response')
        state = job.get('state')
        require(state in ('queued', 'running', 'ended', 'error', 'cancelled'), 'Unexpected job state')
        record(output, 'poll', batch=batch, jobId=job_id, http=job['http'], state=state)
        if state == 'ended':
            break
        require(state in ('queued', 'running'), 'Export job stopped without a result')
    require(job.get('done') == len(ids) and job.get('total') == len(ids), 'Unexpected export job counts')
    path = job.get('path')
    require(isinstance(path, str) and re.fullmatch(rf'/assets/by-id/{UUID_PATTERN}', path),
            'Invalid export asset path')
    downloaded = request('download', path=path)
    encoded, count = downloaded.get('zip'), downloaded.get('bytes')
    require(type(count) is int and 0 < count <= ZIP_LIMIT and isinstance(encoded, str),
            'Invalid ZIP transfer size')
    require(len(encoded) == 4*((count+2)//3), 'ZIP transfer length mismatch')
    try:
        raw = base64.b64decode(encoded, validate=True)
    except ValueError:
        raise ExportError('Invalid ZIP encoding') from None
    require(len(raw) == count, 'ZIP transfer length mismatch')
    write_new(output / f'batch-{batch:02}.zip', raw)
    records = inspect_zip(raw, rows)
    require(revision(request, token['file'], token['project']) == token,
            'Revision changed; ZIP retained without verified PNGs for this batch')
    for name, blob, entry in records:
        write_new(output / 'png' / name, blob)
        entry.update(jobId=job_id, revn=token['revn'])
        written = (output / 'png' / name).read_bytes()
        require(len(written) == entry['bytes'] and digest(written) == entry['sha256'], 'PNG read-back hash mismatch')
    entries = [entry for _, _, entry in records]
    # This durable entry certifies the whole batch; a PNG left by an interrupted write is not evidence.
    record(output, 'verified', batch=batch, jobId=job_id, count=len(ids), bytes=count, sha256=digest(raw), boards=entries)


def run_export(request, output, spec, batches, *, expected_revision=None, deliberate_binding=None):
    output.mkdir(mode=0o700)  # Atomic claim: even an empty or interrupted output is never reused.
    try:
        (output / 'png').mkdir()
        if deliberate_binding is not None:
            record(output, 'deliberate-current', **deliberate_binding)
        token = revision(request, spec['file'])
        record(output, 'revision-baseline', **token)
        if expected_revision is not None:
            require(token == expected_revision, 'Current revision does not match the deliberate approval')
        for batch, rows in enumerate(batches, 1):
            fetch_batch(request, output, rows, batch, token)
        with (output / 'ledger.jsonl').open(encoding='utf-8') as ledger:
            events = [json.loads(line) for line in ledger]
        register = [board for event in events if event['event'] == 'verified' for board in event['boards']]
        wanted = {(row['page'], row['id']) for rows in batches for row in rows}
        require(len(register) == len(wanted) and {(row['page'], row['id']) for row in register} == wanted,
                'Final exact coverage mismatch')
        require({path.name for path in (output / 'png').iterdir()} == {id_+'.png' for _, id_ in wanted},
                'PNG filesystem membership mismatch')
        for row in register:
            blob = (output / 'png' / (row['id']+'.png')).read_bytes()
            require(len(blob) == row['bytes'] and digest(blob) == row['sha256'], 'PNG read-back hash mismatch')
        pending = output / 'manifest.pending'
        write_new(pending, (json.dumps(dict(**token, count=len(register), boards=register),
                  indent=2)+'\n').encode('utf-8'))
        pending.rename(output / 'manifest.json')
        record(output, 'complete', revn=token['revn'], count=len(register), batches=len(batches))
        return len(register)
    except ExportError as error:
        record(output, 'stopped', reason=str(error))
        raise
    except OSError:
        record(output, 'stopped', reason='Local output write/read failed')
        raise


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument('action', choices=('plan', 'run', 'revision'))
    parser.add_argument('manifest', type=pathlib.Path)
    parser.add_argument('output', type=pathlib.Path, nargs='?')
    parser.add_argument('--deliberate-current', metavar='APPROVAL_NAME')
    args = parser.parse_args(argv)
    deliberate = args.deliberate_current is not None
    revision_only = args.action == 'revision'
    if revision_only:
        require(not deliberate and args.output is not None,
                'Revision requires a new token file and does not take an approval')
    elif deliberate:
        require(args.output is None, 'Deliberate operations use the fixed output, not an output argument')
    else:
        require((args.action == 'run') == (args.output is not None), 'Only run requires an output directory')
    raw = read_bounded(args.manifest, 'Manifest')
    spec = parse_json(raw, 'manifest')
    # Revision still validates the manifest, but it does not admit excluded roots for export.
    batches = plan(spec, deliberate=deliberate, revision_only=revision_only)
    if deliberate:
        require(len(batches) == 1, 'A deliberate operation must fit a single page-scoped batch')
        approval, approval_hash, output, receipt, scope = deliberate_preflight(args.deliberate_current, raw, spec)
    if args.action == 'plan':
        print(f'{len(spec["boards"])} boards; {len(batches)} page-scoped batches of at most {BATCH_SIZE}.')
        if deliberate:
            print('Offline deliberate preflight passed; only run consumes the approval.')
        return
    binding, expected_revision = None, None
    if deliberate:
        binding = reserve_deliberate(approval, approval_hash, receipt, scope)
        expected_revision = approval['revision']
    source = pathlib.Path(__file__).with_name('browser.js').read_text(encoding='utf-8')
    require(source.count(REQUEST_MARKER) == 1, 'Invalid browser request template')
    if not deliberate:
        output = args.output
        if revision_only:
            require(not output.resolve().is_relative_to(DELIBERATE_ROOT.resolve()),
                    'Revision output must stay outside the deliberate operation tree')
            require_absent(output, 'Revision output already exists')
        else:
            require(not output.exists() and not output.is_symlink(), 'Output already exists; reconcile its ledger')
    active = cli_result(['session', 'info'])
    runtime = active.get('runtime')
    require(active.get('active') is True and isinstance(runtime, dict) and runtime.get('browserLaunched') is True,
            'No active Penpot editor; use the standard connector first')

    def request(op, **options):
        return browser_request(spec, source, op, **options)

    if revision_only:
        token = revision(request, spec['file'])
        fd = os.open(output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, 'w', encoding='utf-8') as stream:
            stream.write(json.dumps(token) + '\n')
        print('Revision verified; private token saved.')
        return
    count = run_export(request, output, spec, batches,
                       expected_revision=expected_revision, deliberate_binding=binding)
    print(f'{count} boards verified; inspect their visual content before acceptance.')


if __name__ == '__main__':
    os.umask(0o077)
    try:
        main()
    except (ExportError, OSError, KeyboardInterrupt) as error:
        safe = str(error) if isinstance(error, ExportError) else 'Local I/O failed or the run was interrupted'
        print(f'Stopped: {safe}. Check the output ledger before any new submit.', file=sys.stderr)
        sys.exit(1)
