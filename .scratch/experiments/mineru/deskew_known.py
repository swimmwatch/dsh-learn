# When the angle counts as known: best score against the median, on the test pages and on pages without text (run last)
import numpy as np,pypdfium2 as p,glob
from PIL import Image,ImageDraw,ImageFont
import deskew
def probe(im,limit=5.0):
    """same code as tilt(), also returns best score / median score over all coarse angles"""
    g=im.convert('L'); s=1000/max(g.size); g=g.resize((int(g.width*s),int(g.height*s))); a=np.asarray(g,float)
    bg=np.asarray(g.resize((max(1,g.width//40),max(1,g.height//40)),Image.BOX).resize(g.size,Image.BILINEAR),float); ink=Image.fromarray(((bg-a)>25).astype('uint8')*255)
    def sc(x): r=np.asarray(ink.rotate(x,resample=Image.BILINEAR),float).sum(1); return float(((r[1:]-r[:-1])**2).sum())
    A=np.arange(-limit,limit+.01,.5); S=[sc(x) for x in A]; k=int(np.argmax(S)); return round(deskew.tilt(im),1), round(S[k]/(np.median(S)+1e-9),2), 'AT LIMIT' if k in(0,len(A)-1) else ''
ok=[]
for f in('ru_text','ru_scan','ru_poor','en_scan','q_a300','q_b200tilt','q_c150','q_d130','q_e100','t25','v90','p17'):
    d=p.PdfDocument(f'data/{f}.pdf'); r=[probe(d[i].render(scale=1.6).to_pil()) for i in range(len(d))]; ok+=[x[1] for x in r]; print(f,'ratio min',min(x[1] for x in r),'max',max(x[1] for x in r),{x[2] for x in r})
print('text pages:',len(ok),'min ratio',min(ok))
b=p.PdfDocument('data/ru_scan.pdf')[0].render(scale=200/72).to_pil().convert('L')
for a in(6,7,10,90,180): print('turned',a,probe(b.rotate(a,expand=a==90,fillcolor=250,resample=Image.BICUBIC)))
rng=np.random.default_rng(2); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',34)
im=Image.new('L',(1654,2339),255); print('blank',probe(im)); print('blank with scan noise',probe(Image.fromarray((250+rng.normal(0,8,(2339,1654))).clip(0,255).astype('uint8'))))
print('photo',probe(Image.fromarray(rng.normal(128,40,(60,42)).clip(0,255).astype('uint8')).resize((1654,2339),Image.BICUBIC)))
im=Image.new('L',(1654,2339),255); d=ImageDraw.Draw(im)
for k in range(60): x,y=rng.integers(100,1500),rng.integers(100,2200); d.line([(int(x+rng.normal(0,120)),int(y+rng.normal(0,120))) for _ in range(6)],fill=0,width=3); d.text((int(x),int(y)),'Река',font=f,fill=0)
print('map-like: curves + scattered labels',probe(im)); im=Image.new('L',(1654,2339),255); d=ImageDraw.Draw(im); [d.line((150,300+k*60,1500,370+k*60),fill=0,width=3) for k in range(25)]; print('slanted hatch 3 deg',probe(im))
print('one figure',probe(Image.open('data/fig_ru.png').convert('L')))
