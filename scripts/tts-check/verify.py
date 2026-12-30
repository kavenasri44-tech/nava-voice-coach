#!/usr/bin/env python3
"""Whisper round-trip gate for Studio Nava narration.

Every narrated line is transcribed back with faster-whisper (Persian) and compared,
word by word, with the source text. Any word the ear does not hear as written fails
the render. Short vowels are not written in Persian, so this catches wrong words,
dropped/added syllables and consonant slips, not a wrong short vowel; that is what the
homograph check (homographs.py) is for.

Usage:  verify.py manifest.json [--report out.json]
manifest: [{"id": "...", "text": "<source text as shown>", "audio": "<wav/mp3>"}]
Exit 1 if any line fails.
Env: TTS_VERIFY_MODEL (default large-v3-turbo), TTS_VERIFY_MAX_CER (default 0.0 after allowlist).
"""
import json, os, re, sys, difflib, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
HARAKAT = re.compile("[\u064B-\u065F\u0670\u06D6-\u06ED]")
# Letters that sound the same in standard Persian; whisper may write either spelling.
FOLD = str.maketrans({"ذ": "ز", "ض": "ز", "ظ": "ز", "ث": "س", "ص": "س", "ط": "ت", "ح": "ه",
                      "ق": "غ", "ع": "ا", "ء": "", "ئ": "ی", "آ": "ا", "ؤ": "و", "أ": "ا", "إ": "ا", "ٱ": "ا"})
DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def load_allow():
    p = os.path.join(HERE, "allowlist.json")
    raw = json.load(open(p, encoding="utf8")) if os.path.exists(p) else {}
    pairs = {(fold(a), fold(b)) for a, b in raw.get("heardAs", [])}
    skip = {fold(w) for w in raw.get("ignoreWords", [])}
    return pairs, skip


def tokens(s):
    s = HARAKAT.sub("", str(s)).translate(DIGITS)
    s = s.replace("ي", "ی").replace("ى", "ی").replace("ك", "ک").replace("ة", "ه").replace("ۀ", "ه")
    s = s.replace("هٔ", "ه").replace("ه\u200cی ", "ه ").replace("ه\u200cی\u200c", "ه ")
    s = re.sub("ه\u200cی$", "ه", s)
    s = s.replace("\u200c", " ").replace("\u200f", "").replace("\u200e", "")
    s = re.sub(r"[^\w\s]|_", " ", s)
    return s.split()


def fold(w):
    w = "".join(tokens(w)).translate(FOLD)
    # Silent waw: خوا/خوی are said kha/khi.
    w = w.replace("خوا", "خا").replace("خوی", "خی")
    return re.sub("ا+", "ا", w)                    # مصراع (folded مصراا) ~ مصرا: final ع is a glottal stop


def _liaison(words):
    """Join a word group the way it is said: a vowel-initial word after another word loses its
    written alef (دل ار → دلر, باشد اندر → باشدندر, نوح است → نوهست)."""
    out = ""
    for i, w in enumerate(words):
        out += w[1:] if i and w.startswith("ا") and len(w) > 1 else w
    return out.replace("ه", "")


def same_sound(a, b, aw=None, bw=None):
    """a, b: folded word groups with spaces removed. Accept spacing, clitic and liaison spellings only."""
    if a == b:
        return True
    if aw is not None and bw is not None and _liaison(aw) == _liaison(bw):
        return True
    if a.endswith("ا") and b == a + "ن":            # tanvin: دائماً is said dā'eman
        return True
    # بِبخشا heard as «به بخشا»; بسته‌اند as «بستند»; ضربی است as «ضربیست»
    for x0 in {b, b.replace("به", "ب")}:
      for x in {x0, x0.replace("ند", "هاند"), x0.replace("یست", "یاست"), x0.replace("ست", "هاست")}:
        if x == a:
            return True
        if x == a + "ه" or x + "ه" == a:         # written ezafe/silent he: ترکِ ~ ترکه
            return True
        if x.replace("که", "ک") == a:             # ترکِ من ~ «تر که من»
            return True
        if len(x) == len(a) + x.count("و") - a.count("و") and _o_insert(a, x):  # whisper writes short o as و: خشک ~ خوشک
            return True
    return False


def _o_insert(a, b):
    """True if b is a with only extra «و» letters (a short o written out)."""
    i = 0
    for ch in b:
        if i < len(a) and ch == a[i]:
            i += 1
        elif ch != "و":
            return False
    return i == len(a) and b != a


def diff(src, heard, allow, skip):
    r = [fold(w) for w in tokens(src)]
    h = [fold(w) for w in tokens(heard)]
    errs = []
    sm = difflib.SequenceMatcher(a=r, b=h, autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            continue
        a, b = " ".join(r[i1:i2]), " ".join(h[j1:j2])
        if same_sound(a.replace(" ", ""), b.replace(" ", ""), r[i1:i2], h[j1:j2]):
            continue
        if (a, b) in allow or (a.replace(" ", ""), b.replace(" ", "")) in allow or any(
                x in a.split() and y in b.split() and len(a.split()) == 1 for x, y in allow):
            continue
        if _resolved(r[i1:i2], h[j1:j2], allow):
            continue
        if a and all(w in skip for w in a.split()) and not b:
            continue
        errs.append({"source": " ".join(tokens(src)[i1:i2]) or "∅", "heard": " ".join(tokens(heard)[j1:j2]) or "∅"})
    return errs, len(r)


def _resolved(aw, bw, allow):
    """Multi-word chunk: apply allowed spellings and tanvin to what was heard, then compare as said."""
    hs = " " + " ".join(bw) + " "
    for x, y in sorted(allow, key=lambda p: -len(p[1])):
        if y and x != y:
            hs = hs.replace(" " + y + " ", " " + x + " ")
    hw = hs.split()
    for w in aw:                                    # tanvin
        if w.endswith("ا") and w + "ن" in hw:
            hw[hw.index(w + "ن")] = w
    A, B = "".join(aw), "".join(hw)
    return A == B or _liaison(aw) == _liaison(hw) or same_sound(A, B)


def decode(path):
    import numpy as np
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.int16).astype(np.float32) / 32768


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    manifest = json.load(open(sys.argv[1], encoding="utf8"))
    items = manifest["items"] if isinstance(manifest, dict) else manifest
    # Per-package acceptances: pairs a person listened to and confirmed are said right.
    extra = {(fold(p["source"]), fold(p["heard"])) for p in (manifest.get("accept", []) if isinstance(manifest, dict) else [])}
    report_path = sys.argv[sys.argv.index("--report") + 1] if "--report" in sys.argv else None
    from faster_whisper import WhisperModel
    model = WhisperModel(os.environ.get("TTS_VERIFY_MODEL", "large-v3-turbo"), device="cpu", compute_type="int8")
    allow, skip = load_allow()
    allow |= extra
    out, bad = [], 0
    # Lines are checked in windows of up to ~26 s (one Whisper pass each) with 1.2 s of
    # silence between them; each heard word goes back to the line whose span holds it.
    import numpy as np
    SR, GAP, WIN = 16000, 1.2, 26.0
    audio = [decode(it["audio"]) for it in items]
    windows, cur, length = [], [], 0.0
    for k, a in enumerate(audio):
        d = len(a) / SR
        if cur and length + GAP + d > WIN:
            windows.append(cur); cur, length = [], 0.0
        cur.append(k); length += d + (GAP if len(cur) > 1 else 0)
    if cur:
        windows.append(cur)
    heard = {k: [] for k in range(len(items))}
    gap = np.zeros(int(GAP * SR), np.float32)
    for win in windows:
        pieces, spans, t = [], [], 0.0
        for j, k in enumerate(win):
            if j:
                pieces.append(gap); t += GAP
            pieces.append(audio[k]); spans.append((k, t, t + len(audio[k]) / SR)); t += len(audio[k]) / SR
        segs, _ = model.transcribe(np.concatenate(pieces), language="fa", beam_size=5, vad_filter=False,
                                   condition_on_previous_text=False, temperature=0.0, word_timestamps=True)
        for s in segs:
            for w in s.words or []:
                mid = (w.start + w.end) / 2
                k = min(spans, key=lambda sp: 0 if sp[1] <= mid <= sp[2] else min(abs(mid - sp[1]), abs(mid - sp[2])))[0]
                heard[k].append(w.word.strip())
    def alone(k):
        segs, _ = model.transcribe(audio[k], language="fa", beam_size=5, vad_filter=False,
                                   condition_on_previous_text=False, temperature=0.0)
        return " ".join(s.text.strip() for s in segs)

    for k, it in enumerate(items):
        h = " ".join(heard[k])
        errs, n = diff(it["text"], h, allow, skip)
        if errs and len(next(w for w in windows if k in w)) > 1:
            # A window can shift a word across a line boundary; judge a failing line on its own.
            h = alone(k)
            errs, n = diff(it["text"], h, allow, skip)
        ok = not errs
        bad += 0 if ok else 1
        out.append({"id": it.get("id"), "ok": ok, "source": it.get("shown", it["text"]), "voiced": it["text"], "heard": h, "errors": errs, "words": n})
        mark = "ok  " if ok else "FAIL"
        print(f"{mark} {it.get('id','')}: " + ("" if ok else "; ".join(f"«{e['source']}» heard «{e['heard']}»" for e in errs)), flush=True)
    if report_path:
        json.dump(out, open(report_path, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(f"tts-verify: {len(items) - bad}/{len(items)} lines heard exactly as written")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
