import sys,json,glob; a=sys.argv[1:]; sys.argv=['x']; exec(open('score.py').read().split("for o in sys.argv")[0])
from rapidfuzz.distance import Levenshtein as L
for d,n in zip(a[::2],a[1::2]):
    r=[];e=t=0
    for f in sorted(glob.glob(d+'/p????/')):
        k=int(f[-5:-1]); h=norm(text(json.load(open(f+'middle_json.json'))['pages'][0].get('blocks',[]))); x=norm(' '.join(T[n][k-1])); q=L.distance(h,x); e+=q;t+=len(x); r.append((k,json.load(open(f+'part.json'))['mode'],round(100*q/len(x),1)))
    print(d,f'CER {100*e/t:.1f}%',r)
