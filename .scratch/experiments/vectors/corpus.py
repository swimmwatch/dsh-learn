# Builds corpus-2k.jsonl (course materials) and corpus-50k.jsonl (the same 2k first, then random articles as distractors).
import pyarrow.parquet as pq,json,random,re
from chunks import chunks
random.seed(7)
RU=["Фотосинтез","Вулкан","Радуга","Двоичный поиск","Трение","Байкал","Инсулин","Железо","Сердце","Инфляция","Катализ","Митохондрия","Закон Ома","Фотоэффект","Антибиотики","Крещение Руси","Энтропия","Атмосфера Земли","Полярное сияние","Куликовская битва","Алгоритм","Диффузия","Нейрон","Бронзовый век","Рекурсия","Производная функции"]
EN=["Black Death","Magna Carta","Osmosis","Penicillin","Tide","Printing press","Compiler","Hash table","Natural selection","Vaccine","Earthquake","Photosynthesis","Volcano","Plate tectonics","Insulin","Recursion","Binary search","Entropy","Inflation","Heart","Rainbow","Mitosis","Supply and demand","Gravity","Friction","Industrial Revolution","Photoelectric effect"]
Q=[ # kind, question, article, regex of the answering fragment
("ru-ru","Как называется более тёмный участок неба между двумя цветными дугами после дождя?","Радуга","полосой Александра"),
("ru-ru","Кто из восточных учёных первым правильно объяснил появление разноцветной дуги на небе?","Радуга","Кутб ад-Дин"),
("ru-ru","Как не допустить переполнения целого числа, когда вычисляешь середину отрезка массива?","Двоичный поиск",r"ошибочен, если first|\(last - first\) / 2"),
("ru-ru","Какие граничные случаи надо проверить в программе, которая ищет элемент делением массива пополам?","Двоичный поиск","пустой массив"),
("ru-ru","Почему человек может идти, а машина ехать, не проскальзывая?","Трение","сцепление подошвы с полом"),
("ru-ru","Почему два твёрдых тела на самом деле касаются друг друга лишь в отдельных местах?","Трение","ограниченном количестве точек"),
("ru-ru","Почему зимой подо льдом самого глубокого озера вода продолжает обогащаться кислородом?","Байкал","Насыщение поверхностных слоёв озера кислородом"),
("ru-ru","Кто первым расшифровал порядок аминокислот в белке и получил за это Нобелевскую премию?","Инсулин","Сенгер"),
("ru-ru","Каким образом гормон поджелудочной железы уменьшает уровень сахара в крови?","Инсулин","основным гормоном, снижающим содержание глюкозы"),
("ru-ru","Чем чугун отличается от стали по количеству углерода?","Железо",r"более 2,14"),
("ru-ru","К чему приводит нехватка железа у растений и животных?","Железо","хлороз"),
("ru-ru","По каким признакам на кардиограмме распознают беспорядочное дрожание предсердий?","Сердце","отсутствие зубцов P"),
("ru-ru","Какой экономист утверждал, что рост цен — всегда следствие лишних денег в обороте?","Инфляция","денежным феноменом"),
("ru-ru","Как статистики измеряют подорожание по набору продуктов?","Инфляция","фиксированной корзины"),
("ru-ru","При каком давлении и температуре из азота и водорода получают сырьё для удобрений?","Катализ","Габера"),
("en-en","What did the terrible medieval disease look like on a sick person's body?","Black Death","swellings filled with pus"),
("en-en","How did a fungus growing by accident lead to the first antibiotic drug?","Penicillin","noticed a mold"),
("en-en","Why does the sea rise more when the moon is full?","Tide","spring tide"),
("en-en","What makes a lookup by name take the same time no matter how many entries are stored?","Hash table","same speed"),
("en-en","Which part of a program translator breaks source text into tokens?","Compiler","lexical analyzer, reads"),
("en-en","Why did the colour of insects matter for hiding from birds?","Natural selection","camouflaged against the light"),
("en-en","Where does the word for an immunization shot come from?","Vaccine","vacca"),
("en-en","How should a house be built so that its roof does not fall when the ground shakes?","Earthquake","light-weight materials"),
("ru-en","Сколько пунктов старинного документа, ограничившего власть английского короля, действует до сих пор?","Magna Carta","Only three of the original"),
("ru-en","Где король Иоанн встретился с баронами, чтобы скрепить договор печатью?","Magna Carta","Runnymede"),
("ru-en","Что происходит с клеткой, если раствор снаружи содержит меньше растворённого вещества, чем внутри?","Osmosis","(?i)hypotonic solution is outside"),
("ru-en","Кто приспособил паровую машину и вращающиеся цилиндры к печатному станку?","Printing press","Koenig"),
("ru-en","Как крысы и блохи занесли чуму в портовые города Средиземноморья?","Black Death","Genoan ships"),
("ru-en","Почему вода у берега поднимается и опускается два раза в сутки?","Tide","(?i)two tides a day|passed overhead once"),
("ru-en","Почему у некоторых людей лекарство из плесени вызывает сыпь и жар?","Penicillin","allergic to penicillin"),
]
tabs={}
for l,f in(("ru","data/ru0.parquet"),("en","data/simple.parquet")):
    t=pq.read_table(f,columns=["title","text"]); ti=t["title"].to_pylist(); tabs[l]=(ti,t["text"],{x:i for i,x in enumerate(ti)})
def art(l,i): return [dict(lang=l,title=tabs[l][0][i],seq=k,text=c) for k,c in enumerate(chunks(tabs[l][1][i].as_py()))]
rows=[]
for l,names in(("ru",RU),("en",EN)):
    for n in names: rows+=art(l,tabs[l][2][n])
print("base articles fragments",len(rows))
used={(r["lang"],r["title"]) for r in rows}
order={"ru":random.sample(range(len(tabs["ru"][0])),20000),"en":random.sample(range(len(tabs["en"][0])),60000)}
pos={"ru":0,"en":0}
def fill(target):
    while len(rows)<target:
        nru=sum(1 for _ in ()) ; l="ru" if fill.ru<=0.6*len(rows) else "en"
        i=order[l][pos[l]]; pos[l]+=1
        if (l,tabs[l][0][i]) in used: continue
        a=art(l,i)
        if len(a)<2: continue
        a=a[:60]; rows.extend(a); fill.ru+=len(a) if l=="ru" else 0
fill.ru=sum(r["lang"]=="ru" for r in rows)
def save(n,name):
    with open(name,"w") as f:
        for i,r in enumerate(rows[:n]): f.write(json.dumps(dict(id=i,**r),ensure_ascii=False)+"\n")
fill(2000); save(2000,"data/corpus-2k.jsonl"); print("2k ru",sum(r["lang"]=="ru" for r in rows[:2000]))
fill(50000); save(50000,"data/corpus-50k.jsonl"); print("50k ru",sum(r["lang"]=="ru" for r in rows[:50000]), "avg chars",sum(len(r["text"]) for r in rows[:50000])/50000, "articles",len({(r['lang'],r['title']) for r in rows[:50000]}))
out=[]
for k,q,a,rx in Q:
    g=[i for i,r in enumerate(rows[:2000]) if r["title"]==a and r["lang"]==k.split("-")[1] and re.search(rx,r["text"])]
    if not g: print("NO GOLD",q)
    if len(g)>2: print("many",len(g),q)
    out.append(dict(kind=k,q=q,gold=g))
json.dump(out,open("data/questions.json","w"),ensure_ascii=False,indent=1); print(len(out),[len(o["gold"]) for o in out])
# XQuAD: 240 paragraphs, 1190 human questions, RU and EN parallel
for l in("ru","en"):
    t=pq.read_table(f"data/xquad.{l}.parquet").to_pylist(); ctx={}
    qs=[dict(q=r["question"],gold=ctx.setdefault(r["context"],len(ctx))) for r in t]
    json.dump(dict(ctx=list(ctx),qs=qs),open(f"data/xquad.{l}.json","w"),ensure_ascii=False); print(l,len(ctx),len(qs))
