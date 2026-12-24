# Exact cosine search. Hit@1 / Hit@5 for vector lengths; XQuAD paragraphs are mixed with the 2000 course fragments as distractors.
import numpy as np,json,sys
Q=json.load(open('data/questions.json')); X={l:json.load(open(f'data/xquad.{l}.json')) for l in('ru','en')}
def cut(a,d): a=a[:,:d]; return a/np.linalg.norm(a,axis=1,keepdims=True)
def hits(q,D,gold):
    s=q@D.T; o=np.argsort(-s,axis=1)[:,:5]
    r=[next((k for k,x in enumerate(row) if x in g),9) for row,g in zip(o,gold)]
    return np.mean([x==0 for x in r])*100,np.mean([x<5 for x in r])*100
for m,dim,dims in((a.split(':')[0],int(a.split(':')[1]),[int(x) for x in a.split(':')[2].split(',')]) for a in sys.argv[1:]):
    L=lambda n:np.fromfile(f'vecs/{m}.{n}.f32',dtype=np.float32).reshape(-1,dim)
    docs,q=L('docs'),L('q'); xc={l:L(f'xq-{l}-ctx') for l in X}; xq={l:L(f'xq-{l}-q') for l in X}
    for d in dims:
        D=cut(docs,d); qq=cut(q,d); row=[f"30q@2000 h1 {hits(qq,D,[x['gold'] for x in Q])[0]:.0f} h5 {hits(qq,D,[x['gold'] for x in Q])[1]:.0f}"]
        for a,b in(('ru','ru'),('en','en'),('ru','en'),('en','ru')):
            DD=np.vstack([cut(xc[b],d),D]); h=hits(cut(xq[a],d),DD,[[x['gold']] for x in X[a]['qs']]); row.append(f"{a}->{b} {h[0]:.1f}/{h[1]:.1f}")
        print(m,d,' | '.join(row))
