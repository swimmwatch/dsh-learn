# tilt as the only variable: 200 dpi, light noise, 12 other book pages; plus degraded 130 dpi pages, as is and straightened
import io,json,numpy as np,pypdfium2 as p
from PIL import Image,ImageFilter
from deskew import tilt, straighten
P=[3,11,18,25,32,39,46,53,60,67,74,81]; d=p.PdfDocument('data/book_text.pdf'); T=json.load(open('data/truth.json')); rng=np.random.default_rng(3)
def save(ims,name): ims[0].save(f'data/{name}.pdf',save_all=True,append_images=ims[1:],resolution=200); T[name]=[T['book_text'][n] for n in P]
def scan(n,ang,poor):
    im=d[n].render(scale=(130 if poor else 200)/72).to_pil().convert('L').rotate(ang,fillcolor=250,resample=Image.BICUBIC)
    if poor: im=im.filter(ImageFilter.GaussianBlur(.9))
    a=np.asarray(im,float)
    if poor: a=a*np.linspace(1,.72,a.shape[1])[None]*.85+30
    a+=rng.normal(0,11 if poor else 3,a.shape); b=io.BytesIO(); Image.fromarray(a.clip(0,255).astype('uint8')).save(b,'JPEG',quality=38 if poor else 80); return Image.open(io.BytesIO(b.getvalue()))
for name,ang,poor in (('t10',1.0,0),('t15',1.5,0),('t19',1.9,0),('t25',2.5,0),('p17',1.7,1)):
    ims=[scan(n,ang*(1 if k%2 else -1),poor) for k,n in enumerate(P)]; save(ims,name)
    print(name,'measured tilt',[round(tilt(i),2) for i in ims])
    if name in('t19','p17'): save([straighten(i) for i in ims],name+'fix')
json.dump(T,open('data/truth.json','w'),ensure_ascii=False)
