# Split article text into ~700 character fragments on paragraph/sentence borders.
import re
def chunks(t,size=700):
    out=[];cur=""
    for p in re.split(r'\n+',t):
        p=p.strip()
        if not p: continue
        for s in (re.split(r'(?<=[.!?])\s+(?=[A-ZА-ЯЁ0-9«"(])',p) if len(p)>size else [p]):
            while len(s)>size*2: out.append(s[:size]); s=s[size:]
            if cur and len(cur)+len(s)+1>size: out.append(cur); cur=""
            cur=(cur+" "+s).strip()
    if cur: out.append(cur)
    return [c for c in out if len(c)>80]
