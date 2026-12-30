#!/usr/bin/env python3
"""Manual Gemini TTS test for Studio Nava. Never prints API keys."""
import base64, json, os, sys, time, urllib.request, urllib.error, wave
API = "https://generativelanguage.googleapis.com/v1beta"
OUT = "out"; os.makedirs(OUT, exist_ok=True)
rep = {"keys": {}, "renders": []}

def call(key, path, body=None, timeout=180):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None,
                                 headers={"x-goog-api-key": key, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        try: d = json.loads(e.read())
        except Exception: d = {}
        return e.code, d
    except Exception as e:
        return 0, {"error": {"message": type(e).__name__ + ": " + str(e)[:200]}}

models = {}
for name in ("KEY1", "KEY0"):
    k = os.environ.get(name, "")
    info = {"set": bool(k)}
    if k:
        st, d = call(k, "/models?pageSize=1000")
        info["list_models_status"] = st
        if st == 200:
            ms = [m for m in d.get("models", []) if "tts" in m["name"].lower()]
            info["tts_models"] = [{"name": m["name"], "methods": m.get("supportedGenerationMethods")} for m in ms]
            models[name] = ms
        else:
            info["error"] = (d.get("error") or {}).get("message", "")[:300]
    rep["keys"][name] = info
    print(name, json.dumps(info, ensure_ascii=False))

def gen_body(text, voice):
    return {"contents": [{"parts": [{"text": text}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}

# Probe generation (not just ListModels) per key and model with one tiny request.
rep["probes"] = []
use, order = None, []
for name in ("KEY1", "KEY0"):
    if name not in models: continue
    names = [m["name"].split("/", 1)[1] for m in models[name] if "generateContent" in (m.get("supportedGenerationMethods") or [])]
    ok = []
    for model in sorted(names, key=lambda n: (("pro" not in n), ("lite" in n), n)):
        st, d = call(os.environ[name], f"/models/{model}:generateContent", gen_body("سلام.", "Kore"), timeout=90)
        pr = {"key": name, "model": model, "status": st}
        if st != 200: pr["error"] = ((d.get("error") or {}).get("message", ""))[:300]
        rep["probes"].append(pr); print("probe", json.dumps(pr, ensure_ascii=False))
        if st == 200: ok.append(model)
        time.sleep(4)
    if ok and not use:
        use = name
        pro = [n for n in ok if "pro" in n][:1]
        flash = sorted([n for n in ok if "flash" in n and "lite" not in n], reverse=True)[:1]
        order = pro + flash
rep["key_used"] = use
print("key used:", use, "models:", order)
if not use:
    json.dump(rep, open(f"{OUT}/report.json", "w"), ensure_ascii=False, indent=1); sys.exit(0)
key = os.environ[use]

STYLE = ("Read in standard Tehrani Persian, literary and poetic recitation, like a seasoned Iranian radio "
         "poetry reciter; pronounce بیت as beyt; clear word endings; natural pauses at each hemistich. "
         "Read only the Persian text below:")
TEXT = "این بیت از حافظ است.\n\n" + "\n".join([
    "یوسفِ گم‌گشته بازآید به کنعان، غم مخور",
    "کلبهٔ احزان شَوَد روزی گلستان، غم مخور",
    "ای دل غمدیده، حالت بِه شود، دل بَد مکن",
    "وین سرِ شوریده باز آید به سامان غم مخور"])
VOICES = [("male", v) for v in ("Charon", "Algenib", "Rasalgethi")] + [("female", v) for v in ("Sulafat", "Gacrux", "Kore")]

for model in order:
    quota_dead = False
    for g, v in VOICES:
        if quota_dead: break
        body = {"contents": [{"parts": [{"text": STYLE + "\n\n" + TEXT}]}],
                "generationConfig": {"responseModalities": ["AUDIO"],
                                     "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": v}}}}}
        r = {"model": model, "gender": g, "voice": v}
        for attempt in range(2):          # at most one retry
            t0 = time.time(); st, d = call(key, f"/models/{model}:generateContent", body)
            r.update(status=st, seconds=round(time.time() - t0, 1), attempt=attempt + 1)
            if st == 200: break
            if st == 403: quota_dead = True
            err = d.get("error") or {}
            r["error"] = err.get("message", "")[:400]
            if st == 429:
                delay = 30
                for det in err.get("details", []):
                    if det.get("retryDelay"): delay = int(float(det["retryDelay"].rstrip("s"))) + 2
                    for vio in det.get("violations", []) or []:
                        r.setdefault("quota", []).append(vio.get("quotaId"))
                if "limit: 0" in r["error"] or "PerDay" in json.dumps(r.get("quota", [])):
                    quota_dead = True; break
                if delay > 90: quota_dead = True; break
                time.sleep(delay)
            else:
                break
        if st == 200:
            try:
                part = next(p for p in d["candidates"][0]["content"]["parts"] if "inlineData" in p)
                pcm = base64.b64decode(part["inlineData"]["data"]); mime = part["inlineData"].get("mimeType", "")
                rate = 24000
                if "rate=" in mime: rate = int(mime.split("rate=")[1].split(";")[0])
                fn = f"{OUT}/{model}__{g}_{v}.wav"
                with wave.open(fn, "wb") as w:
                    w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pcm)
                r.update(file=fn, mime=mime, duration=round(len(pcm) / 2 / rate, 2))
                r["usage"] = d.get("usageMetadata")
            except Exception as e:
                r["parse_error"] = str(e)[:200]
        rep["renders"].append(r); print(json.dumps(r, ensure_ascii=False))
        time.sleep(22)                    # free tier is ~3 requests/min for TTS
rep["text"] = TEXT; rep["style"] = STYLE
json.dump(rep, open(f"{OUT}/report.json", "w"), ensure_ascii=False, indent=1)
