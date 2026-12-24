# basic tier with another recognition weight: same MinerU code, only model path and alphabet differ
import os, sys
import mineru.model.ocr.pp_ocr_v6_onnx as m
W=os.environ['REC_DIR']; o=m.TextRecognizerONNX.__init__
def init(self, model_path, dict_path, *a, **k): o(self, W+'/inference.onnx', W+'/inference.yml', *a, **k)
m.TextRecognizerONNX.__init__=init
if __name__=='__main__':
    sys.path.insert(0,'.'); import run; run.main()
