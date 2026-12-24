# usage: words.py OUTDIR/DOC ... ; share of Russian words unknown to the dictionary, per document
import sys; dirs,sys.argv=sys.argv[1:],['x']
import re,json,unicodedata,collections,html
from invent import text,T,norm; import glob,os
from rapidfuzz.distance import Levenshtein as L
import pymorphy3; M=pymorphy3.MorphAnalyzer()
C=collections.OrderedDict(); rows=[]
for d in [x.rstrip('/')+'/' for x in dirs]:
    n=os.path.basename(d[:-1])
    if n not in T: continue
    for p in json.load(open(d+'middle_json.json'))['pages']:
        s=re.sub(r'<[^>]+>|\$[^$]*\$',' ',text(p.get('blocks',[]))); s=re.sub(r'-\s+','',s); w=re.findall(r'[^\W\d_]+',s)
        if len(w)<40: continue
        mixed=sum(bool(re.search('[а-яё]',x,re.I)) and bool(re.search('[^а-яё]',x,re.I)) for x in w); foreign=sum(not re.search('[а-яё]',x,re.I) for x in w)
        c=[x for x in w if re.fullmatch('[а-яё]{4,}',x,re.I)]; unk=sum(not M.word_is_known(x.lower()) for x in c)/max(1,len(c))
        t=' '.join(T[n][p['page_idx']]); cer=L.distance(norm(s),norm(t))/len(norm(t)); rows.append((n,p['page_idx']+1,cer,mixed,foreign,unk))
for r in rows: C.setdefault(r[0],[]).append(r)
for n,R in C.items(): print(f'{n:10} CER {100*sum(r[2] for r in R)/len(R):5.1f}%  mixed-script words max {max(r[3] for r in R)}  foreign words max {max(r[4] for r in R)}  unknown words {100*min(r[5] for r in R):.1f}-{100*max(r[5] for r in R):.1f}%')
bad=[r for r in rows if r[2]>=.10]; good=[r for r in rows if r[2]<.05]
for name,f in(('mixed>=1',lambda r:r[3]>=1),('foreign+mixed>=3',lambda r:r[3]+r[4]>=3),('unknown>=6%',lambda r:r[5]>=.06),('unknown>=8%',lambda r:r[5]>=.08),('unknown>=10%',lambda r:r[5]>=.10),('unknown>=15%',lambda r:r[5]>=.15)): print(name,f'caught {sum(map(f,bad))}/{len(bad)} (CER>=10%), false {sum(map(f,good))}/{len(good)} (CER<5%)')
