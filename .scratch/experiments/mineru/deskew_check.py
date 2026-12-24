# Angles found on level and tilted pages, pages without text; then the 12 very poor pages v90 and v90fix (run after gen.py)
import io,json,time,random,numpy as np,pypdfium2 as p
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from deskew import tilt,straighten
names=['prose','two columns','table','formulas','picture+text']
for lang in('ru','en'):
    d=p.PdfDocument(f'data/{lang}_text.pdf')
    for i,n in enumerate(names):
        im=d[i].render(scale=200/72).to_pil().convert('L'); t=time.time(); r=tilt(im); dt=time.time()-t
        print(lang,n,'level page ->',round(r,1),'| tilted 1.7 ->',round(tilt(im.rotate(1.7,fillcolor=255,resample=Image.BICUBIC)),1),'| tilted -3 ->',round(tilt(im.rotate(-3,fillcolor=255,resample=Image.BICUBIC)),1),f'| {dt:.2f}s')
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',34); rng=random.Random(5)
def pg(): im=Image.new('L',(1654,2339),255); return im,ImageDraw.Draw(im)
im,dr=pg(); [dr.line((150,300+k*60,1500,370+k*60),fill=0,width=3) for k in range(25)]; print('full page of slanted lines (3 deg), level page ->',round(tilt(im),1))
im,dr=pg(); [dr.text((150,1500+k*50),'Рисунок показывает наклонную плоскость и силы',font=f,fill=0) for k in range(6)]; dr.polygon([(200,1300),(1400,1300),(1400,900)],outline=0,width=6); [dr.line((200+k*40,1300,230+k*40,1330),fill=0,width=3) for k in range(30)]; print('slope drawing + 6 lines ->',round(tilt(im),1))
im,dr=pg(); pts=[(200+k*12,1200-int(500*np.sin(k/16))) for k in range(100)]; dr.line(pts,fill=0,width=5); dr.line((200,1200,1400,1200),fill=0,width=3); dr.line((200,1700,200,600),fill=0,width=3); dr.text((300,1900),'Рис. 2. График',font=f,fill=0); print('graph, one caption ->',round(tilt(im),1))
a=np.random.default_rng(1).normal(128,40,(60,42)); im=Image.fromarray(a.clip(0,255).astype('uint8')).resize((1654,2339),Image.BICUBIC); print('photo without text ->',round(tilt(im),1))
im,_=pg(); print('blank ->',round(tilt(im),1))
# very poor pages, 12, straightened: 90 dpi, tilt 3, strong blur/noise/shadow
P=[3,11,18,25,32,39,46,53,60,67,74,81]; d=p.PdfDocument('data/book_text.pdf'); T=json.load(open('data/truth.json')); rg=np.random.default_rng(9); raw=[]
for k,n in enumerate(P):
    im=d[n].render(scale=90/72).to_pil().convert('L').rotate(3 if k%2 else -3,fillcolor=250,resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.0)); a=np.asarray(im,float)
    a=a*np.linspace(1,.6,a.shape[1])[None]*.8+30+rg.normal(0,14,a.shape); b=io.BytesIO(); Image.fromarray(a.clip(0,255).astype('uint8')).save(b,'JPEG',quality=28); raw.append(Image.open(io.BytesIO(b.getvalue())))
fx=[straighten(i) for i in raw]; print('very poor, angle found',[round(tilt(i),1) for i in raw])
for nm,ims in(('v90',raw),('v90fix',fx)): ims[0].save(f'data/{nm}.pdf',save_all=True,append_images=ims[1:],resolution=90); T[nm]=[T['book_text'][n] for n in P]
json.dump(T,open('data/truth.json','w'),ensure_ascii=False)
