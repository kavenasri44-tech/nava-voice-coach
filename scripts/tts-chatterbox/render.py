#!/usr/bin/env python3
"""Chatterbox Persian narration renderer for Studio Nava (TEST — not wired into any daily workflow).

Engine: Resemble AI Chatterbox Multilingual (MIT) with the Persian T3 checkpoint
ramin-mahmoodi/Chatterbox-Persian-Expressive (MIT), zero-shot voice cloning from a
licence-clean reference clip in this folder. Runs on CPU.

Usage:
  python scripts/tts-chatterbox/render.py --date 2027-01-06 [--voice auto|female|male] [--max-scenes N] [--out out]
  python scripts/tts-chatterbox/render.py --text "..." --voice female --out out

Pause plan (Studio Nava standard): 0.20 s at «،», 0.45 s at sentence / hemistich end, 0.60 s at scene end.
Output: out/scene_<i>.wav, out/narration.wav, out/narration.mp3 (-16 LUFS, TP -1.5), out/report.json.
"""
import argparse, json, os, re, subprocess, sys, time
from pathlib import Path

import numpy as np
import soundfile as sf
import torch

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BASE_REPO, BASE_REV = "ResembleAI/chatterbox", "5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18"
FA_REPO, FA_REV = "ramin-mahmoodi/Chatterbox-Persian-Expressive", "db2ce3243b6e93af0b3e44bda1287cb530731a24"  # MIT at this revision
BASE_FILES = ["ve.pt", "s3gen.pt", "grapheme_mtl_merged_expanded_v1.json", "conds.pt", "Cangjie5_TC.json"]
REFS = {"female": HERE / "ref_female_tinyava_mana.wav", "male": HERE / "ref_male_piper_ganji_adabi.wav"}
MALE_CHARS = {"sedasaz", "parvaz", "navasaz"}
P_COMMA, P_SENT, P_SCENE = 0.20, 0.45, 0.60


def build_ckpt_dir() -> Path:
    """Base Chatterbox files + the Persian T3 placed under the name from_local() expects (only one T3 is loaded)."""
    from huggingface_hub import hf_hub_download
    d = Path(os.environ.get("CB_CKPT_DIR", Path.home() / ".cache" / "nava-chatterbox-fa"))
    d.mkdir(parents=True, exist_ok=True)
    for f in BASE_FILES:
        p = hf_hub_download(BASE_REPO, f, revision=BASE_REV)
        (d / f).unlink(missing_ok=True); (d / f).symlink_to(p)
    t3 = hf_hub_download(FA_REPO, "t3_fa_expressive.safetensors", revision=FA_REV)
    (d / "t3_mtl23ls_v2.safetensors").unlink(missing_ok=True); (d / "t3_mtl23ls_v2.safetensors").symlink_to(t3)
    return d


def patch_runtime():
    import perth
    if getattr(perth, "PerthImplicitWatermarker", None) is None:  # native lib missing (e.g. aarch64)
        perth.PerthImplicitWatermarker = perth.DummyWatermarker
    from chatterbox import mtl_tts
    orig = mtl_tts.punc_norm
    def punc_norm(text):  # Persian ؟ / ؛ are sentence enders; don't append a stray "."
        r = orig(text)
        return r[:-1] if r.endswith(("؟.", "؛.")) else r
    mtl_tts.punc_norm = punc_norm
    try:  # upstream stops after 2 repeated tokens (80 ms) and clips long Persian vowels; allow 6 (240 ms)
        import chatterbox.models.t3.inference.alignment_stream_analyzer as asa
        src = Path(asa.__file__).read_text(encoding="utf-8")
        old = "len(self.generated_tokens) >= 3 and\n            len(set(self.generated_tokens[-2:])) == 1"
        if old in src:
            print("note: patching AlignmentStreamAnalyzer repetition guard 2 -> 6 tokens", flush=True)
            Path(asa.__file__).write_text(src.replace(old, "len(self.generated_tokens) >= 6 and\n            len(set(self.generated_tokens[-6:])) == 1"), encoding="utf-8")
    except Exception as e:
        print("warn: could not patch repetition guard:", e)


def load_pron():
    p = ROOT / "content" / "youtube" / "pronunciations.json"
    if not p.exists(): return {}
    w = json.loads(p.read_text(encoding="utf-8")).get("words", {})
    return dict(sorted(w.items(), key=lambda kv: -len(kv[0])))


def apply_pron(text, pron):
    for k, v in pron.items():
        text = re.sub(r"(?<![\w\u064B-\u0652])" + re.escape(k) + r"(?![\w\u064B-\u0652])", v, text)
    return text


def plan(text):
    """[(chunk, pause_after)] — split at sentence enders, then at «،» when both sides have >= 2 words."""
    out = []
    sents = [s.strip() for s in re.split(r"(?<=[.!؟?؛])\s+", text.strip()) if s.strip()]
    for s in sents:
        parts, buf = [], ""
        for p in [x.strip() for x in s.split("،")]:
            if not p: continue
            buf = f"{buf}، {p}" if buf else p
            if len(buf.split()) >= 2: parts.append(buf); buf = ""
        if buf: parts = parts[:-1] + [f"{parts[-1]}، {buf}"] if parts else [buf]
        for j, p in enumerate(parts):
            out.append((p, P_COMMA if j < len(parts) - 1 else P_SENT))
    return out


def trim_fade(y, sr):
    idx = np.where(np.abs(y) > 0.01)[0]
    if len(idx): y = y[max(0, idx[0] - int(0.01 * sr)):min(len(y), idx[-1] + int(0.05 * sr))]
    f = min(len(y) // 4, 120); r = np.linspace(0, 1, f, dtype=np.float32); y = y.copy()
    if f: y[:f] *= r; y[-f:] *= r[::-1]
    return y


def loudnorm_mp3(src, dst, I=-16, TP=-1.5):
    """Two-pass EBU R128 loudnorm (single pass undershoots on narration with pauses)."""
    pre = "highpass=f=70,alimiter=limit=0.9:level=false"
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(src), "-af", f"{pre},loudnorm=I={I}:TP={TP}:LRA=11:print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    af = (f"{pre},loudnorm=I={I}:TP={TP}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", af, "-ar", "44100", "-b:a", "192k", str(dst)], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date"); ap.add_argument("--text"); ap.add_argument("--voice", default="auto")
    ap.add_argument("--max-scenes", type=int, default=0); ap.add_argument("--out", default="out")
    ap.add_argument("--exaggeration", type=float, default=0.40); ap.add_argument("--no-pron", action="store_true")
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    if a.date:
        pkg = json.loads((ROOT / "content" / "youtube" / f"{a.date}.json").read_text(encoding="utf-8"))
        scenes = [s.get("narration", "") for s in pkg["scenes"] if s.get("narration")]
        char = pkg.get("character", "")
    else:
        scenes, char = [a.text], ""
    if a.max_scenes: scenes = scenes[:a.max_scenes]
    voice = a.voice if a.voice != "auto" else ("male" if char in MALE_CHARS else "female")
    pron = {} if a.no_pron else load_pron()

    torch.set_num_threads(os.cpu_count() or 2)
    t0 = time.time(); patch_runtime()
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    model = ChatterboxMultilingualTTS.from_local(build_ckpt_dir(), "cpu")
    model.prepare_conditionals(str(REFS[voice]), exaggeration=a.exaggeration)
    load_s = time.time() - t0; sr = model.sr
    print(f"model ready in {load_s:.1f}s, voice={voice}, character={char}", flush=True)

    allseg, rep, gen_s = [], [], 0.0
    for i, sc in enumerate(scenes):
        segs = []
        chunks = plan(apply_pron(sc, pron))
        for j, (c, gap) in enumerate(chunks):
            torch.manual_seed(1234 + 100 * i + j); t1 = time.time()
            with torch.inference_mode():
                w = model.generate(c, language_id=None, exaggeration=a.exaggeration, cfg_weight=0.5,
                                   temperature=0.58, repetition_penalty=1.6)
            dt = time.time() - t1; gen_s += dt
            y = trim_fade(w.squeeze().cpu().numpy().astype(np.float32), sr)
            segs += [y, np.zeros(int((gap if j < len(chunks) - 1 else P_SCENE) * sr), np.float32)]
            rep.append({"scene": i, "text": c, "audio_s": round(len(y) / sr, 2), "cpu_s": round(dt, 1)})
            print(f"scene {i} chunk {j}: {len(y)/sr:.2f}s audio in {dt:.1f}s  {c}", flush=True)
        sw = np.concatenate(segs); sf.write(out / f"scene_{i}.wav", sw, sr); allseg.append(sw)
    full = np.concatenate(allseg); sf.write(out / "narration.wav", full, sr)
    loudnorm_mp3(out / "narration.wav", out / "narration.mp3")
    dur = len(full) / sr
    summary = {"engine": f"{BASE_REPO}@{BASE_REV[:7]} + {FA_REPO}@{FA_REV[:7]}", "voice": voice,
               "reference": REFS[voice].name, "date": a.date, "character": char, "audio_s": round(dur, 1),
               "load_s": round(load_s, 1), "gen_cpu_s": round(gen_s, 1),
               "cpu_s_per_audio_min": round(gen_s / dur * 60, 1), "threads": torch.get_num_threads(), "chunks": rep}
    (out / "report.json").write_text(json.dumps(summary, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({k: v for k, v in summary.items() if k != "chunks"}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
