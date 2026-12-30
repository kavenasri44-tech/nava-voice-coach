import json, sys, os, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verify as V
from faster_whisper import WhisperModel
lines=["این بیت از حافظ است.","یوسفِ گم‌گشته بازآید به کنعان، غم مخور","کلبهٔ احزان شَوَد روزی گلستان، غم مخور","ای دل غمدیده، حالت بِه شود، دل بَد مکن","وین سرِ شوریده باز آید به سامان غم مخور"]
src=' '.join(lines)
m=WhisperModel('large-v3-turbo',device='cpu',compute_type='int8',cpu_threads=os.cpu_count())
allow,skip=V.load_allow(); out={}
for f in sorted(glob.glob('el/*.mp3')):
    segs,_=m.transcribe(V.decode(f),language='fa',beam_size=5,vad_filter=False,condition_on_previous_text=False,temperature=0.0)
    seg=[(round(s.start,2),round(s.end,2),s.text.strip()) for s in segs]
    heard=' '.join(s[2] for s in seg)
    errs,n=V.diff(src,heard,allow,skip)
    out[os.path.basename(f)]=dict(heard=heard,segments=seg,errors=errs,n=n,beyt_heard=('بیت' in heard))
    print(os.path.basename(f), len(errs), errs, '| بیت', 'بیت' in heard, flush=True)
json.dump(out,open('gate.json','w'),ensure_ascii=False,indent=1)
