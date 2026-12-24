"""Page tilt by projection profile: rows of text give the sharpest profile at the right angle."""
import numpy as np
from PIL import Image
def measure(im, limit=5.0):
    """(angle that straightens, known?). Known: a clear peak (ratio >= 4) that is not at the edge of the search."""
    g=im.convert('L'); s=1000/max(g.size); g=g.resize((int(g.width*s),int(g.height*s)))
    a=np.asarray(g,float); bg=np.asarray(g.resize((max(1,g.width//40),max(1,g.height//40)),Image.BOX).resize(g.size,Image.BILINEAR),float)
    ink=Image.fromarray(((bg-a)>25).astype('uint8')*255)   # local background, so a shadow is not ink
    def score(x): r=np.asarray(ink.rotate(x,resample=Image.BILINEAR),float).sum(1); return float(((r[1:]-r[:-1])**2).sum())
    A=np.arange(-limit,limit+.01,.5); S=[score(x) for x in A]; k=int(np.argmax(S)); known=S[k]>=4*np.median(S)>0 and 0<k<len(A)-1
    return (float(max(np.arange(A[k]-.5,A[k]+.51,.1),key=score)) if known else 0.0), known
def tilt(im): return measure(im)[0]
def straighten(im): return im.rotate(tilt(im),fillcolor=int(np.median(np.asarray(im.convert('L')))),resample=Image.BICUBIC)
