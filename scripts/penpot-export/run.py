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
import struct
import subprocess
import sys
import time
import urllib.parse
import zipfile
import zlib


BATCH_SIZE = 4
ZIP_LIMIT = 8 * 1024 * 1024
PNG_LIMIT = 12 * 1024 * 1024
PNG_SIGNATURE = b'\x89PNG\r\n\x1a\n'
UUID_PATTERN = r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}'
REQUEST_MARKER = '/* PENPOT_EXPORT_REQUEST */ null'
CLI = ['agent-browser', '--session', 'penpot-editor', '--restore-save', 'never', '--json']


class ExportError(ValueError):
    """An error safe to report without echoing inputs or upstream response bodies."""


def require(ok, message):
    if not ok:
        raise ExportError(message)


def id_ok(value):
    return isinstance(value, str) and re.fullmatch(UUID_PATTERN, value) is not None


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


def plan(spec):
    require(isinstance(spec, dict) and set(spec) == {'origin', 'file', 'boards', 'exclude'},
            'Expected origin, file, boards and exclude in the manifest')
    require(origin_ok(spec['origin']) and id_ok(spec['file']), 'Invalid editor origin or file UUID')
    excluded = spec['exclude']
    require(isinstance(excluded, list) and all(map(id_ok, excluded)), 'Invalid excluded board UUIDs')
    boards = spec['boards']
    require(isinstance(boards, list) and 1 <= len(boards) <= 512, 'Expected 1–512 boards')
    groups, seen = collections.defaultdict(list), set(excluded)
    for row in boards:
        require(isinstance(row, dict) and {'page', 'id'} <= row.keys() <= {'page', 'id', 'width'},
                'Expected page and id, with optional width, for each board')
        require(id_ok(row['page']) and id_ok(row['id']), 'Invalid page or board UUID')
        require(row['id'] not in seen, 'Duplicate or previously addressed board')
        width = row.get('width')
        require(width is None or (type(width) is int and 1 <= width <= 15000), 'Invalid board width')
        groups[row['page']].append(row)
        seen.add(row['id'])
    return [group[i:i+BATCH_SIZE] for group in groups.values()
            for i in range(0, len(group), BATCH_SIZE)]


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
    request = dict(origin=spec['origin'], file=spec['file'], op=op, **args)
    rendered = source.replace(REQUEST_MARKER, json.dumps(request), 1)
    reply = cli_result(['eval', '--stdin'], rendered, timeout).get('result')
    require(isinstance(reply, dict), f'{op}: invalid browser result')
    status = reply.get('http')
    if type(status) is int:
        require(200 <= status <= 299, f'{op}: HTTP {status}')
    else:
        raise ExportError(f'{op}: rejected by editor guard or invalid export response')
    return reply


def revision(request, file_id, project=None):
    result = request('revision', **({'project': project} if project else {}))
    require(result.get('file') == file_id and id_ok(result.get('project')), 'Wrong revision target')
    require(all(type(result.get(key)) is int and result[key] >= 0 for key in ('revn', 'modifiedMs')),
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


def run_export(request, output, spec, batches):
    output.mkdir(mode=0o700)  # Atomic claim: even an empty or interrupted output is never reused.
    try:
        (output / 'png').mkdir()
        token = revision(request, spec['file'])
        record(output, 'revision-baseline', **token)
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
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=('plan', 'run'))
    parser.add_argument('manifest', type=pathlib.Path)
    parser.add_argument('output', type=pathlib.Path, nargs='?')
    args = parser.parse_args(argv)
    require((args.action == 'run') == (args.output is not None), 'Only run requires an output directory')
    try:
        with args.manifest.open('rb') as input_file:
            raw = input_file.read(256 * 1024 + 1)
        require(len(raw) <= 256 * 1024, 'Manifest is too large')
        spec = json.loads(raw, object_pairs_hook=unique_fields)
    except ExportError:
        raise
    except (ValueError, RecursionError):
        raise ExportError('Invalid manifest JSON') from None
    batches = plan(spec)
    if args.action == 'plan':
        print(f'{len(spec["boards"])} boards; {len(batches)} page-scoped batches of at most {BATCH_SIZE}.')
        return
    source = pathlib.Path(__file__).with_name('browser.js').read_text(encoding='utf-8')
    require(source.count(REQUEST_MARKER) == 1, 'Invalid browser request template')
    output = args.output
    require(not output.exists() and not output.is_symlink(), 'Output already exists; reconcile its ledger')
    active = cli_result(['session', 'info'])
    runtime = active.get('runtime')
    require(active.get('active') is True and isinstance(runtime, dict) and runtime.get('browserLaunched') is True,
            'No active Penpot editor; use the standard connector first')
    count = run_export(lambda op, **options: browser_request(spec, source, op, **options), output, spec, batches)
    print(f'{count} boards verified; inspect their visual content before acceptance.')


if __name__ == '__main__':
    os.umask(0o077)
    try:
        main()
    except (ExportError, OSError, KeyboardInterrupt) as error:
        safe = str(error) if isinstance(error, ExportError) else 'Local I/O failed or the run was interrupted'
        print(f'Stopped: {safe}. Check the output ledger before any new submit.', file=sys.stderr)
        sys.exit(1)
