# usage: score.py OUTDIR ... ; character error rate per page against data/truth.json (made by gen.py) or, without it, recorded/truth.json
import sys, json, re, glob, os, html, unicodedata
from rapidfuzz.distance import Levenshtein as L
if os.path.exists('data/truth.json'): T=json.load(open('data/truth.json'))
else:
    R=json.load(open('recorded/truth.json')); T={**R['texts'],**{n:[R['texts'][d['from']][k] for k in d['pages']] for n,d in R['documents'].items()}}
def norm(s):
    s=unicodedata.normalize('NFC',html.unescape(re.sub(r'<[^>]+>',' ',s))); s=re.sub(r'!\[[^\]]*\]\([^)]*\)|\[IMG-\d+\]\([^)]*\)','',s)
    s=re.sub(r'\\([^a-zA-Z])',r'\1',s); return re.sub(r'\s+','',s)   # spaces are not counted
def text(b):
    out=[]
    def w(o,k=None):
        if isinstance(o,str): out.append(o)
        elif isinstance(o,list): [w(x) for x in o]
        elif isinstance(o,dict):
            if o.get('type') in('equation','equation_inline','interline_equation','inline_equation','page_number','header','footer'): return
            [w(o[k]) for k in('content','children','lines','spans','blocks','items','body','caption','captions','html','rows') if k in o]
    w(b); return ' '.join(out)
cyr=lambda s: sum('\u0400'<=c<='\u04ff' for c in s)
for o in sys.argv[1:]:
    for d in sorted(glob.glob(o+'/*/')):
        n=os.path.basename(d[:-1]).split('_p')[0] if '_poor' not in d else os.path.basename(d[:-1])
        if n not in T: continue
        j=json.load(open(d+'middle_json.json')); r=[];tot=[0,0]
        for p in j['pages']:
            h=norm(text(p['blocks'])); t=norm(' '.join(T[n][p['page_idx']])); e=L.distance(h,t); tot[0]+=e; tot[1]+=len(t); r.append((p['page_idx']+1,round(100*e/len(t),1),f'{cyr(h)}/{cyr(t)}'))
        print(f'{o} {n}: CER {100*tot[0]/tot[1]:.1f}%', r if len(r)<13 else 'worst '+str(sorted(r,key=lambda x:-x[1])[:4]))
