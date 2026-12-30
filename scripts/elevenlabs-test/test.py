#!/usr/bin/env python3
"""ElevenLabs Persian TTS test for Studio Nava. Publishes nothing. Never prints the key.
Hard budget: MAX_CHARS generated characters for the whole run."""
import json, os, sys, time, urllib.request, urllib.error, urllib.parse

KEY = os.environ.get("XI_KEY", "")
API = "https://api.elevenlabs.io"
OUT = "out"; os.makedirs(OUT, exist_ok=True)
MAX_CHARS = 2300
report = {"calls": [], "chars_used": 0, "renders": []}

def req(method, path, body=None, raw=False, timeout=120):
    url = API + path
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method,
        headers={"xi-api-key": KEY, "Content-Type": "application/json", "Accept": "*/*"})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            b = resp.read(); hdr = {k.lower(): v for k, v in resp.headers.items()}
            return resp.status, (b if raw else json.loads(b or b"{}")), hdr
    except urllib.error.HTTPError as e:
        txt = e.read().decode("utf-8", "replace")[:600]
        return e.code, {"error": txt}, {}
    except Exception as e:
        return -1, {"error": str(e)[:300]}, {}

def log(*a): print(*a, flush=True)

if not KEY:
    log("NO KEY in env (secret ELEVENLABS_SECRET_KEY missing?)"); report["fatal"] = "no key"
    json.dump(report, open(f"{OUT}/report.json", "w"), ensure_ascii=False, indent=1); sys.exit(0)

def sub():
    s, d, _ = req("GET", "/v1/user/subscription")
    if s != 200: return {"status": s, "error": d.get("error")}
    return {k: d.get(k) for k in ("tier", "character_count", "character_limit", "next_character_count_reset_unix", "voice_limit", "voice_slots_used", "can_use_instant_voice_cloning")}

report["subscription_before"] = sub(); log("subscription before:", report["subscription_before"])

s, models, _ = req("GET", "/v1/models")
mlist = []
if s == 200:
    for m in models:
        mlist.append({"id": m.get("model_id"), "name": m.get("name"), "can_tts": m.get("can_do_text_to_speech"),
                      "fa": any((l.get("language_id") == "fa") for l in m.get("languages", [])),
                      "cost_factor": m.get("model_rates", {}).get("character_cost_multiplier") if isinstance(m.get("model_rates"), dict) else None})
report["models"] = mlist; log("models:", json.dumps(mlist, ensure_ascii=False))
ids = [m["id"] for m in mlist]
use_models = [m for m in ("eleven_v3", "eleven_v4") if m in ids] or ["eleven_v3", "eleven_v4"]  # key may lack models_read
if not any(m == "eleven_v3" for m in ids): log("eleven_v3 not listed; will still try it")
v4like = [m for m in ids if m and "v4" in m and m != "eleven_v4"]
if v4like and "eleven_v4" not in use_models: use_models.append(v4like[0])

# own voices (premade etc.)
s, vv, _ = req("GET", "/v1/voices")
own = []
if s == 200:
    for v in vv.get("voices", []):
        own.append({"voice_id": v["voice_id"], "name": v.get("name"), "category": v.get("category"), "labels": v.get("labels"),
                    "verified_languages": [l.get("language") + ":" + str(l.get("accent")) for l in (v.get("verified_languages") or [])]})
report["own_voices"] = own; log("own voices:", len(own))

# shared library, Persian
def shared(gender):
    found = []
    for sort in ("usage_character_count_1y", "cloned_by_count"):
        q = urllib.parse.urlencode({"language": "fa", "gender": gender, "page_size": 50, "sort": sort})
        s, d, _ = req("GET", "/v1/shared-voices?" + q)
        if s != 200: log("shared-voices", gender, s, d.get("error", "")[:200]); continue
        for v in d.get("voices", []):
            if v["voice_id"] not in [f["voice_id"] for f in found]:
                found.append({k: v.get(k) for k in ("public_owner_id", "voice_id", "name", "accent", "gender", "age", "language", "locale",
                    "descriptive", "use_case", "category", "cloned_by_count", "usage_character_count_1y", "free_users_allowed", "description")}
                    | {"verified_languages": [(l.get("language"), l.get("accent"), l.get("locale")) for l in (v.get("verified_languages") or [])]})
    return found
BAD = ("afghan", "dari", "tajik", "kabul", "hazara", "herat")
def score(v):
    blob = " ".join(str(v.get(k) or "") for k in ("accent", "description", "name", "locale", "verified_languages")).lower()
    if any(b in blob for b in BAD): return -1
    if not v.get("free_users_allowed"): return -1
    sc = 0
    if any(w in blob for w in ("iran", "tehran", "standard", "persian", "farsi", "fa-ir")): sc += 5
    if v.get("use_case") in ("narrative_story", "narration", "informative_educational", "entertainment_tv"): sc += 2
    sc += min((v.get("cloned_by_count") or 0) / 200, 3) + min((v.get("usage_character_count_1y") or 0) / 2e6, 3)
    return sc
picked = []
report["shared"] = {}
for g in ("male", "female"):
    lst = shared(g); report["shared"][g] = lst
    lst = sorted([v for v in lst if score(v) >= 0], key=score, reverse=True)
    log(g, "candidates:", [(v["name"], v["accent"], v.get("locale"), v["cloned_by_count"], round(score(v), 1)) for v in lst[:10]])
    picked += [dict(v, src="shared") for v in lst[:2]]
if len(picked) < 2:  # fallback: multilingual premade voices
    pre = [v for v in own if v["category"] == "premade"]
    for v in pre[:4 - len(picked)]: picked.append(dict(v, src="premade"))
if not picked:  # key lacks voices_read: well-known ElevenLabs default (premade) voice ids
    picked = [{"name": "George", "voice_id": "JBFqnCBsd6RMkjVDRZzb", "gender": "male", "src": "premade-known"},
              {"name": "Brian", "voice_id": "nPczCjzI2devNBz1zQrb", "gender": "male", "src": "premade-known"},
              {"name": "Sarah", "voice_id": "EXAVITQu4vr4xnVeOR2A", "gender": "female", "src": "premade-known"},
              {"name": "Alice", "voice_id": "Xb7hH8MSUJpSbSDYk0k2", "gender": "female", "src": "premade-known"}]
report["picked"] = [{k: v.get(k) for k in ("name", "voice_id", "gender", "accent", "locale", "src")} for v in picked]
log("picked:", json.dumps(report["picked"], ensure_ascii=False))

TEXT = ("این بیت از حافظ است.\n\n"
        "یوسفِ گم‌گشته بازآید به کنعان، غم مخور\n"
        "کلبهٔ احزان شَوَد روزی گلستان، غم مخور\n\n"
        "ای دل غمدیده، حالت بِه شود، دل بَد مکن\n"
        "وین سرِ شوریده باز آید به سامان غم مخور")
report["text"] = TEXT; report["text_chars"] = len(TEXT); log("text chars:", len(TEXT))
added = []; dead_models = set(); STOP = [False]
def tts(model, v, tag):
    if STOP[0] or model in dead_models: return None
    if report["chars_used"] + len(TEXT) > MAX_CHARS: log("budget stop"); return None
    body = {"text": TEXT, "model_id": model, "language_code": "fa",
            "voice_settings": {"stability": 0.5, "similarity_boost": 0.75, "style": 0.0, "use_speaker_boost": True}}
    path = f"/v1/text-to-speech/{v['voice_id']}?output_format=mp3_44100_128"
    for attempt in range(2):  # at most 2 tries
        s, d, h = req("POST", path, body, raw=True, timeout=180)
        rec = {"model": model, "voice": v.get("name"), "voice_id": v["voice_id"], "status": s, "attempt": attempt,
               "char_header": h.get("character-cost") or h.get("x-character-count")}
        if s == 200:
            fn = f"{OUT}/{tag}.mp3"; open(fn, "wb").write(d)
            report["chars_used"] += len(TEXT); rec["file"] = fn; report["renders"].append(rec); log("OK", tag, len(d), "bytes", rec["char_header"]); return fn
        err = d.get("error", "") if isinstance(d, dict) else ""
        rec["error"] = err[:300]; report["calls"].append(rec); log("FAIL", tag, s, err[:300])
        if s == 401 or "quota" in err.lower(): STOP[0] = True; return None
        if "model" in err.lower() and s in (400, 404, 422) and "language_code" not in err: dead_models.add(model); return None
        if attempt == 0 and "language_code" in err:
            body.pop("language_code", None); continue
        if attempt == 0 and v.get("src") == "shared" and s in (400, 404, 422) and "voice" in err.lower() and v["voice_id"] not in added:
            s2, d2, _ = req("POST", f"/v1/voices/add/{v['public_owner_id']}/{v['voice_id']}", {"new_name": "nava-test-" + v["name"][:20]})
            log("add shared voice", s2, str(d2)[:200])
            if s2 == 200:
                added.append(d2.get("voice_id", v["voice_id"])); v["voice_id"] = d2.get("voice_id", v["voice_id"])
                path = f"/v1/text-to-speech/{v['voice_id']}?output_format=mp3_44100_128"; continue
        return None
    return None

def slug(x): return "".join(c if c.isalnum() else "_" for c in (x or "v"))[:24]
for model in use_models:
    for v in picked:
        tts(model, v, f"{model}__{v.get('gender') or 'x'}__{slug(v.get('name'))}")
# v2 multilingual comparison for the first male + first female only, if budget allows
for v in picked[:1] + picked[2:3]:
    tts("eleven_multilingual_v2", v, f"eleven_multilingual_v2__{v.get('gender') or 'x'}__{slug(v.get('name'))}")

for vid in added:  # leave the library as we found it
    s, _, _ = req("DELETE", f"/v1/voices/{vid}"); log("removed test voice", s)
time.sleep(3)
report["subscription_after"] = sub(); log("subscription after:", report["subscription_after"])
log("chars_used (by text length):", report["chars_used"])
json.dump(report, open(f"{OUT}/report.json", "w"), ensure_ascii=False, indent=1)
