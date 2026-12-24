# Builds the test set. Truth is the source text, kept in data/truth.json as {doc: [page text]}.
import re, json, io, random
import numpy as np, typst
from PIL import Image, ImageFilter, ImageDraw, ImageFont
import pypdfium2 as pdfium
random.seed(1); np.random.seed(1)
import os; os.makedirs('data',exist_ok=True)
D='data/'
def esc(s): return re.sub(r'([\\#$*_`<>@\[\]~/=+-])', r'\\\1', s)
def paras(path, lo, minlen=200):
    t=open(path,encoding='utf-8').read().replace('\r','')
    t=re.sub(r'\u0301','',t); t=re.sub(r'\[\d+\]','',t)
    ps=[re.sub(r'\s+',' ',p).strip() for p in re.split(r'\n\s*\n|\n(?=— )' if 'en' in path else r'\n+', t)]
    return [p for p in ps[lo:] if len(p)>=minlen]
RU=paras('src/ru.txt',10); EN=[p.replace('_','') for p in paras('src/en.txt',0)]
def take(ps,i,n):
    out=[];c=0
    while c<n: out.append(ps[i]);c+=len(ps[i]);i+=1
    return out,i
T={}
PRE='''#set page(paper:"a4",margin:22mm,numbering:none)
#set text(font:"Liberation Serif",size:11.5pt,lang:"%s",hyphenate:true)
#set par(justify:true,first-line-indent:1em)
#show heading: set block(below:1em)
'''
tab={'ru':(['Вещество','Плотность, кг/м³','Температура плавления, °C','Удельная теплоёмкость, Дж/(кг·°C)'],
 [['Алюминий','2700','660','920'],['Железо','7800','1539','460'],['Медь','8900','1085','400'],['Свинец','11300','327','140'],['Серебро','10500','962','250']],
 'Металлы','Другие вещества',[['Лёд','900','0','2100'],['Парафин','900','54','2900']]),
 'en':(['Substance','Density, kg/m³','Melting point, °C','Specific heat, J/(kg·°C)'],
 [['Aluminium','2700','660','920'],['Iron','7800','1539','460'],['Copper','8900','1085','400'],['Lead','11300','327','140'],['Silver','10500','962','250']],
 'Metals','Other substances',[['Ice','900','0','2100'],['Paraffin','900','54','2900']])}
F=[r'E = m c^2', r'integral_0^infinity e^(-x^2) dif x = sqrt(pi)/2', r'x_(1,2) = (-b plus.minus sqrt(b^2 - 4 a c))/(2 a)', r'sum_(n=1)^infinity 1/n^2 = pi^2/6', r'mat(1,2;3,4) vec(x,y) = vec(5,6)']
W={'ru':dict(h=['Глава первая','Две колонки','Свойства веществ','Формулы','Смешанная страница'],
  tcap='Таблица 1. Физические свойства некоторых веществ',
  tp='В таблице приведены справочные значения. Плотность указана при комнатной температуре.',
  fp=['Энергия покоя тела связана с его массой:','Интеграл Гаусса вычисляется так:','Корни квадратного уравнения находят по формуле:','Сумма обратных квадратов равна:','Систему уравнений можно записать в матричном виде:'],
  inl=('Если ускорение ','a = F/m',' постоянно, то путь равен ','s = v_0 t + (a t^2)/2',' и растёт со временем.'),
  fig=['Круговорот воды в природе','Испарение с поверхности океана','Конденсация и образование облаков','Осадки: дождь, снег, град']),
 'en':dict(h=['Chapter One','Two columns','Properties of substances','Formulas','Mixed page'],
  tcap='Table 1. Physical properties of some substances',
  tp='The table lists reference values. Density is given at room temperature.',
  fp=['The rest energy of a body is related to its mass:','The Gaussian integral is evaluated as follows:','The roots of a quadratic equation are given by:','The sum of inverse squares equals:','The system can be written in matrix form:'],
  inl=('If the acceleration ','a = F/m',' is constant, the distance is ','s = v_0 t + (a t^2)/2',' and grows with time.'),
  fig=['The water cycle','Evaporation from the ocean','Condensation and clouds','Precipitation: rain, snow, hail'])}
def figure(lang):
    im=Image.new('RGB',(1400,620),'white');d=ImageDraw.Draw(im)
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',40)
    for k,t in enumerate(W[lang]['fig']):
        y=30+k*145; d.rounded_rectangle((60,y,1340,y+110),18,outline=(30,60,140),width=4,fill=(228,236,250)); d.text((90,y+30),t,font=f,fill=(10,10,30))
    im.save(D+f'fig_{lang}.png')
def build(lang,ps):
    w=W[lang]; figure(lang); i=0; pages=[];truth=[]
    a,i=take(ps,i,2000); pages.append(f'= {w["h"][0]}\n\n'+'\n\n'.join(map(esc,a))); truth.append([w['h'][0]]+a)
    a,i=take(ps,i,2300); pages.append(f'= {w["h"][1]}\n\n#columns(2,gutter:10mm)[\n'+'\n\n'.join(map(esc,a))+'\n]'); truth.append([w['h'][1]]+a)
    hd,r1,g1,g2,r2=tab[lang]; c=lambda x:f'[{esc(x)}]'
    rows=','.join(map(c,hd))+f',table.cell(colspan:4)[*{g1}*],'+','.join(c(x) for r in r1 for x in r)+f',table.cell(colspan:4)[*{g2}*],'+','.join(c(x) for r in r2 for x in r)
    pages.append(f'= {w["h"][2]}\n\n{esc(w["tp"])}\n\n{esc(w["tcap"])}\n\n#table(columns:4,align:center,{rows})'); truth.append([w['h'][2],w['tp'],w['tcap']]+hd+[g1]+sum(r1,[])+[g2]+sum(r2,[]))
    il=w['inl']; body='\n\n'.join(f'{p}\n\n$ {f} $' for p,f in zip(w['fp'],F))+f'\n\n{il[0]}${il[1]}${il[2]}${il[3]}${il[4]}'
    pages.append(f'= {w["h"][3]}\n\n{body}'); truth.append([w['h'][3]]+w['fp']+[il[0],il[2],il[4]])
    a,i=take(ps,i,900); pages.append(f'= {w["h"][4]}\n\n{esc(a[0])}\n\n#image("fig_{lang}.png",width:100%)\n\n'+'\n\n'.join(map(esc,a[1:]))); truth.append([w['h'][4]]+[a[0]]+w['fig']+a[1:])
    open(D+f'{lang}.typ','w').write(PRE%lang+'\n#pagebreak()\n'.join(pages)); typst.compile(D+f'{lang}.typ',output=D+f'{lang}_text.pdf')
    n=len(pdfium.PdfDocument(D+f'{lang}_text.pdf')); assert n==5,(lang,n); return truth
def raster(pdf,dpi,poor,pages=None):
    out=[];doc=pdfium.PdfDocument(pdf)
    for k in (pages or range(len(doc))):
        im=doc[k].render(scale=dpi/72).to_pil().convert('L')
        if poor:
            im=im.rotate(random.choice([-1.8,1.6]),expand=False,fillcolor=250,resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.9))
            a=np.asarray(im,float); h,wd=a.shape
            shade=np.linspace(1.0,0.72,wd)[None,:]*np.linspace(0.95,1.0,h)[:,None]
            a=a*shade*0.85+30+np.random.normal(0,11,a.shape)
        else: a=np.asarray(im,float)+np.random.normal(0,2,im.size[::-1])
        b=io.BytesIO(); Image.fromarray(a.clip(0,255).astype('uint8')).save(b,'JPEG',quality=38 if poor else 88,dpi=(dpi,dpi)); out.append(Image.open(io.BytesIO(b.getvalue())))
    return out
def topdf(ims,path,dpi): ims[0].save(path,save_all=True,append_images=ims[1:],resolution=dpi)
for lang,ps in(('ru',RU),('en',EN)):
    tr=build(lang,ps)
    topdf(raster(D+f'{lang}_text.pdf',300,0),D+f'{lang}_scan.pdf',300); topdf(raster(D+f'{lang}_text.pdf',130,1),D+f'{lang}_poor.pdf',130)
    for v in('text','scan','poor'): T[f'{lang}_{v}']=tr
# 100-page book, one paragraph run per page so page truth is exact
bp=[];bt=[];i=0;src=[p for p in RU]
long=paras('src/ru.txt',10,20)
for n in range(100):
    a,i=take(long,i,1500); a=[x[:2600] for x in a]
    bp.append(f'#set page(numbering:"1")\n== Раздел {n+1}\n\n'+'\n\n'.join(map(esc,a))); bt.append([f'Раздел {n+1}']+a)
open(D+'book.typ','w').write(PRE%'ru'+'\n#pagebreak()\n'.join(bp)); typst.compile(D+'book.typ',output=D+'book_text.pdf')
print('book pages',len(pdfium.PdfDocument(D+'book_text.pdf')),'chars',sum(map(len,sum(bt,[]))))
T['book_text']=bt;T['book_scan']=bt
topdf(raster(D+'book_text.pdf',200,0),D+'book_scan.pdf',200)
# mixed document: 12 pages, pages 4,8,12 are scans
b=pdfium.PdfDocument(D+'book_text.pdf');s=pdfium.PdfDocument(D+'book_scan.pdf');m=pdfium.PdfDocument.new()
for k in range(12): m.import_pages(s if k%4==3 else b,[k])
m.save(D+'ru_mixeddoc.pdf'); T['ru_mixeddoc']=bt[:12]
json.dump(T,open(D+'truth.json','w'),ensure_ascii=False)
# Office
import docx,pptx
from docx.shared import Cm
from pptx.util import Inches
d=docx.Document(); w=W['ru']; d.add_heading(w['h'][0],1); [d.add_paragraph(p) for p in RU[:2]]
d.add_heading(w['h'][2],2); hd,r1,*_=tab['ru']; t=d.add_table(rows=1,cols=4); t.style='Table Grid'
for c,x in zip(t.rows[0].cells,hd): c.text=x
for r in r1:
    for c,x in zip(t.add_row().cells,r): c.text=x
d.add_paragraph('Рисунок 1. Схема'); d.add_picture(D+'fig_ru.png',width=Cm(14)); d.add_paragraph(RU[2]); d.save(D+'ru.docx')
p=pptx.Presentation()
for k in range(2):
    s=p.slides.add_slide(p.slide_layouts[1]); s.shapes.title.text=f'Слайд {k+1}. {w["h"][k]}'; s.placeholders[1].text=RU[k][:220]
s=p.slides.add_slide(p.slide_layouts[5]); s.shapes.title.text='Слайд 3. Круговорот воды'; s.shapes.add_picture(D+'fig_ru.png',Inches(1),Inches(1.8),width=Inches(7)); s.notes_slide.notes_text_frame.text='Заметка докладчика: повторить опыт.'
p.save(D+'ru.pptx')
