# Second pass: poem part only (from 2.1 s), VAD on, for clips where pass 1 stopped after the intro.
import json, sys, os, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verify as V
from faster_whisper import WhisperModel
src="یوسفِ گم‌گشته بازآید به کنعان، غم مخور کلبهٔ احزان شَوَد روزی گلستان، غم مخور ای دل غمدیده، حالت بِه شود، دل بَد مکن وین سرِ شوریده باز آید به سامان غم مخور"
m=WhisperModel('large-v3-turbo',device='cpu',compute_type='int8',cpu_threads=os.cpu_count())
allow,skip=V.load_allow(); out={}
for f in sorted(glob.glob('el/eleven_v3__*.mp3')):
    a=V.decode(f)[int(2.1*16000):]
    for vad in (True, False):
        segs,info=m.transcribe(a,language='fa',beam_size=5,vad_filter=vad,condition_on_previous_text=False,temperature=0.0)
        seg=[(round(s.start+2.1,2),round(s.end+2.1,2),s.text.strip()) for s in segs]
        heard=' '.join(s[2] for s in seg); errs,n=V.diff(src,heard,allow,skip)
        out[os.path.basename(f)+('|vad' if vad else '|novad')]=dict(heard=heard,segments=seg,errors=errs,n=n)
        print(os.path.basename(f), vad, len(errs), heard, flush=True)
    segs,info=m.transcribe(a,beam_size=5,vad_filter=True,temperature=0.0)  # language auto-detect
    out[os.path.basename(f)+'|langid']=dict(lang=info.language,prob=round(info.language_probability,3),heard=' '.join(s.text for s in segs))
json.dump(out,open('gate.json','w'),ensure_ascii=False,indent=1)
