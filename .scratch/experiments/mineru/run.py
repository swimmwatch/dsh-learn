# usage: run.py TIER MODE OUTDIR doc[:pages] ...   Parses in one process, prints one JSON line per document.
import sys, time, json, resource, os
from pathlib import Path
from mineru.parser.mineru_parser import MinerUParser
from mineru.parser.writer import FileBasedDataWriter
def peak():
    cg=open('/proc/self/cgroup').read().strip().split('::')[-1]
    try: return int(open(f'/sys/fs/cgroup{cg}/memory.peak').read())/2**20
    except Exception: return -1
def main():
    # LLAMA_T: thread count for the vision model; MinerU itself has no setting for it
    if os.environ.get('LLAMA_T'):
        import mineru_llama_cpp as L
        o=L.Engine.__init__
        def init(self,*a,**k): k['n_threads']=int(os.environ['LLAMA_T']); o(self,*a,**k)
        L.Engine.__init__=init
    tier, mode, out = sys.argv[1:4]
    p = MinerUParser(tier=tier, parse_mode=mode)
    for a in sys.argv[4:]:
        doc,_,pages = a.partition(':'); t=time.time(); c0=os.times(); name=Path(doc).stem
        try:
            r=p.parse(doc, page_range=pages); dt=time.time()-t
            d=Path(out)/(name+('_p'+pages if pages else '')); d.mkdir(parents=True,exist_ok=True); r.save(FileBasedDataWriter(str(d)))
            res=dict(doc=a,ok=True,sec=round(dt,1),pages=len(r.pages),mode=r.to_dict()['extensions'].get('mineru'))
        except Exception as e: res=dict(doc=a,ok=False,sec=round(time.time()-t,1),error=f'{type(e).__name__}: {e}'[:400],code=getattr(e,'code',None))
        c=os.times(); res.update(cpu_s=round(c.user+c.system-c0.user-c0.system),load=os.getloadavg()[0],rss_mb=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss//1024, cgroup_peak_mb=round(peak())); print('RES',json.dumps(res,ensure_ascii=False),flush=True)
if __name__=='__main__': main()
