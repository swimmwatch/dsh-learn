"""Prototype of the processing worker: one page = one part, finished pages survive a kill.
usage: worker.py INPUT.pdf OUTDIR [first-last]
Page folder appears only when complete (written as .tmp, then renamed), so a restart skips it.
"""
import json, os, re, shutil, sys, time
from pathlib import Path
import pypdfium2 as pdfium, pypdfium2.raw as c

def inspect(pdf):
    """Facts per page before parsing: text layer length, share of the page under pictures."""
    out = []
    doc = pdfium.PdfDocument(pdf)
    for i in range(len(doc)):
        try:
            p = doc[i]; w, h = p.get_size(); n = len(re.sub(r"\s", "", p.get_textpage().get_text_range()))
            img = 0.0
            for o in p.get_objects(filter=[c.FPDF_PAGEOBJ_IMAGE], max_depth=4):
                l, b, r, t = o.get_bounds() if hasattr(o, "get_bounds") else o.get_pos()
                img += max(0, min(r, w) - max(l, 0)) * max(0, min(t, h) - max(b, 0)) / (w * h)
            # shortcut: blank = one flat colour at low resolution; a faint page may need a real threshold
            lo, hi = p.render(scale=0.5).to_pil().convert("L").getextrema()
            out.append(dict(layer=n, image=round(min(img, 1), 2), blank=hi - lo < 12))
        except Exception as e: out.append(dict(layer=0, image=0, blank=False, error=str(e)[:200]))
    return out

def mode_for(f):
    """Text only when the layer is present and pictures are small; everything else is recognised."""
    return "txt" if f["layer"] >= 50 and f["image"] < 0.10 else "ocr"

def level_page(pdf, n, path):
    """Recognised pages are straightened first: on a tilted page MinerU's regions overlap and the model invents words."""
    from deskew import tilt
    p = pdfium.PdfDocument(pdf)[n - 1]; im = p.render(scale=300 / 72).to_pil().convert("L"); a = tilt(im)
    if abs(a) >= 0.3:
        import numpy as np
        from PIL import Image
        im = im.rotate(a, fillcolor=int(np.median(np.asarray(im))), resample=Image.BICUBIC)
    im.save(path, "PDF", resolution=300); return round(a, 1)

def overlap(page):
    """Largest vertical overlap of two text regions, share of page height."""
    B = [b["bbox"] for b in page.get("blocks", []) if b.get("bbox") and b["type"] in ("text", "paragraph_title", "list")]; m = 0
    for i, a in enumerate(B):
        for b in B[i + 1:]:
            if min(a[2], b[2]) - max(a[0], b[0]) > .05: m = max(m, min(a[3], b[3]) - max(a[1], b[1]))
    return m

def letters(o):
    if isinstance(o, str): return o
    if isinstance(o, list): return " ".join(map(letters, o))
    return " ".join(letters(v) for k, v in o.items() if k in ("content", "blocks", "items", "children", "rows")) if isinstance(o, dict) else ""

def verdict(page, f, mode):
    """MinerU reports success for empty and garbage pages, so the page itself is checked."""
    t = re.sub(r"<[^>]+>|\s", "", letters(page.get("blocks", []))); a = sum(ch.isalnum() for ch in t)
    if f["blank"]: return "blank", None
    if a < 2: return "unread", "no-recognition" if page.get("blocks") else "processor-failed"
    if a / len(t) < 0.5: return "unread", "no-recognition"
    if mode == "txt" and a < 0.7 * f["layer"] * 0.8: return "unread", "processor-failed"
    return "read", None

def main():
    from mineru.parser.mineru_parser import MinerUParser
    from mineru.parser.writer import FileBasedDataWriter
    src, out = sys.argv[1], Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    facts = inspect(src); a, b = (map(int, sys.argv[3].split("-")) if len(sys.argv) > 3 else (1, len(facts)))
    parsers = {}
    for n in range(a, b + 1):
        d = out / f"p{n:04d}"
        if d.exists(): print("SKIP", n, flush=True); continue
        f = facts[n - 1]; m = mode_for(f); tmp = out / f"p{n:04d}.tmp"; shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir()
        t = time.time(); err = None; state, reason = "unread", "processor-failed"; f = dict(f, tilt=None, check_original=False)
        if f["blank"]:   # on an empty page the vision model runs for minutes until its token limit
            (tmp / "part.json").write_text(json.dumps(dict(page=n, mode=None, state="blank", reason=None, error=f.get("error"), sec=0, **f))); os.replace(tmp, d); print("PAGE", n, "blank, not sent", flush=True); continue
        try:
            one, rng = src, str(n)
            if m == "ocr": one, rng = str(tmp / "level.pdf"), ""; f["tilt"] = level_page(src, n, one)
            r = parsers.setdefault(m, MinerUParser(tier="standard", parse_mode=m)).parse(one, page_range=rng)
            (tmp / "level.pdf").unlink(missing_ok=True)   # page_idx inside is 0 for a straightened page; part.json has the real number
            pg = r.to_dict()["pages"][0]; r.save(FileBasedDataWriter(str(tmp))); state, reason = verdict(pg, f, m)
            f["check_original"] = m == "ocr" and overlap(pg) >= 0.006
        except Exception as e: err = f"{type(e).__name__}: {e}"[:300]
        rec = dict(page=n, mode=m, state=state, reason=reason, error=err, sec=round(time.time() - t, 1), **f)
        (tmp / "part.json").write_text(json.dumps(rec, ensure_ascii=False))
        if err is None: os.replace(tmp, d)   # an exception is not a result: the page stays open for the next start
        print("PAGE", json.dumps(rec, ensure_ascii=False), flush=True)

if __name__ == "__main__":
    if os.environ.get("LLAMA_T"):   # MinerU has no thread setting; without it a CPU limit makes the model several times slower
        import mineru_llama_cpp as L
        o = L.Engine.__init__
        def init(self, *a, **k): k["n_threads"] = int(os.environ["LLAMA_T"]); o(self, *a, **k)
        L.Engine.__init__ = init
    main()
