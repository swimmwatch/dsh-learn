# usage: invent.py OUTDIR... ; compares letters with the known text; reports runs of >=8 letters that are extra, lost or replaced
import sys, json, glob, os, re
from rapidfuzz.distance import Levenshtein as L
exec(open('score.py').read().split("for o in sys.argv")[0])
ltr=lambda s: ''.join(c for c in norm(s).lower().replace('ё','е') if c.isalpha())
def runs(h,t,need=8,gap=3):
    """Merge neighbouring edits, keep the big ones: (kind, output piece, known piece)."""
    ops=[(o.tag,o.src_start,o.src_end,o.dest_start,o.dest_end) for o in L.opcodes(h,t) if o.tag!='equal']; m=[]
    for _,a,b,c,d in ops:
        if m and a-m[-1][1]<=gap and c-m[-1][3]<=gap: m[-1][1]=b; m[-1][3]=d
        else: m.append([a,b,c,d])
    out=[]
    for a,b,c,d in m:
        if b-a-(d-c)>=need: out.append(('extra',h[a:b],t[c:d]))
        elif d-c-(b-a)>=need: out.append(('lost',h[a:b],t[c:d]))
        elif b-a>=need and L.distance(h[a:b],t[c:d])>=need: out.append(('replaced',h[a:b],t[c:d]))
    return out
def pages(o):
    for d in sorted(glob.glob(o+'/*/')):
        n=re.sub(r'_p\d+-\d+$','',os.path.basename(d[:-1]))
        if n in T:
            for p in json.load(open(d+'middle_json.json'))['pages']: yield n,p,runs(ltr(text(p.get('blocks',[]))),ltr(' '.join(T[n][p['page_idx']])))
if __name__=='__main__':
    for o in sys.argv[1:]:
        tot={}
        for n,p,r in pages(o):
            s=tot.setdefault(n,dict(pages=0,extra=0,lost=0,replaced=0)); s['pages']+=1
            for k in ('extra','lost','replaced'): s[k]+=any(x[0]==k for x in r)
            for x in r: print(f'  {n} p{p["page_idx"]+1} {x[0]}: "{x[1][:90]}" <- "{x[2][:60]}"')
        for n,s in tot.items(): print(o,n,s)
