#!/usr/bin/env python3
"""Road Trip music video renderer (Studio Nava). Stages, each short enough to run alone:
  python3 render.py shots A B   -> render shots A..B-1 to build/shot_XX.mp4
  python3 render.py ass         -> build/subs.ass
  python3 render.py final K     -> build/part_K.mp4 (subtitles burned, 4 parts)
  python3 render.py mux         -> out/road-trip.mp4 with the song (-14..-16 LUFS, -1 dBTP)
Inputs: img/*.png, leak.png, fonts/, cues.tsv, song.m4a
"""
import os, sys, subprocess, math
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
FPS = 30; W, H = 1920, 1080
SONG = os.environ.get("SONG", "song.m4a")
TOTAL = 215.40
# start, image, move, leak_in, leak_out, grade(day/dusk/night)
SHOTS = [
    (0.0,   "r01_road_wide", "push_in",  0, 1, "day"),
    (7.3,   "r10_aerial",    "pan_r",    1, 1, "day"),
    (17.6,  "r05_pov",       "push_in",  1, 1, "day"),
    (27.3,  "r02_car",       "pan_l",    1, 0, "day"),
    (31.7,  "r03_radio",     "push_in",  0, 1, "day"),
    (36.2,  "r07_interior",  "pull_out", 1, 1, "day"),
    (45.2,  "r04_tea",       "push_in",  1, 0, "day"),
    (52.8,  "r06_travelers", "pull_out", 0, 0, "day"),
    (59.0,  "r09_gauge",     "push_in",  0, 0, "day"),
    (62.6,  "r01_road_wide", "push_fast",0, 1, "day"),
    (68.6,  "r10_aerial",    "pan_l",    1, 0, "day"),
    (73.7,  "r03_radio",     "pull_out", 0, 0, "day"),
    (76.5,  "r05_pov",       "pan_r",    0, 0, "day"),
    (80.9,  "r02_car",       "push_in",  0, 1, "day"),
    (85.9,  "r06_travelers", "push_in",  1, 1, "day"),
    (96.6,  "r10_aerial",    "pull_out", 1, 0, "dusk"),
    (100.6, "r06_travelers", "pan_l",    0, 1, "dusk"),
    (105.4, "r08_suitcase",  "push_in",  1, 0, "day"),
    (109.6, "r05_pov",       "pan_l",    0, 0, "day"),
    (113.9, "r04_tea",       "pull_out", 0, 1, "day"),
    (118.5, "r07_interior",  "push_in",  1, 0, "dusk"),
    (122.9, "r09_gauge",     "pull_out", 0, 1, "dusk"),
    (127.9, "r12_night_road","push_in",  1, 0, "night"),
    (136.1, "r13_night_travelers","pan_r",0, 0, "night"),
    (141.7, "r07_interior",  "pan_l",    0, 0, "dusk"),
    (146.8, "r12_night_road","pull_out", 0, 0, "night"),
    (150.2, "r13_night_travelers","push_in",0,1,"night"),
    (155.2, "r11_sea_forest","push_in",  1, 1, "night"),
    (164.8, "r12_night_road","pan_r",    1, 0, "night"),
    (170.9, "r06_travelers", "push_in",  0, 1, "dusk"),
    (177.4, "r09_gauge",     "push_in",  1, 0, "dusk"),
    (180.2, "r01_road_wide", "push_fast",0, 0, "day"),
    (186.0, "r12_night_road","pan_l",    0, 1, "night"),
    (191.2, "r13_night_travelers","pull_out",1,1,"night"),
    (199.5, "r14_end",       "push_slow",1, 0, "night"),
]
LEAK = 0.45  # seconds of glow each side of a soft cut

def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(r.stderr[-3000:]); sys.exit(1)

def zexpr(move, N):
    t = f"(on/{N})"
    e = f"(0.5-0.5*cos(PI*{t}))"  # ease in-out
    cx = "iw/2-(iw/zoom/2)"; cy = "ih/2-(ih/zoom/2)"
    if move == "push_in":   return f"1.03+0.09*{e}", cx, cy
    if move == "push_slow": return f"1.0+0.06*{e}", cx, cy
    if move == "push_fast": return f"1.02+0.16*{t}", cx, f"ih/2-(ih/zoom/2)+ih*0.02*{t}"
    if move == "pull_out":  return f"1.13-0.10*{e}", cx, cy
    if move == "pan_r":     return "1.12", f"(iw-iw/zoom)*{e}", cy
    if move == "pan_l":     return "1.12", f"(iw-iw/zoom)*(1-{e})", cy
    raise ValueError(move)

GRADE = {
    "day":   "eq=contrast=1.05:saturation=1.06:gamma=0.98,colorbalance=rs=0.03:bs=-0.04:rh=0.04:bh=-0.05",
    "dusk":  "eq=contrast=1.05:saturation=1.0:gamma=0.97,colorbalance=rs=0.04:bs=-0.02:rh=0.05:bh=-0.04",
    "night": "eq=contrast=1.04:saturation=0.95:gamma=0.98,colorbalance=bs=0.02:rh=0.03:bh=-0.03",
}

def shot(i):
    st, img, move, li, lo, grade = SHOTS[i]
    en = SHOTS[i + 1][0] if i + 1 < len(SHOTS) else TOTAL
    d = en - st; N = round(en * FPS) - round(st * FPS)
    z, x, y = zexpr(move, N)
    vf = (f"[0:v]"
          f"zoompan=z='{z}':x='{x}':y='{y}':d={N}:s={W}x{H}:fps={FPS},{GRADE[grade]},setsar=1,format=yuv420p[b];")
    # light leak: alpha-faded warm glow at soft cuts
    fades = []
    if li: fades.append(f"fade=t=out:st=0:d={LEAK}:alpha=1")
    if lo: fades.append(f"fade=t=in:st={d-LEAK:.3f}:d={LEAK}:alpha=1")
    if not fades: fades.append("colorchannelmixer=aa=0")
    if li and lo:  # both: fade out at start, back in at end
        fades = [f"fade=t=out:st=0:d={LEAK}:alpha=1", f"fade=t=in:st={d-LEAK:.3f}:d={LEAK}:alpha=1"]
    vf += (f"[1:v]format=rgba,loop=loop={N}:size=1,setpts=N/{FPS}/TB,{','.join(fades)}[l];"
           f"[b][l]overlay=0:0:format=auto,vignette=angle=PI/4.6,noise=alls=5:allf=t,format=yuv420p[v]")
    if i == 0: vf = vf.replace("[v]", ",fade=t=in:st=0:d=1.2[v]")
    if i == len(SHOTS) - 1: vf = vf.replace("[v]", f",fade=t=out:st={d-1.4:.3f}:d=1.4[v]")
    os.makedirs("build", exist_ok=True)
    sh(["ffmpeg", "-v", "error", "-y", "-i", f"img2/{img}.png", "-i", "leak.png", "-filter_complex", vf, "-map", "[v]",
        "-frames:v", str(N), "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p",
        "-r", str(FPS), f"build/shot_{i:02d}.mp4"])
    print(f"shot {i} {img} {d:.2f}s {N}f", flush=True)

def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def ass():
    gold = "&H0044B5F5"; cream = "&H00E6F6FF"
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Vazirmatn,66,{cream},{cream},&H78000000,&H8C000000,-1,0,0,0,100,100,0,0,1,2.2,3,2,140,140,92,1
Style: HookEn,Vazirmatn,150,{gold},{gold},&H50000000,&H96000000,-1,0,0,0,100,100,6,0,1,0,4,5,100,100,0,1
Style: HookFa,Vazirmatn,66,{cream},{cream},&H50000000,&H96000000,-1,0,0,0,100,100,0,0,1,0,3,5,100,100,0,1
Style: Small,Vazirmatn,40,{cream},{cream},&H50000000,&H96000000,0,0,0,0,100,100,0,0,1,0,2,5,100,100,0,1
Style: End,Vazirmatn,108,{gold},{gold},&H50000000,&H96000000,-1,0,0,0,100,100,2,0,1,0,4,5,100,100,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    blur = r"\blur2"
    # hook title (in the sky, dark soft halo for contrast on the gold sky)
    halo = r"\bord7\3c&H0A0A0C&\3a&H70&\blur12"
    ev.append(f"Dialogue: 1,{ts(0.9)},{ts(6.7)},HookEn,,0,0,0,,{{\\fad(700,600)\\pos(960,300){halo}}}Road Trip")
    ev.append(f"Dialogue: 1,{ts(1.5)},{ts(6.7)},HookFa,,0,0,0,,{{\\fad(700,600)\\pos(960,420){halo}}}ما دو تا همسفر بی‌مقصدیم")
    ev.append(f"Dialogue: 1,{ts(2.1)},{ts(6.7)},Small,,0,0,0,,{{\\fad(700,600)\\pos(960,500){halo}}}رادیو نوا")
    for line in open("cues.tsv", encoding="utf-8"):
        line = line.rstrip("\n")
        if not line: continue
        a, b, txt = line.split("\t")
        ev.append(f"Dialogue: 0,{ts(float(a))},{ts(float(b))},Sub,,0,0,0,,{{\\fad(160,200){blur}}}{txt}")
    # end card
    halo = r"\bord6\3c&H0A0A0C&\3a&H70&\blur12"
    ev.append(f"Dialogue: 1,{ts(208.6)},{ts(215.2)},End,,0,0,0,,{{\\fad(800,900)\\pos(960,450){halo}}}studionava.ir")
    ev.append(f"Dialogue: 1,{ts(209.2)},{ts(215.2)},HookFa,,0,0,0,,{{\\fad(800,900)\\pos(960,580){halo}}}رادیو نوا · استودیو نوا")
    ev.append(f"Dialogue: 1,{ts(209.8)},{ts(215.2)},Small,,0,0,0,,{{\\fad(800,900)\\pos(960,665){halo}\\alpha&H20&}}Road Trip  ·  Kave N")
    open("build/subs.ass", "w", encoding="utf-8").write(hdr + "\n".join(ev) + "\n")
    print("ass ok", len(ev))

PARTS = [0.0, 24.0, 48.0, 72.0, 96.0, 120.0, 144.0, 168.0, 192.0, TOTAL]
def final(k):
    with open("build/list.txt", "w") as f:
        for i in range(len(SHOTS)): f.write(f"file 'shot_{i:02d}.mp4'\n")
    a, b = PARTS[k], PARTS[k + 1]
    vf = f"setpts=PTS+{a}/TB,subtitles=build/subs.ass:fontsdir=fonts,setpts=PTS-STARTPTS,format=yuv420p"
    sh(["ffmpeg", "-v", "error", "-y", "-ss", f"{a}", "-t", f"{b-a:.3f}", "-f", "concat", "-safe", "0", "-i", "build/list.txt",
        "-vf", vf, "-an", "-c:v", "libx264", "-preset", "faster",
        "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS), "-g", "60", f"build/part_{k}.mp4"])
    print("part", k, flush=True)

def prep():
    os.makedirs("img2", exist_ok=True)
    for img in sorted({s[1] for s in SHOTS}):
        out = f"img2/{img}.png"
        if not os.path.exists(out):
            sh(["ffmpeg", "-v", "error", "-y", "-i", f"img/{img}.jpg", "-vf",
                "scale=2880:1620:force_original_aspect_ratio=increase:flags=lanczos,crop=2880:1620", out])

def full():
    """CI: one pass from shots to the final video with burned subtitles and the song."""
    with open("build/list.txt", "w") as f:
        for i in range(len(SHOTS)): f.write(f"file 'shot_{i:02d}.mp4'\n")
    os.makedirs("out", exist_ok=True)
    sh(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "build/list.txt", "-i", SONG,
        "-map", "0:v", "-map", "1:a:0", "-vf", "subtitles=build/subs.ass:fontsdir=fonts,format=yuv420p",
        "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-maxrate", "16M", "-bufsize", "32M",
        "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", str(FPS), "-g", "60",
        "-af", "aresample=192000,volume=-0.5dB,alimiter=limit=0.82:attack=1:release=60:level=disabled,aresample=48000",
        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-t", f"{TOTAL}", "out/road-trip.mp4"])
    print("full ok")

def mux():
    with open("build/parts.txt", "w") as f:
        for k in range(len(PARTS) - 1): f.write(f"file 'part_{k}.mp4'\n")
    os.makedirs("out", exist_ok=True)
    sh(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "build/parts.txt", "-i", SONG,
        "-map", "0:v", "-map", "1:a:0", "-c:v", "copy",
        "-af", "aresample=192000,volume=-0.5dB,alimiter=limit=0.82:attack=1:release=60:level=disabled,aresample=48000", "-c:a", "aac", "-b:a", "256k",
        "-movflags", "+faststart", "-shortest", "out/road-trip.mp4"])
    print("mux ok")

if __name__ == "__main__":
    c = sys.argv[1]
    if c == "shots":
        for i in range(int(sys.argv[2]), min(int(sys.argv[3]), len(SHOTS))): shot(i)
    elif c == "ass": ass()
    elif c == "final": final(int(sys.argv[2]))
    elif c == "mux": mux()
    elif c == "prep": prep()
    elif c == "full": full()
