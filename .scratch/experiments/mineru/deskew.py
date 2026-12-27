"""Page tilt by projection profile: rows of text give the sharpest profile at the right angle."""
import numpy as np
from PIL import Image
def coarse_scan(im, limit):
    g=im.convert('L'); s=1000/max(g.size); g=g.resize((int(g.width*s),int(g.height*s)))
    a=np.asarray(g,float); bg=np.asarray(g.resize((max(1,g.width//40),max(1,g.height//40)),Image.BOX).resize(g.size,Image.BILINEAR),float)
    ink=Image.fromarray(((bg-a)>25).astype('uint8')*255)   # local background, so a shadow is not ink
    def score(x): r=np.asarray(ink.rotate(x,resample=Image.BILINEAR),float).sum(1); return float(((r[1:]-r[:-1])**2).sum())
    angles = np.arange(-limit, limit + .01, .5)
    scores = [score(x) for x in angles]
    best = int(np.argmax(scores))
    return angles, scores, best, score

def measure(im, limit=5.0):
    """(angle that straightens, known?). Known: a clear peak (ratio >= 4) that is not at the edge of the search."""
    angles, scores, best, score = coarse_scan(im, limit)
    known = scores[best] >= 4 * np.median(scores) > 0 and 0 < best < len(angles) - 1
    angle = float(max(np.arange(angles[best] - .5, angles[best] + .51, .1), key=score)) if known else 0.0
    return angle, known
def tilt(im): return measure(im)[0]
def straighten(im): return im.rotate(tilt(im),fillcolor=int(np.median(np.asarray(im.convert('L')))),resample=Image.BICUBIC)
