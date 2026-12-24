# usage: checks.py OUTDIR... ; for each recognised page: truth (invented run or not) against cheap checks that need no known text
import sys, re, difflib, numpy as np, pypdfium2 as pdfium
from deskew import tilt
sys.argv, args = sys.argv[:1], sys.argv[1:]
from invent import pages, text, ltr
import warnings; warnings.filterwarnings('ignore')
def boxes(p): return [(b['bbox'],text([b])) for b in p.get('blocks',[]) if b.get('bbox') and b['type'] in('text','paragraph_title','list')]
def overlap(p):
    """Largest vertical overlap of two text regions, in % of page height (a text line is about 1.6%)."""
    B=[b for b,_ in boxes(p)]; m=0
    for i,a in enumerate(B):
        for b in B[i+1:]:
            if min(a[2],b[2])-max(a[0],b[0])>.05: m=max(m,min(a[3],b[3])-max(a[1],b[1]))
    return m*100
def lines(im,box,ang):
    """Text lines with ink inside a region, on the straightened picture."""
    w,h=im.size; a=np.asarray(im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h))).rotate(ang,fillcolor=int(np.median(np.asarray(im)))),float)
    return a
def density(p):
    """Letters per area of a region against the page median: largest ratio."""
    r=[len(ltr(t))/((b[2]-b[0])*(b[3]-b[1])) for b,t in boxes(p) if len(ltr(t))>60]
    return max(r)/np.median(r) if r else 0
def repeat(p):
    """Neighbouring regions: end of one is similar to the start of the next (cut-off line read twice)."""
    L=[t.strip() for _,t in boxes(p)]; m=0
    for a,b in zip(L,L[1:]):
        x=re.split(r'\n|(?<=[.!?…]) ',a)[-1]; x=ltr(x)
        if len(x)>=8: m=max(m,difflib.SequenceMatcher(None,x,ltr(b)[:len(x)+4]).ratio())
    return m
if __name__=='__main__':
    R=[]
    for o in args:
        docs={}
        for n,p,r in pages(o):
            d=docs.setdefault(n,pdfium.PdfDocument(f'data/{n}.pdf')); im=d[p['page_idx']].render(scale=1.5).to_pil().convert('L')
            R.append(dict(doc=n,page=p['page_idx']+1,bad=any(x[0]!='lost' for x in r),tilt=abs(tilt(im)),overlap=overlap(p),repeat=repeat(p),density=density(p)))
    bad=[x for x in R if x['bad']]; good=[x for x in R if not x['bad']]; print('pages',len(R),'with invented text',len(bad))
    for x in bad: print('  BAD',{k:(round(v,2) if isinstance(v,float) else v) for k,v in x.items()})
    for name,f in {'tilt>=1.0':lambda x:x['tilt']>=1.0,'tilt>=1.4':lambda x:x['tilt']>=1.4,'overlap>=0.3%':lambda x:x['overlap']>=.3,'overlap>=0.6%':lambda x:x['overlap']>=.6,'overlap>=1.0%':lambda x:x['overlap']>=1.0,
      'repeat>=0.5':lambda x:x['repeat']>=.5,'density>=1.3':lambda x:x['density']>=1.3}.items():
        print(f'{name:16} caught {sum(map(f,bad))}/{len(bad)}  false alarms {sum(map(f,good))}/{len(good)}')
