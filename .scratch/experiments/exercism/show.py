import json,sys
from pathlib import Path
for c in sys.argv[1:]:
    p=Path(c)/'results.json'; print('==',c)
    if not p.exists(): print('  none'); continue
    raw=p.read_text()
    try: d=json.loads(raw)
    except ValueError: print('  RAW', repr(raw[:300])); continue
    print({k:(v[:1500] if isinstance(v,str) else v) for k,v in d.items() if k!='tests'}, 'tests' if 'tests' in d and d['tests'] is None else '')
    for t in d.get('tests') or []:
        if t['status']=='pass' and not t.get('output'): print('  ', t['name'],'pass',sorted(t)); continue
        print('  ', {k:(v[:420]+'…%d'%len(v) if isinstance(v,str) and len(v)>420 else v) for k,v in t.items()})
