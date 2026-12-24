# 12 book pages at five quality levels -> data/q_<level>.pdf ; page k of each file is book page PAGES[k]
import io, json, random, numpy as np, pypdfium2 as p
from PIL import Image, ImageFilter
PAGES=[1,8,15,22,29,36,43,50,57,64,71,78]
LV={'a300':(300,0,0,3,88,0),'b200tilt':(200,1.0,.6,6,70,.10),'c150':(150,.6,.8,8,55,.2),'d130':(130,1.7,.9,11,38,.28),'e100':(100,1.2,.7,10,40,.25)}
d=p.PdfDocument('data/book_text.pdf'); random.seed(7); np.random.seed(7)
for k,(dpi,tilt,blur,noise,q,shade) in LV.items():
    out=[]
    for n in PAGES:
        im=d[n].render(scale=dpi/72).to_pil().convert('L')
        if tilt: im=im.rotate(random.choice([-1,1])*tilt,fillcolor=250,resample=Image.BICUBIC)
        if blur: im=im.filter(ImageFilter.GaussianBlur(blur))
        a=np.asarray(im,float); a=a*np.linspace(1,1-shade,a.shape[1])[None]
        if shade: a=a*.85+30
        a+=np.random.normal(0,noise,a.shape); b=io.BytesIO(); Image.fromarray(a.clip(0,255).astype('uint8')).save(b,'JPEG',quality=q); out.append(Image.open(io.BytesIO(b.getvalue())))
    out[0].save(f'data/q_{k}.pdf',save_all=True,append_images=out[1:],resolution=dpi)
T=json.load(open('data/truth.json'))
for k in LV: T['q_'+k]=[T['book_text'][n] for n in PAGES]
json.dump(T,open('data/truth.json','w'),ensure_ascii=False)
