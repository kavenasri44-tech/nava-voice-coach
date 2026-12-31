// Nava daily YouTube publisher.
// Reads content/youtube/<date>.json (Tehran date), checks originality and poems,
// makes narration (one free edge-tts narrator by default, or Gemini per-character voices), renders brand
// scenes with headless Chrome, assembles an MP4 with ffmpeg, then uploads it to
// YouTube as private with publishAt = 21:00 Tehran.
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, "content/youtube");
const OUT = path.join(ROOT, "build/youtube");
const DRY = String(process.env.DRY_RUN || "").toLowerCase() === "true";
const TTS_MODELS = ["gemini-2.5-flash-preview-tts", "gemini-2.5-pro-preview-tts"];
const SAMPLE_RATE = 24000;
// "edge" = free Microsoft neural voice, one narrator for every video (default).
// "gemini" = per-character Gemini voices (needs a paid Gemini API project).
const TTS_PROVIDER = (process.env.TTS_PROVIDER || "edge").toLowerCase();
const NARRATOR_VOICE = process.env.NARRATOR_VOICE || "fa-IR-DilaraNeural";
const PUBLISH_HOUR_TEHRAN = "21:00";

const log = (...a) => console.log("[youtube]", ...a);
const fail = (msg) => {
  console.error(`::error::${msg}`);
  process.exit(1);
};

function tehranDate() {
  const now = new Date(Date.now() + 3.5 * 3600 * 1000); // Iran has no DST since 2022
  return now.toISOString().slice(0, 10);
}

// ---------- originality ----------
const norm = (s) =>
  String(s)
    .replace(/[\u064B-\u065F\u0670]/g, "") // diacritics
    .replace(/[\u200c\u200f\u200e]/g, " ")
    .replace(/[يئ]/g, "ی") // ملائک = ملایک on Ganjoor
    .replace(/[أإ]/g, "ا")
    .replace(/ك/g, "ک")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

function shingles(text, n = 6) {
  const w = norm(text).split(" ");
  const set = new Set();
  for (let i = 0; i + n <= w.length; i++) set.add(w.slice(i, i + n).join(" "));
  return set;
}

function overlap(a, b) {
  if (!a.size) return 0;
  let hit = 0;
  for (const s of a) if (b.has(s)) hit++;
  return hit / a.size;
}

async function getJson(url, tries = 4, ms = 20000) {
  let last = "";
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
      if (res.ok) return await res.json();
      last = `HTTP ${res.status}`;
    } catch (e) {
      last = e?.name === "TimeoutError" ? `timeout after ${ms / 1000}s` : String(e?.message || e);
    }
    if (i < tries - 1) await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
  }
  fail(`Could not read ${url}: ${last}`);
}

async function verifyPoems(pkg) {
  for (const q of pkg.poems || []) {
    const page = await getJson(
      `https://api.ganjoor.net/api/ganjoor/page?url=${encodeURIComponent(q.ganjoor)}`
    );
    const source = norm(page?.poem?.plainText || "");
    for (const line of q.lines) {
      if (!source.includes(norm(line))) fail(`Poem line not found on Ganjoor ${q.ganjoor}: «${line}»`);
    }
    log(`poem verified on Ganjoor: ${q.ganjoor}`);
  }
}

// Spoken text of a scene: narration, or a dialogue scene's lines joined in order.
const sceneText = (s) => s.narration ?? (s.lines || []).map((l) => l.text).join(" ");

function checkOriginality(pkg, date) {
  const c = pkg.checks || {};
  if (c.original !== true) fail("checks.original must be true (script written fresh for Nava).");
  if (c.musicFromNavaArchive !== true) fail("checks.musicFromNavaArchive must be true.");
  if (pkg.approved !== true) fail("approved must be true before a package is published.");
  // Compare narration against every other package so nothing repeats itself.
  const mine = shingles(norm(pkg.scenes.map(sceneText).join(" ")).replace(quotedPoems(pkg), " "));
  for (const f of fs.readdirSync(CONTENT)) {
    if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(f) || f.startsWith(date)) continue;
    const other = JSON.parse(fs.readFileSync(path.join(CONTENT, f), "utf8"));
    const o = overlap(mine, shingles(other.scenes.map(sceneText).join(" ")));
    if (o > 0.15) fail(`Narration repeats ${f} (${Math.round(o * 100)}% shared phrases).`);
  }
  log("originality checks passed");
}

function quotedPoems(pkg) {
  const lines = (pkg.poems || []).flatMap((p) => p.lines).map((l) => norm(l)).filter(Boolean);
  return lines.length ? new RegExp(lines.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g") : /$^/;
}

// ---------- TTS ----------
// Splits narration into sentences, voices each one, and joins them with real pauses.
// Returns subtitle cues [{text, start, end}] in seconds.
function sentences(text) {
  return String(text)
    .split(/(?<=[.!?؟؛:])\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}
const PAUSE_AFTER = (t) => (/[؛:]$/.test(t) ? 0.45 : /[؟?!]$/.test(t) ? 0.75 : 0.65);

function silence(file, seconds) {
  execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", `anullsrc=r=${SAMPLE_RATE}:cl=mono`, "-t", seconds.toFixed(2), "-c:a", "pcm_s16le", file], { stdio: "ignore" });
}

// Pronunciation fixes: content/youtube/pronunciations.json maps a word to the spelling the
// voice should read (diacritics or a phonetic respelling). Applied only to the text sent to
// the TTS voice; subtitles always show the original words.
const PRON = (() => {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(CONTENT, "pronunciations.json"), "utf8"));
    const words = raw.words || raw;
    return Object.entries(words).filter(([k, v]) => !k.startsWith("_") && typeof v === "string" && k.trim());
  } catch {
    return [];
  }
})();
const PRON_MAP = new Map(PRON.map(([k, v]) => [k, v]));
// Whole words only, with common attached suffixes kept as they are (گلو -> گلویتان, شل -> شل‌کن).
const PRON_SUFFIX = "(?:\u200c?(?:هایتان|هایشان|هایمان|هایت|هایش|هایم|های|ها|یتان|یشان|یمان|یت|یش|یم|ی|تان|شان|مان|ای|اش|ام|ات|ت|ش|م|تر|ترین))?";
const PRON_RE = PRON.length
  ? new RegExp(
      `(?<![\\p{L}\\p{M}])(${PRON.map(([k]) => k)
        .sort((a, b) => b.length - a.length)
        .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("|")})(${PRON_SUFFIX})(?![\\p{L}\\p{M}])`,
      "gu"
    )
  : null;
const forVoice = (text) => (PRON_RE ? String(text).replace(PRON_RE, (_, w, suf) => (PRON_MAP.get(w) ?? w) + suf) : String(text));

async function speakOne(text, character, wavFile) {
  text = forVoice(text);
  if (TTS_PROVIDER === "gemini") return writeWav(wavFile, await tts(text, character));
  const txt = wavFile.replace(/\.wav$/, ".txt");
  const mp3 = wavFile.replace(/\.wav$/, ".mp3");
  fs.writeFileSync(txt, text);
  const voice = process.env.NARRATOR_VOICE || character.edgeVoice || NARRATOR_VOICE;
  let err = "";
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      execFileSync("edge-tts", ["--voice", voice, `--rate=${character.edgeRate || "-8%"}`, `--pitch=${character.edgePitch || "+0Hz"}`, "-f", txt, "--write-media", mp3], { stdio: "pipe" });
      // Trim edge silence so our own pauses are the only ones.
      execFileSync("ffmpeg", ["-y", "-i", mp3, "-af", "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse", "-ar", String(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", wavFile], { stdio: "ignore" });
      return;
    } catch (e) {
      err = String(e.stderr || e.message).slice(0, 400);
      await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)));
    }
  }
  fail(`Narration (edge-tts, ${voice}) failed: ${err}`);
}

async function narrate(text, character, wavFile) {
  return narrateParts(sentences(text).map((t) => ({ text: t, character })), wavFile);
}

// Dialogue: each line in its speaker's voice; a short natural pause when the speaker changes.
const TURN_PAUSE = 0.42;
async function narrateDialogue(lines, cast, wavFile) {
  const parts = [];
  lines.forEach((l, li) => {
    const character = cast[l.speaker];
    if (!character) fail(`Unknown speaker "${l.speaker}" in a dialogue line.`);
    const ss = sentences(l.text);
    ss.forEach((t, k) => parts.push({ text: t, character, speaker: l.speaker, turnEnd: k === ss.length - 1 && li < lines.length - 1 }));
  });
  return narrateParts(parts, wavFile);
}

async function narrateParts(parts, wavFile) {
  const files = [];
  const cues = [];
  let t = 0.35; // breath before the first sentence
  const lead = wavFile.replace(/\.wav$/, "_lead.wav");
  silence(lead, t);
  files.push(lead);
  for (const [k, part] of parts.entries()) {
    const line = part.text;
    const w = wavFile.replace(/\.wav$/, `_${k}.wav`);
    await speakOne(line, part.character, w);
    const d = dur(w);
    cues.push({ text: line, start: t, end: t + d, speaker: part.speaker });
    files.push(w);
    const gap = part.turnEnd ? TURN_PAUSE : PAUSE_AFTER(line);
    const g = wavFile.replace(/\.wav$/, `_${k}_gap.wav`);
    silence(g, gap);
    files.push(g);
    t += d + gap;
  }
  const list = wavFile.replace(/\.wav$/, "_list.txt");
  fs.writeFileSync(list, files.map((f) => `file '${f}'`).join("\n"));
  execFileSync("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", list, "-ar", String(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", wavFile], { stdio: "ignore" });
  return cues;
}

async function tts(text, character) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) fail("GEMINI_API_KEY secret is missing.");
  let last = "";
  for (const model of TTS_MODELS) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          signal: AbortSignal.timeout(180000),
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${character.style}\nفقط متن زیر را بخوان و چیزی اضافه نکن:\n\n${text}` }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: character.voice } } },
            },
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const b64 = parts.map((p) => p.inlineData?.data).filter(Boolean);
      if (res.ok && b64.length) return Buffer.concat(b64.map((d) => Buffer.from(d, "base64")));
      last = data?.error?.message || `HTTP ${res.status}`;
      await new Promise((r) => setTimeout(r, 4000 * (attempt + 1)));
    }
  }
  fail(`Gemini TTS failed: ${last}`);
}

function writeWav(file, pcm) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SAMPLE_RATE, 24);
  h.writeUInt32LE(SAMPLE_RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, pcm]));
}

// ---------- scenes ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const FONT = `<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;800;900&family=Noto+Nastaliq+Urdu:wght@400;700&display=block" rel="stylesheet">`;
const fileUrl = (rel) => `file://${path.join(ROOT, rel)}`;

// Full frame for one scene: brand background, the character's fixed portrait, headline, progress.
function sceneHtml({ text, kicker, character, endCard, vertical, index = 0, count = 1 }) {
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const A = character.accent || "#F5B544";
  const portrait = fileUrl(character.portrait || "public/podcast-cover.jpg");
  const bars = Array.from({ length: count }, (_, k) => `<i class="${k <= index ? "on" : ""}"></i>`).join("");
  const headline = esc(text).replace(/\n/g, "<br>");
  const P = vertical ? 600 : 640; // portrait size
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT}
<style>
*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;background:#0A0A0C;font-family:Vazirmatn,'Noto Naskh Arabic',sans-serif;color:#F3EEE4}
.bg{position:absolute;inset:-40px;background:url('${fileUrl("public/podcast-cover.jpg")}') center/cover;filter:blur(28px) brightness(.35) saturate(1.2)}
.glow{position:absolute;inset:0;background:
  radial-gradient(ellipse 55% 40% at ${vertical ? "50% 30%" : "25% 50%"}, ${A}33 0%, transparent 70%),
  radial-gradient(ellipse 40% 30% at 85% 92%, #F5B54422 0%, transparent 70%),
  linear-gradient(180deg, rgba(10,10,12,.35), rgba(10,10,12,.9))}
.grain{position:absolute;inset:0;opacity:.07;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence baseFrequency='.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.frame{position:absolute;inset:${vertical ? 34 : 28}px;border:1.5px solid #F5B54455;border-radius:${vertical ? 46 : 38}px}
.bars{position:absolute;top:${vertical ? 62 : 52}px;left:${vertical ? 80 : 90}px;right:${vertical ? 80 : 90}px;display:flex;gap:10px;direction:rtl}
.bars i{flex:1;height:7px;border-radius:9px;background:#ffffff22}.bars i.on{background:#F5B544}
.logo{position:absolute;top:${vertical ? 98 : 84}px;right:${vertical ? 80 : 90}px;display:flex;align-items:center;gap:14px;font-weight:900;font-size:${vertical ? 40 : 34}px;color:#F5B544}
.logo img{width:${vertical ? 64 : 56}px;height:${vertical ? 64 : 56}px;border-radius:16px}
.main{position:absolute;${vertical
    ? `left:70px;right:70px;top:210px;display:flex;flex-direction:column;align-items:center;gap:34px;text-align:center`
    : `left:110px;right:110px;top:150px;bottom:250px;display:flex;flex-direction:row;align-items:center;gap:90px`}}
.pic{position:relative;flex:none;width:${P}px;height:${P}px}
.pic:before{content:"";position:absolute;inset:-26px;border-radius:50%;background:radial-gradient(circle, ${A}55 0%, transparent 68%)}
.pic img{position:relative;width:100%;height:100%;object-fit:cover;border-radius:${P / 2}px ${P / 2}px 40px 40px;border:3px solid ${A};box-shadow:0 30px 80px rgba(0,0,0,.6)}
.who{display:flex;flex-direction:column;gap:6px;align-items:${vertical ? "center" : "flex-start"}}
.name{font-weight:900;font-size:${vertical ? 50 : 46}px;color:${A}}
.role{font-weight:600;font-size:${vertical ? 32 : 30}px;color:#F3EEE4cc}
.copy{display:flex;flex-direction:column;gap:26px;align-items:${vertical ? "center" : "flex-start"};text-align:${vertical ? "center" : "right"}}
.kicker{display:inline-block;padding:10px 30px;border-radius:999px;background:#F5B544;color:#0A0A0C;font-weight:800;font-size:${vertical ? 36 : 32}px}
.text{font-weight:900;font-size:${vertical ? (endCard ? 76 : 70) : 70}px;line-height:1.5;text-shadow:0 4px 30px rgba(0,0,0,.8)}
.end .text{color:#F5B544}
.cta{display:inline-block;margin-top:10px;padding:22px 54px;border-radius:999px;border:3px solid #F5B544;color:#F5B544;font-weight:900;font-size:${vertical ? 54 : 48}px;direction:ltr;box-shadow:0 0 60px #F5B54444}
.site{position:absolute;bottom:${vertical ? 72 : 56}px;left:0;right:0;text-align:center;font-weight:700;font-size:${vertical ? 34 : 30}px;color:#F5B544cc;direction:ltr;letter-spacing:.5px}
</style></head><body class="${endCard ? "end" : ""}">
<div class="bg"></div><div class="glow"></div><div class="grain"></div><div class="frame"></div>
${endCard ? "" : `<div class="bars">${bars}</div>`}
<div class="logo"><img src="${fileUrl("public/icon.svg")}"><span>استودیو نوا</span></div>
<div class="main">
  <div class="pic"><img src="${portrait}"></div>
  <div class="copy">
    <div class="who"><div class="name">${esc(character.name)}</div><div class="role">${esc(character.role)}</div></div>
    ${kicker ? `<div><span class="kicker">${esc(kicker)}</span></div>` : ""}
    ${endCard ? `<div class="text">${headline.split("<br>")[0]}</div><div class="cta">studionava.ir</div>` : `<div class="text">${headline}</div>`}
  </div>
</div>
<div class="site">studionava.ir · رادیو ۲۴ ساعته نوا · t.me/studonava</div>
</body></html>`;
}

// Transparent overlay with the sentence being spoken, like broadcast subtitles.
function subtitleHtml(text, vertical) {
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT}
<style>
*{margin:0;box-sizing:border-box}
html,body{background:transparent}
body{width:${W}px;height:${H}px;overflow:hidden;font-family:Vazirmatn,'Noto Naskh Arabic',sans-serif}
.sub{position:absolute;left:${vertical ? 60 : 220}px;right:${vertical ? 60 : 220}px;bottom:${vertical ? 250 : 120}px;display:flex;justify-content:center}
.sub span{padding:${vertical ? "26px 38px" : "20px 40px"};border-radius:28px;background:rgba(10,10,12,.78);border:1.5px solid #F5B54466;color:#FFF8EC;font-weight:600;font-size:${vertical ? 46 : 42}px;line-height:1.7;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.5)}
</style></head><body><div class="sub"><span>${esc(text)}</span></div></body></html>`;
}

// ---------- cinematic look ----------
// A short film, not a template: full-bleed scene art cut into shots (wide, then detail),
// slow camera moves, rack-focus dissolves, drifting gold dust, golden sound-smoke that
// breathes with the voice, light leaks at the cuts, film grain, letterbox on long videos.
// Text: a calligraphic hook on the first two seconds, a small character badge, and the
// synced subtitle. Everything is computed from the package, so the same input renders the same film.
const CINE_FONT = "Vazirmatn,'Noto Naskh Arabic','Noto Sans Arabic',sans-serif";
const CALLI_FONT = "'Noto Nastaliq Urdu','Vazirmatn','Noto Naskh Arabic',serif";
const XFADE_FRAMES = 24; // every dissolve is 0.8 s (whole frames keep picture and sound in sync)
const XFADE = XFADE_FRAMES / 30;
const FPS = 30;
const TAZHIB = "content/youtube/art/tazhib-corner.png";
const SMOKE = "content/youtube/art/smoke.jpg";
const LETTERBOX = (vertical) => (vertical ? 0 : 80); // px bars on long (16:9) videos

function overlayPage(vertical, css, body) {
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT}
<style>
*{margin:0;box-sizing:border-box}
html,body{background:transparent}
body{width:${W}px;height:${H}px;overflow:hidden;font-family:${CINE_FONT};color:#FFF8EC}
${css}
</style></head><body>${body}</body></html>`;
}

const tazhibCss = (size, opacity) => `
.tz{position:absolute;width:${size}px;height:${size}px;background:url('${fileUrl(TAZHIB)}') center/contain no-repeat;opacity:${opacity};filter:drop-shadow(0 0 12px rgba(245,181,68,.45))}
.tz.tr{top:0;right:0}.tz.tl{top:0;left:0;transform:scaleX(-1)}.tz.br{bottom:0;right:0;transform:scaleY(-1)}.tz.bl{bottom:0;left:0;transform:scale(-1,-1)}`;

// Subtitle at the lower third: clean type, soft shadow, no box. In a dialogue the active
// speaker gets a small glowing portrait and name on their own side.
function cineSubtitleHtml(text, vertical, speaker = null) {
  const lb = LETTERBOX(vertical);
  const S = vertical ? 92 : 78;
  const side = speaker?.side === "left" ? "left" : "right";
  const badge = speaker
    ? `<div class="who ${side}"><img src="${fileUrl(speaker.character.portrait || "public/podcast-cover.jpg")}"><b>${esc(speaker.character.name)}</b></div>`
    : "";
  return overlayPage(vertical, `
.wrap{position:absolute;left:${vertical ? 64 : 240}px;right:${vertical ? 64 : 240}px;bottom:${vertical ? 360 : 40 + lb}px;display:flex;flex-direction:column;gap:${vertical ? 18 : 12}px}
.sub{display:flex;justify-content:center;text-align:center}
.sub span{font-weight:600;font-size:${vertical ? 50 : 44}px;line-height:1.75;color:#FFF8EC;
  text-shadow:0 0 2px rgba(0,0,0,.9),0 2px 6px rgba(0,0,0,.85),0 6px 28px rgba(0,0,0,.75),0 0 60px rgba(10,10,12,.6)}
.who{display:flex;align-items:center;gap:14px;align-self:flex-start}
.who.left{align-self:flex-end}
.who img{width:${S}px;height:${S}px;border-radius:50%;object-fit:cover;border:2.5px solid #F5B544;
  box-shadow:0 0 0 6px rgba(245,181,68,.12),0 0 34px rgba(245,181,68,.55)}
.who b{font-weight:800;font-size:${vertical ? 34 : 30}px;color:#F5B544;text-shadow:0 0 18px rgba(245,181,68,.35),0 2px 10px rgba(0,0,0,.9)}`,
    `<div class="wrap">${badge}<div class="sub"><span>${esc(text)}</span></div></div>`);
}

// Hook headline in a calligraphic hand with tazhib light in the corners; first two seconds only.
function cineHookHtml(text, vertical) {
  const lines = esc(text).split(/\n/).join("<br>");
  return overlayPage(vertical, `${tazhibCss(vertical ? 360 : 300, 0.55)}
.hook{position:absolute;left:${vertical ? 60 : 200}px;right:${vertical ? 60 : 200}px;top:${vertical ? 27 : 30}%;text-align:center;
  font-family:${CALLI_FONT};font-weight:700;font-size:${vertical ? 76 : 70}px;line-height:1.9;color:#FFF0CF;
  text-shadow:0 0 34px rgba(245,181,68,.5),0 4px 12px rgba(0,0,0,.9),0 10px 50px rgba(0,0,0,.8)}
.hook:after{content:"";display:block;margin:10px auto 0;width:${vertical ? 200 : 220}px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,#F5B544,transparent)}`,
    `<div class="tz tr"></div><div class="tz tl"></div><div class="hook">${lines}</div>`);
}

// Small round portrait badge with the character's name, top corner of scene 1 (monologues).
function cineBadgeHtml(character, vertical) {
  const S = vertical ? 104 : 88;
  return overlayPage(vertical, `
.badge{position:absolute;top:${vertical ? 150 : 40 + LETTERBOX(vertical)}px;right:${vertical ? 56 : 64}px;display:flex;align-items:center;gap:16px}
.badge img{width:${S}px;height:${S}px;border-radius:50%;object-fit:cover;border:2.5px solid #F5B544;box-shadow:0 0 0 6px rgba(245,181,68,.1),0 0 30px rgba(245,181,68,.45)}
.badge b{display:block;font-weight:800;font-size:${vertical ? 36 : 30}px;color:#F5B544;text-shadow:0 2px 10px rgba(0,0,0,.9)}
.badge small{display:block;font-weight:500;font-size:${vertical ? 23 : 20}px;color:#F3EEE4d0;text-shadow:0 2px 8px rgba(0,0,0,.9)}`,
    `<div class="badge"><img src="${fileUrl(character.portrait || "public/podcast-cover.jpg")}"><div><b>${esc(character.name)}</b><small>${esc(character.role || "")}</small></div></div>`);
}

// End card over the darkened art: tazhib corners, calligraphic gold headline, studionava.ir.
function cineEndHtml(text, vertical) {
  const [head, ...rest] = String(text).split("\n");
  const sub = rest.map((l) => l.replace(/studionava\.ir/gi, "").trim()).filter(Boolean).join(" ");
  return overlayPage(vertical, `${tazhibCss(vertical ? 380 : 320, 0.7)}
.shade{position:absolute;inset:0;background:radial-gradient(ellipse 80% 60% at 50% 50%, rgba(10,10,12,.3), rgba(10,10,12,.85))}
.box{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${vertical ? 38 : 26}px;text-align:center;padding:0 80px}
.logo{display:flex;align-items:center;gap:16px;font-weight:900;font-size:${vertical ? 42 : 34}px;color:#F5B544}
.logo img{width:${vertical ? 72 : 60}px;height:${vertical ? 72 : 60}px;border-radius:18px}
.head{font-family:${CALLI_FONT};font-weight:700;font-size:${vertical ? 72 : 64}px;line-height:1.9;color:#F5B544;text-shadow:0 0 40px rgba(245,181,68,.4),0 4px 20px rgba(0,0,0,.9)}
.sub{font-weight:600;font-size:${vertical ? 40 : 34}px;color:#FFF3DA;text-shadow:0 2px 12px rgba(0,0,0,.9)}
.cta{padding:20px 56px;border-radius:999px;border:2.5px solid #F5B544;color:#F5B544;font-weight:900;font-size:${vertical ? 54 : 46}px;direction:ltr;background:rgba(10,10,12,.3);box-shadow:0 0 60px rgba(245,181,68,.3)}
.site{position:absolute;bottom:${vertical ? 120 : 40 + LETTERBOX(vertical)}px;left:0;right:0;text-align:center;font-weight:600;font-size:${vertical ? 30 : 26}px;color:#F5B544cc;direction:ltr}`,
    `<div class="shade"></div><div class="tz tr"></div><div class="tz tl"></div><div class="tz br"></div><div class="tz bl"></div><div class="box">
<div class="logo"><img src="${fileUrl("public/icon.svg")}"><span>استودیو نوا</span></div>
<div class="head">${esc(head)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}
<div class="cta">studionava.ir</div></div>
<div class="site">رادیو ۲۴ ساعته نوا · t.me/studonava</div>`);
}

// Seeded random numbers so every render of a package is identical.
function rng(seed) {
  let r = seed >>> 0 || 1;
  return () => ((r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
}
const seedOf = (str) => [...String(str)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 2166136261);

// Golden dust texture: soft gold specks on transparent, tiling vertically (2 copies stacked).
function makeDust(file, W, H, seed = 7) {
  const rnd = rng(seed);
  const buf = Buffer.alloc(W * H * 4);
  const n = Math.round((W * H) / 11000);
  for (let k = 0; k < n; k++) {
    const big = rnd() < 0.08;
    const rad = big ? 4 + rnd() * 6 : 0.8 + rnd() * 2.2;
    const peak = big ? 0.12 + rnd() * 0.16 : 0.35 + rnd() * 0.55;
    const cx = rnd() * W;
    const cy = rnd() * H;
    const [cr, cg, cb] = rnd() < 0.3 ? [255, 228, 170] : [245, 181, 68];
    const R = Math.ceil(rad * 2.5);
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        const a = peak * Math.exp(-(dx * dx + dy * dy) / (2 * rad * rad));
        if (a < 0.01) continue;
        const x = Math.floor(cx + dx);
        const y = (Math.floor(cy + dy) + H) % H; // wrap vertically so it tiles
        if (x < 0 || x >= W) continue;
        const i = (y * W + x) * 4;
        const old = buf[i + 3] / 255;
        const na = Math.min(1, old + a * (1 - old));
        buf[i] = cr; buf[i + 1] = cg; buf[i + 2] = cb; buf[i + 3] = Math.round(na * 255);
      }
    }
  }
  const raw = file.replace(/\.png$/, ".rgba");
  fs.writeFileSync(raw, Buffer.concat([buf, buf]));
  execFileSync("ffmpeg", ["-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H * 2}`, "-i", raw, "-frames:v", "1", file], { stdio: "pipe" });
  fs.rmSync(raw);
}

// Reads a 16-bit PCM wav and returns its loudness per video frame, 0..1, smoothed like a VU meter.
function voiceEnvelope(wavFile, frames) {
  const b = fs.readFileSync(wavFile);
  let off = 12, data = null, ch = 2, rate = 48000;
  while (off + 8 <= b.length) {
    const id = b.toString("ascii", off, off + 4);
    const size = b.readUInt32LE(off + 4);
    if (id === "fmt ") { ch = b.readUInt16LE(off + 10); rate = b.readUInt32LE(off + 12); }
    if (id === "data") { data = b.subarray(off + 8, Math.min(b.length, off + 8 + size)); break; }
    off += 8 + size + (size & 1);
  }
  const out = new Float32Array(frames);
  if (!data) return out;
  const per = Math.round(rate / FPS);
  let e = 0;
  for (let f = 0; f < frames; f++) {
    let sum = 0, n = 0;
    for (let s = f * per; s < (f + 1) * per; s++) {
      const i = s * ch * 2;
      if (i + 1 >= data.length) break;
      const v = data.readInt16LE(i) / 32768;
      sum += v * v; n++;
    }
    const db = n ? 10 * Math.log10(sum / n + 1e-10) : -100;
    const x = Math.max(0, Math.min(1, (db + 46) / 32)); // -46 dB .. -14 dB
    e += (x - e) * (x > e ? 0.55 : 0.12); // fast attack, slow release
    out[f] = e;
  }
  return out;
}

// Control layers for the light pass, drawn at low resolution and smoothly upscaled:
//  - smoke mask: where and how bright the golden smoke is (rises from the lower frame, breathes with the voice)
//  - light leaks: warm amber/rose blooms that sweep in at every cut
function makeControls({ dir, frames, vertical, envelope, cuts, smokeWeight, seed }) {
  const CW = vertical ? 18 : 32;
  const CH = vertical ? 32 : 18;
  const rnd = rng(seed);
  const smoke = Buffer.alloc(CW * CH * frames);
  const leak = Buffer.alloc(CW * CH * 3 * frames);
  const blooms = cuts.map((c, k) => ({
    t: c.t, w: c.strong ? 0.75 : 0.4,
    side: (k + (rnd() < 0.5 ? 0 : 1)) % 2 ? 1 : 0,
    y0: 0.15 + rnd() * 0.5, dy: (rnd() - 0.5) * 0.4,
    col: rnd() < 0.6 ? [255, 138, 48] : [232, 86, 118],
  }));
  for (let f = 0; f < frames; f++) {
    const t = f / FPS;
    const v = (0.12 + 0.88 * envelope[f]) * smokeWeight(t);
    for (let y = 0; y < CH; y++) {
      const fy = y / (CH - 1);
      const mask = Math.min(1, Math.max(0, (fy - 0.18) / 0.5)); // fades out toward the top
      for (let x = 0; x < CW; x++) {
        const fx = x / (CW - 1);
        const across = Math.exp(-Math.pow((fx - 0.5) / 0.42, 2));
        smoke[f * CW * CH + y * CW + x] = Math.round(255 * Math.min(1, v * mask * (0.55 + 0.45 * across) * 0.42));
        let r = 0.05 * 255, g = 0.03 * 255, bl = 0.02 * 255; // faint warm base light in the top corner
        r *= Math.exp(-((fx - 1) ** 2 + fy ** 2) / 0.08); g *= Math.exp(-((fx - 1) ** 2 + fy ** 2) / 0.08); bl *= Math.exp(-((fx - 1) ** 2 + fy ** 2) / 0.08);
        for (const bm of blooms) {
          const k = Math.exp(-Math.pow((t - bm.t) / 0.75, 2)) * bm.w;
          if (k < 0.005) continue;
          const by = bm.y0 + bm.dy * (t - bm.t);
          const d = ((fx - bm.side) ** 2) / 0.09 + ((fy - by) ** 2) / 0.12;
          const a = k * Math.exp(-d);
          r += bm.col[0] * a; g += bm.col[1] * a; bl += bm.col[2] * a;
        }
        const i = (f * CW * CH + y * CW + x) * 3;
        leak[i] = Math.min(255, Math.round(r)); leak[i + 1] = Math.min(255, Math.round(g)); leak[i + 2] = Math.min(255, Math.round(bl));
      }
    }
  }
  const smokeFile = path.join(dir, "ctl_smoke.gray");
  const leakFile = path.join(dir, "ctl_leak.rgb");
  fs.writeFileSync(smokeFile, smoke);
  fs.writeFileSync(leakFile, leak);
  return { smokeFile, leakFile, size: `${CW}x${CH}` };
}

// Camera moves, alternating per shot: push in, drift, pull out, drift back.
function kenBurns(i, frames, detail) {
  const p = `(on/${Math.max(1, frames - 1)})`;
  const ease = `(0.5-0.5*cos(PI*${p}))`;
  const a = detail ? 0.06 : 0.1;
  switch (i % 4) {
    case 0: return { z: `1.0+${a}*${ease}`, x: `(iw-iw/zoom)/2`, y: `(ih-ih/zoom)*0.45` };
    case 1: return { z: `1.10`, x: `(iw-iw/zoom)*(0.2+0.6*${ease})`, y: `(ih-ih/zoom)*(0.6-0.2*${ease})` };
    case 2: return { z: `${1 + a + 0.02}-${a}*${ease}`, x: `(iw-iw/zoom)/2`, y: `(ih-ih/zoom)*(0.35+0.2*${ease})` };
    default: return { z: `1.10`, x: `(iw-iw/zoom)*(0.8-0.6*${ease})`, y: `(ih-ih/zoom)*(0.4+0.2*${ease})` };
  }
}

const artPath = (rel) => {
  if (!rel) return null;
  const abs = path.isAbsolute(rel) ? rel : path.join(ROOT, rel);
  return fs.existsSync(abs) ? abs : null;
};

function sceneImage(pkg, date, i) {
  const s = pkg.scenes[i];
  const first = Array.isArray(s.shots) && s.shots.length ? (typeof s.shots[0] === "string" ? s.shots[0] : s.shots[0].image) : null;
  return artPath(first) || artPath(s.image) || artPath((pkg.sceneImages || [])[i]) || artPath(`content/youtube/scenes/${date}/s${i + 1}.jpg`);
}

// Shots of one scene: the package's "shots" list, or the scene art plus, on longer scenes,
// a slow detail shot cropped from it (focus point and zoom can be set per shot).
function sceneShots(pkg, date, i, seconds) {
  const s = pkg.scenes[i];
  let shots = (Array.isArray(s.shots) ? s.shots : [])
    .map((x) => (typeof x === "string" ? { image: x } : { ...x }))
    .map((x) => ({ ...x, image: artPath(x.image) }))
    .filter((x) => x.image);
  if (!shots.length) {
    const img = sceneImage(pkg, date, i);
    shots = [{ image: img }];
    if (pkg.autoDetail !== false && seconds >= 9) shots.push({ image: img, focus: [0.5, 0.62], zoom: 1.55, auto: true });
  }
  // Keep every shot at least ~3 s; drop extras on short scenes.
  while (shots.length > 1 && seconds / shots.length < 3) shots.pop();
  const weights = shots.map((x, k) => x.weight ?? (k === 0 && shots.length > 1 ? 1.25 : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  return shots.map((x, k) => ({ ...x, seconds: (seconds * weights[k]) / total }));
}

// One video-only clip of a shot: oversampled Ken Burns, vignette, gold dust, rack-focus
// blur on the edges that dissolve into neighbours, then any clip overlays.
// Writes up to three pieces: <out>.head.mp4 (first dissolve), .body.mp4, .tail.mp4 (last dissolve),
// so the film can be joined one dissolve at a time instead of holding every shot open at once.
function renderClip({ shot, out, frames, index, startAbs, blurIn, blurOut, overlays, vertical, dust, darken = false }) {
  const seconds = frames / FPS;
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const F = vertical ? 2 : 1.6; // oversample so the slow move stays smooth
  const detail = !!shot.focus || (shot.zoom || 1) > 1;
  const kb = kenBurns(index, frames, detail);
  const args = ["-y", "-i", shot.image, "-loop", "1", "-framerate", String(FPS), "-i", dust];
  for (const o of overlays) args.push("-loop", "1", "-framerate", String(FPS), "-i", o.png);
  const S0 = startAbs.toFixed(3);
  const D = XFADE;
  const Z = Math.max(1, shot.zoom || 1);
  const [cx, cy] = shot.focus || [0.5, 0.5];
  let g = `[0:v]` + (Z > 1 ? `crop=w='iw/${Z}':h='ih/${Z}':x='max(0,min(iw-ow,iw*${cx}-ow/2))':y='max(0,min(ih-oh,ih*${cy}-oh/2))',` : "") +
    `scale=${Math.round(W * F)}:${Math.round(H * F)}:force_original_aspect_ratio=increase:flags=lanczos,crop=${Math.round(W * F)}:${Math.round(H * F)},setsar=1,` +
    `zoompan=z='${kb.z}':x='${kb.x}':y='${kb.y}':d=${frames}:s=${W}x${H}:fps=${FPS},` +
    `${darken ? "eq=brightness=-0.03:saturation=0.9," : "eq=saturation=1.06:contrast=1.03,"}vignette=angle=PI/4.4,format=rgba[base]`;
  g += `;[1:v]format=rgba,split[da][db]`;
  g += `;[da]crop=${W}:${H}:'40+40*sin((t+${S0})/5)':'mod((t+${S0})*26,${H})',colorchannelmixer=aa=0.85[d1]`;
  g += `;[db]hflip,crop=${W}:${H}:'40+40*cos((t+${S0})/7)':'mod((t+${S0})*12+${Math.round(H / 3)},${H})',colorchannelmixer=aa=0.5[d2]`;
  g += `;[base][d1]overlay=0:0[m1];[m1][d2]overlay=0:0[sharp]`;
  // Rack focus: a blurred copy that is fully over the frame at a dissolve edge and clears within D.
  const blurs = [blurIn && "in", blurOut && "out"].filter(Boolean);
  let cur = "sharp";
  if (blurs.length) {
    g += `;[sharp]split=${blurs.length + 1}[sh0]${blurs.map((b) => `[bs_${b}]`).join("")}`;
    cur = "sh0";
    for (const b of blurs) {
      const win = b === "in" ? `lt(t,${D.toFixed(2)})` : `gt(t,${(seconds - D).toFixed(2)})`;
      const fade = b === "in" ? `fade=t=out:st=0:d=${D}:alpha=1` : `fade=t=in:st=${(seconds - D).toFixed(2)}:d=${D}:alpha=1`;
      g += `;[bs_${b}]gblur=sigma=${vertical ? 18 : 16}:steps=2:enable='${win}',${fade}[bl_${b}];[${cur}][bl_${b}]overlay=0:0:enable='${win}'[r_${b}]`;
      cur = `r_${b}`;
    }
  }
  g += `;[${cur}]null[b0]`;
  overlays.forEach((o, k) => {
    const st = Math.max(0, o.start).toFixed(2);
    const en = o.end.toFixed(2);
    let f = `[${k + 2}:v]format=rgba,fade=t=in:st=${st}:d=${(o.fadeIn ?? 0.2).toFixed(2)}:alpha=1`;
    if (o.fadeOut) f += `,fade=t=out:st=${Math.max(0, o.end - o.fadeOut).toFixed(2)}:d=${o.fadeOut.toFixed(2)}:alpha=1`;
    g += `;${f}[o${k}];[b${k}][o${k}]overlay=0:0:enable='between(t,${st},${en})'[b${k + 1}]`;
  });
  const DF = XFADE_FRAMES;
  const pieces = [];
  if (blurIn) pieces.push(["head", 0, DF]);
  pieces.push(["body", blurIn ? DF : 0, blurOut ? frames - DF : frames]);
  if (blurOut) pieces.push(["tail", frames - DF, frames]);
  g += `;[b${overlays.length}]format=yuv420p,split=${pieces.length}${pieces.map(([n]) => `[p_${n}]`).join("")}`;
  for (const [n, a, b] of pieces) g += `;[p_${n}]trim=start_frame=${a}:end_frame=${b},setpts=PTS-STARTPTS[v_${n}]`;
  args.push("-filter_complex", g);
  for (const [n, a, b] of pieces) {
    args.push("-map", `[v_${n}]`, "-frames:v", String(b - a), "-r", String(FPS),
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p", "-video_track_timescale", "15360", out.replace(/\.mp4$/, `.${n}.mp4`));
  }
  try {
    execFileSync("ffmpeg", ["-nostats", "-v", "error", ...args], { stdio: "pipe" });
  } catch (e) {
    fail(`ffmpeg failed on shot ${index + 1}: ${String(e.stderr || e.message).slice(-1500)}`);
  }
}

function chrome() {
  for (const c of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) {
    try {
      execFileSync("which", [c], { stdio: "ignore" });
      return c;
    } catch {}
  }
  fail("Chrome not found on the runner.");
}

function shoot(html, png, vertical, transparent = false) {
  const htmlFile = png.replace(/\.png$/, ".html");
  fs.writeFileSync(htmlFile, html);
  execFileSync(chrome(), [
    "--headless=new",
    "--no-sandbox",
    "--hide-scrollbars",
    "--allow-file-access-from-files",
    "--virtual-time-budget=8000",
    ...(transparent ? ["--default-background-color=00000000"] : []),
    `--window-size=${vertical ? "1080,1920" : "1920,1080"}`,
    `--screenshot=${png}`,
    `file://${htmlFile}`,
  ], { stdio: "ignore" });
}

const dur = (file) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim());

// ---------- YouTube ----------
async function accessToken() {
  const { YOUTUBE_CLIENT_ID: id, YOUTUBE_CLIENT_SECRET: secret, YOUTUBE_REFRESH_TOKEN: refresh } = process.env;
  if (!id || !secret || !refresh) fail("YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET / YOUTUBE_REFRESH_TOKEN secrets are missing.");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: "refresh_token" }),
  });
  const data = await res.json();
  if (!res.ok) fail(`Google token refresh failed: ${data.error_description || data.error}`);
  return data.access_token;
}

async function upload(file, pkg, date) {
  const token = await accessToken();
  const publishAt = new Date(`${date}T${PUBLISH_HOUR_TEHRAN}:00+03:30`).toISOString();
  const meta = {
    snippet: {
      title: pkg.title.slice(0, 100),
      description: pkg.description,
      tags: pkg.tags,
      categoryId: "22",
      defaultLanguage: "fa",
      defaultAudioLanguage: "fa",
    },
    status: {
      privacyStatus: "private",
      publishAt,
      selfDeclaredMadeForKids: false,
      containsSyntheticMedia: true,
    },
  };
  const size = fs.statSync(file).size;
  const init = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": "video/mp4",
        "X-Upload-Content-Length": String(size),
      },
      body: JSON.stringify(meta),
    }
  );
  if (!init.ok) fail(`YouTube upload init failed: ${await init.text()}`);
  const put = await fetch(init.headers.get("location"), {
    method: "PUT",
    headers: { "Content-Type": "video/mp4", "Content-Length": String(size) },
    body: fs.readFileSync(file),
  });
  const video = await put.json();
  if (!put.ok) fail(`YouTube upload failed: ${JSON.stringify(video)}`);
  if (video.status?.privacyStatus === "private" && !video.status?.publishAt) {
    console.warn("::warning::YouTube kept the video private without a publish time. An unverified Google API project can only upload private videos until it passes YouTube's API audit.");
  }
  if (pkg.pinnedComment) {
    // Top-level comment from the channel; pin it by hand in YouTube Studio.
    await fetch("https://www.googleapis.com/youtube/v3/commentThreads?part=snippet", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ snippet: { videoId: video.id, topLevelComment: { snippet: { textOriginal: pkg.pinnedComment } } } }),
    }).catch(() => {});
  }
  return { id: video.id, publishAt };
}

// ---------- main ----------
const date = (process.env.PACKAGE_DATE || "").trim() || tehranDate();
const pkgFile = path.join(CONTENT, `${date}.json`);
const logFile = path.join(CONTENT, "log", `${date}.json`);
if (!fs.existsSync(pkgFile)) {
  console.warn(`::warning::No package for ${date}. Nothing published.`);
  process.exit(0);
}
const REPLACE = String(process.env.REPLACE || "").toLowerCase() === "true";
if (fs.existsSync(logFile) && !DRY) {
  if (!REPLACE) {
    log(`${date} already uploaded, skipping`);
    process.exit(0);
  }
  // Replace: delete the earlier upload for this date, then build and upload again.
  const old = JSON.parse(fs.readFileSync(logFile, "utf8")).videoId;
  if (old) {
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?id=${old}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${await accessToken()}` },
    });
    if (!res.ok && res.status !== 404) fail(`Could not delete earlier video ${old}: HTTP ${res.status} ${await res.text()}`);
    log(`deleted earlier upload ${old}`);
  }
  fs.rmSync(logFile);
}
const pkg = JSON.parse(fs.readFileSync(pkgFile, "utf8"));
const cast = JSON.parse(fs.readFileSync(path.join(CONTENT, "characters.json"), "utf8"));
const vertical = pkg.format !== "long";

checkOriginality(pkg, date);
await verifyPoems(pkg);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const images = pkg.scenes.map((_, i) => sceneImage(pkg, date, i));
const CINEMATIC = images.every(Boolean);
if (!CINEMATIC) {
  const missing = images.map((im, i) => (im ? null : i + 1)).filter(Boolean);
  console.warn(`::warning::Scene art missing for scene(s) ${missing.join(", ")}; using the classic card layout.`);
}
const DIALOGUE = pkg.type === "dialogue";
// Dialogue: the first listed character sits on the right (where Persian reading starts), the second on the left.
const seats = Object.fromEntries((pkg.characters || []).map((id, k) => [id, k % 2 ? "left" : "right"]));

// Pre-rendered narration (approved voice): content/youtube/voice/<date>/scene<i>.wav + cues.json.
// Nothing is synthesized; subtitle timing comes from the real audio.
const PRE = TTS_PROVIDER === "prerecorded";
const PRE_DIR = path.join(ROOT, (pkg.voice && pkg.voice.dir) || `content/youtube/voice/${date}`);
const PRE_CUES = PRE ? JSON.parse(fs.readFileSync(path.join(PRE_DIR, "cues.json"), "utf8")) : null;
function preCues(i, wav) {
  const src = path.join(PRE_DIR, `scene${i}.wav`);
  if (!fs.existsSync(src)) fail(`Pre-rendered narration missing: ${src}`);
  fs.copyFileSync(src, wav);
  const c = PRE_CUES[i];
  if (!Array.isArray(c) || !c.length) fail(`No cues for scene ${i + 1}`);
  const want = sentences(pkg.scenes[i].narration);
  if (want.length !== c.length) fail(`Scene ${i + 1}: ${want.length} sentences but ${c.length} cues`);
  return c.map((x, k) => ({ text: want[k], start: x.start, end: k + 1 < c.length ? c[k + 1].start : dur(wav) }));
}

const parts = [];
for (const [i, scene] of pkg.scenes.entries()) {
  const character = cast[scene.character || (DIALOGUE ? scene.lines?.[0]?.speaker : null) || pkg.character];
  if (!character) fail(`Unknown character "${scene.character || pkg.character}" in scene ${i + 1}.`);
  const wav = path.join(OUT, `s${i}.wav`);
  const cues = PRE
    ? preCues(i, wav)
    : DIALOGUE && Array.isArray(scene.lines)
    ? await narrateDialogue(scene.lines, cast, wav)
    : await narrate(scene.narration, character, wav);
  const png = path.join(OUT, `s${i}.png`);
  if (!CINEMATIC) shoot(sceneHtml({ text: scene.onScreen, kicker: scene.kicker, character, vertical, index: i, count: pkg.scenes.length }), png, vertical);
  const subs = cues.map((c, k) => {
    const sp = path.join(OUT, `s${i}_sub${k}.png`);
    const who = DIALOGUE && c.speaker ? { character: cast[c.speaker], side: seats[c.speaker] || "right" } : null;
    shoot(CINEMATIC ? cineSubtitleHtml(c.text, vertical, who) : subtitleHtml(c.text, vertical), sp, vertical, true);
    return { png: sp, start: c.start, end: k + 1 < cues.length ? cues[k + 1].start : dur(wav) + 0.3 };
  });
  // Dialogue scenes breathe a little longer before the next scene.
  parts.push({ png, wav, subs, seconds: dur(wav) + 0.3 + (DIALOGUE ? 0.25 : 0), character });
  log(`scene ${i + 1}/${pkg.scenes.length} ready (${parts.at(-1).seconds.toFixed(1)}s, ${cues.length} sentences, ${character.name})`);
}

// End card: always promotes the site.
const host = cast[pkg.character];
const endPng = path.join(OUT, "end.png");
const endText = pkg.endCard || "صدایت را ضبط کن و نمره بگیر";
const END_SECONDS = 4.5;
const rawCat = path.join(OUT, "cat.mp4");
const voiceOnly = path.join(OUT, "voice.mp4");

// Audio per scene, padded to the scene length with soft edges (same timing in both looks).
function sceneAudio(p, i) {
  const a = path.join(OUT, `a${i}.wav`);
  const T = p.seconds.toFixed(2);
  const input = p.wav ? ["-i", p.wav] : ["-f", "lavfi", "-i", `anullsrc=r=${SAMPLE_RATE}:cl=mono`];
  execFileSync("ffmpeg", ["-y", ...input, "-af",
    `apad,atrim=0:${T},afade=t=in:d=0.05,afade=t=out:st=${Math.max(0, p.seconds - 0.3).toFixed(2)}:d=0.3,aresample=48000`,
    "-t", T, "-ac", "2", "-c:a", "pcm_s16le", a], { stdio: "pipe" });
  return a;
}

if (CINEMATIC) {
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const D = XFADE;
  const dust = path.join(OUT, "dust.png");
  makeDust(dust, W + 80, H, seedOf(date));
  shoot(cineEndHtml(endText, vertical), endPng, vertical, true);
  const hookText = pkg.hook ?? pkg.scenes[0].onScreen ?? "";
  const hookPng = path.join(OUT, "hook.png");
  if (hookText) shoot(cineHookHtml(hookText, vertical), hookPng, vertical, true);
  const badgePng = path.join(OUT, "badge.png");
  if (!DIALOGUE) shoot(cineBadgeHtml(parts[0].character, vertical), badgePng, vertical, true);

  // Shot list on the audio timeline: each scene's shots, then the end card.
  const shots = [];
  let B = 0;
  for (const [i, p] of parts.entries()) {
    let t = B;
    for (const [k, sh] of sceneShots(pkg, date, i, p.seconds).entries()) {
      shots.push({ ...sh, start: t, end: t + sh.seconds, scene: i, sceneStart: k === 0 });
      t += sh.seconds;
    }
    B += p.seconds;
  }
  const endImage = artPath(pkg.endImage) || shots.at(-1).image;
  shots.push({ image: endImage, focus: shots.at(-1).focus, zoom: shots.at(-1).zoom, start: B, end: B + END_SECONDS, end_card: true, sceneStart: true });
  B += END_SECONDS;

  // Every shot boundary on a whole frame; a clip runs half a dissolve past each of its boundaries.
  const n = shots.length;
  const DF = XFADE_FRAMES;
  const HF = DF / 2;
  const bf = shots.map((sh) => Math.round(sh.end * FPS));
  const clips = [];
  for (const [k, sh] of shots.entries()) {
    const f0 = k > 0 ? bf[k - 1] - HF : 0;
    const f1 = k < n - 1 ? bf[k] + HF : bf[k];
    const frames = f1 - f0;
    const lead = k > 0 ? HF / FPS : 0;
    const len = frames / FPS;
    const overlays = [];
    if (k === 0 && hookText) overlays.push({ png: hookPng, start: 0, end: Math.min(2.4, len - HF / FPS), fadeIn: 0.3, fadeOut: 0.5 });
    if (sh.end_card) overlays.push({ png: endPng, start: 0, end: len, fadeIn: lead + 0.4 });
    const out = path.join(OUT, `clip${k}.mp4`);
    renderClip({ shot: sh, out, frames, index: k, startAbs: f0 / FPS, blurIn: k > 0, blurOut: k < n - 1, overlays, vertical, dust, darken: !!sh.end_card });
    clips.push(out);
    log(`shot ${k + 1}/${n} rendered (${len.toFixed(1)}s${sh.focus ? ", detail" : ""}${sh.end_card ? ", end card" : ""})`);
  }
  // Join: body, dissolve, body, dissolve ... each dissolve made from just its two edges.
  const piece = (k, name) => clips[k].replace(/\.mp4$/, `.${name}.mp4`);
  const joinList = [];
  for (let k = 0; k < n; k++) {
    joinList.push(piece(k, "body"));
    if (k < n - 1) {
      const tr = path.join(OUT, `dissolve${k}.mp4`);
      try {
        execFileSync("ffmpeg", ["-nostats", "-v", "error", "-y", "-i", piece(k, "tail"), "-i", piece(k + 1, "head"), "-filter_complex",
          `[0:v][1:v]xfade=transition=fade:duration=${(DF / FPS).toFixed(4)}:offset=0,format=yuv420p[v]`, "-map", "[v]", "-frames:v", String(DF), "-r", String(FPS),
          "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p", "-video_track_timescale", "15360", tr], { stdio: "pipe" });
      } catch (e) {
        fail(`ffmpeg failed on dissolve ${k + 1}: ${String(e.stderr || e.message).slice(-1200)}`);
      }
      joinList.push(tr);
    }
  }
  const filmList = path.join(OUT, "film.txt");
  fs.writeFileSync(filmList, joinList.map((f) => `file '${f}'`).join("\n"));
  const film = path.join(OUT, "film.mp4");
  execFileSync("ffmpeg", ["-nostats", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", filmList, "-c", "copy", film], { stdio: "pipe" });
  const filmFrames = bf.at(-1);
  log(`film joined: ${n} shots, ${(filmFrames / FPS).toFixed(2)}s picture`);

  // Audio track: scene audio back to back, exactly as before.
  const all = [...parts, { wav: null, seconds: END_SECONDS }];
  const alist = path.join(OUT, "alist.txt");
  fs.writeFileSync(alist, all.map((p, i) => `file '${sceneAudio(p, i)}'`).join("\n"));
  const audio = path.join(OUT, "audio.wav");
  execFileSync("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", alist, "-c:a", "pcm_s16le", audio], { stdio: "pipe" });

  // Light pass controls: smoke that breathes with the voice, leaks at every cut.
  const frames = Math.ceil(B * FPS);
  const envelope = voiceEnvelope(audio, frames);
  const smokeWeight = (t) => {
    const sh = shots.find((s) => t >= s.start && t < s.end) || shots.at(-1);
    return sh.smoke ?? (sh.end_card ? 0.5 : 1);
  };
  const cuts = shots.slice(0, -1).map((s, k) => ({ t: s.end, strong: shots[k + 1].sceneStart }));
  cuts.unshift({ t: 0.6, strong: true });
  const ctl = makeControls({ dir: OUT, frames, vertical, envelope, cuts, smokeWeight, seed: seedOf(date) + 1 });

  // Subtitles as one transparent track on the audio timeline (kept sharp through dissolves).
  const blank = path.join(OUT, "blank.png");
  execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", `color=c=black@0.0:s=${W}x${H},format=rgba`, "-frames:v", "1", blank], { stdio: "pipe" });
  const subList = [];
  let cursor = 0;
  let sceneT = 0;
  for (const p of parts) {
    for (const s of p.subs) {
      const st = sceneT + s.start;
      const en = Math.min(sceneT + s.end, sceneT + p.seconds);
      if (st > cursor + 0.001) subList.push([blank, st - cursor]);
      subList.push([s.png, en - Math.max(cursor, st)]);
      cursor = en;
    }
    sceneT += p.seconds;
  }
  if (B > cursor) subList.push([blank, B - cursor]);
  // Every frame of the subtitle track must share one pixel format, or ffmpeg rebuilds the graph mid-film.
  for (const f of new Set(subList.map(([f]) => f))) {
    const tmp = f.replace(/\.png$/, ".n.png");
    execFileSync("ffmpeg", ["-y", "-i", f, "-frames:v", "1", "-update", "1", "-pix_fmt", "rgba", "-s", `${W}x${H}`, tmp], { stdio: "pipe" });
    fs.renameSync(tmp, f);
  }
  const subsTxt = path.join(OUT, "subs.txt");
  fs.writeFileSync(subsTxt, subList.map(([f, d]) => `file '${f}'\nduration ${Math.max(0.034, d).toFixed(3)}`).join("\n") + `\nfile '${blank}'\n`);

  const W2 = W / 2;
  const H2 = H / 2;
  const args = ["-y", "-i", film];
  const iAudio = 1;
  args.push("-i", audio);
  const iSubs = iAudio + 1;
  args.push("-reinit_filter", "0", "-f", "concat", "-safe", "0", "-i", subsTxt);
  const iSmoke = iSubs + 1;
  args.push("-loop", "1", "-framerate", String(FPS), "-t", B.toFixed(3), "-i", path.join(ROOT, SMOKE));
  const iCtlS = iSmoke + 1;
  args.push("-f", "rawvideo", "-pix_fmt", "gray", "-s", ctl.size, "-r", String(FPS), "-i", ctl.smokeFile);
  const iCtlL = iCtlS + 1;
  args.push("-f", "rawvideo", "-pix_fmt", "rgb24", "-s", ctl.size, "-r", String(FPS), "-i", ctl.leakFile);
  let iBadge = -1;
  const scene1End = parts[0].seconds;
  if (!DIALOGUE) {
    iBadge = iCtlL + 1;
    args.push("-loop", "1", "-framerate", String(FPS), "-t", scene1End.toFixed(3), "-i", badgePng);
  }
  let g = "[0:v]format=gbrp[film];";
  // Golden sound-smoke: the smoke plate drifting upward, masked and modulated by the voice.
  g += `[${iSmoke}:v]crop=iw:ih*0.66:0:0,gblur=sigma=2,scale=-2:${Math.round(H2 * 1.35)},pad='max(iw,${W2})':ih:(ow-iw)/2:0,crop=${W2}:${Math.round(H2 * 1.35)},` +
    `crop=${W2}:${H2}:0:'(ih-oh)*(1-t/${B.toFixed(2)})',format=gbrp[smk0];`;
  g += `[${iCtlS}:v]scale=${W2}:${H2}:flags=bicubic,format=gbrp[smkm];[smk0][smkm]blend=all_mode=multiply[smk];`;
  g += `[${iCtlL}:v]scale=${W2}:${H2}:flags=bicubic,format=gbrp,gblur=sigma=${Math.round(W2 / 18)}[leak];`;
  g += `[smk][leak]blend=all_mode=screen,scale=${W}:${H}:flags=bicubic[light];`;
  g += `[film][light]blend=all_mode=screen,format=yuv420p`;
  const lb = LETTERBOX(vertical);
  if (lb) g += `,drawbox=x=0:y=0:w=iw:h=${lb}:color=black:t=fill,drawbox=x=0:y=ih-${lb}:w=iw:h=${lb}:color=black:t=fill`;
  g += `,noise=c0s=3:c0f=t,setpts=PTS-STARTPTS[graded];`;
  g += `[${iSubs}:v]format=rgba,setpts=PTS-STARTPTS[subs];[graded][subs]overlay=0:0:eof_action=pass[t1];`;
  let last = "[t1]";
  if (iBadge >= 0) {
    g += `[${iBadge}:v]format=rgba,fade=t=in:st=0.4:d=0.7:alpha=1,fade=t=out:st=${Math.max(1, scene1End - 0.7).toFixed(2)}:d=0.6:alpha=1[bdg];${last}[bdg]overlay=0:0:eof_action=pass[t2];`;
    last = "[t2]";
  }
  g += `${last}fade=t=in:st=0:d=0.5,fade=t=out:st=${Math.max(0, B - 0.6).toFixed(2)}:d=0.6,format=yuv420p[v]`;
  args.push("-filter_complex", g, "-map", "[v]", "-map", `${iAudio}:a`, "-t", B.toFixed(3), "-r", String(FPS),
    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", vertical ? "6M" : "4M", "-bufsize", vertical ? "12M" : "8M",
    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ac", "2", rawCat);
  fs.writeFileSync(path.join(OUT, "compose.txt"), args.join("\n"));
  try {
    execFileSync("ffmpeg", ["-nostats", "-v", "error", ...args], { stdio: "pipe" });
  } catch (e) {
    fail(`ffmpeg failed composing the film: ${String(e.stderr || e.message).slice(-1500)}`);
  }
  // Stills for the dry-run preview, then drop the intermediates.
  execFileSync("ffmpeg", ["-y", "-ss", "1.2", "-i", rawCat, "-frames:v", "1", "-update", "1", path.join(OUT, "s0.png")], { stdio: "pipe" });
  execFileSync("ffmpeg", ["-y", "-ss", Math.max(0, B - 1.5).toFixed(2), "-i", rawCat, "-frames:v", "1", "-update", "1", endPng], { stdio: "pipe" });
  if (!process.env.KEEP_CLIPS) for (const f of [...joinList, film, ...clips.flatMap((c) => ["head", "tail"].map((x) => c.replace(/\.mp4$/, `.${x}.mp4`)))]) fs.rmSync(f, { force: true });
  for (const f of [ctl.smokeFile, ctl.leakFile]) fs.rmSync(f, { force: true });
  log(`film composed: ${n} shots, ${B.toFixed(1)}s`);
} else {
  shoot(sceneHtml({ text: endText, character: host, endCard: true, vertical }), endPng, vertical);
  // Each scene: slow push-in on its frame, sentence subtitles in sync, soft fades between scenes.
  const segs = [];
  for (const [i, p] of [...parts, { png: endPng, wav: null, subs: [], seconds: 4.5 }].entries()) {
    const seg = path.join(OUT, `seg${i}.mp4`);
    const frames = Math.ceil(p.seconds * 30);
    const size = vertical ? "1080x1920" : "1920x1080";
    const T = p.seconds.toFixed(2);
    const args = ["-y", "-loop", "1", "-framerate", "30", "-i", p.png];
    if (p.wav) args.push("-i", p.wav);
    else args.push("-f", "lavfi", "-i", `anullsrc=r=${SAMPLE_RATE}:cl=mono`);
    for (const s of p.subs) args.push("-loop", "1", "-framerate", "30", "-i", s.png);
    let chain = `[0:v]scale=${vertical ? "1188:2112" : "2112:1188"},zoompan=z='min(zoom+0.0003,1.035)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${size}:fps=30[b0]`;
    p.subs.forEach((s, k) => {
      chain += `;[${k + 2}:v]format=rgba,fade=t=in:st=${s.start.toFixed(2)}:d=0.2:alpha=1[o${k}];[b${k}][o${k}]overlay=0:0:enable='between(t,${s.start.toFixed(2)},${s.end.toFixed(2)})'[b${k + 1}]`;
    });
    const last = `b${p.subs.length}`;
    chain += `;[${last}]fade=t=in:st=0:d=0.35,fade=t=out:st=${Math.max(0, p.seconds - 0.35).toFixed(2)}:d=0.35,format=yuv420p[v]`;
    chain += `;[1:a]apad,atrim=0:${T},afade=t=in:d=0.05,afade=t=out:st=${Math.max(0, p.seconds - 0.3).toFixed(2)}:d=0.3,aresample=48000[a]`;
    args.push("-filter_complex", chain, "-map", "[v]", "-map", "[a]", "-t", T,
      "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ac", "2", seg);
    try {
      execFileSync("ffmpeg", args, { stdio: "pipe" });
    } catch (e) {
      fail(`ffmpeg failed on segment ${i + 1}: ${String(e.stderr || e.message).slice(-800)}`);
    }
    segs.push(seg);
  }
  const list = path.join(OUT, "list.txt");
  fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join("\n"));
  execFileSync("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", rawCat], { stdio: "ignore" });
}
// Broadcast-style voice: rumble cut, gentle compression, warm low end, -16 LUFS.
execFileSync("ffmpeg", ["-y", "-i", rawCat, "-c:v", "copy", "-af",
  PRE ? "loudnorm=I=-16:TP=-1.5:LRA=11" : "highpass=f=75,equalizer=f=180:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=10:release=200,loudnorm=I=-16:TP=-1.5:LRA=9",
  "-c:a", "aac", "-b:a", "192k", "-ar", "48000", voiceOnly], { stdio: "ignore" });

// Optional background music from the Nava archive, kept low under the voice.
const final = path.join(OUT, `${date}.mp4`);
const music = pkg.music && path.join(ROOT, pkg.music);
if (music && fs.existsSync(music)) {
  // Music bed under the voice: sidechain-ducked ~23 dB below speech, 2 s fade-in,
  // fade-out over the end card, then the whole mix to -16 LUFS / TP -1.5 (two-pass, linear).
  const T = dur(voiceOnly);
  const gain = Number(pkg.musicGainDb ?? -7.5);
  const fo = Math.max(0, T - END_SECONDS - 0.3);
  const mixWav = path.join(OUT, "mix.wav");
  const fc = "[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[v][sc];" +
    `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${T.toFixed(2)},asetpts=N/SR/TB,volume=${gain}dB[m0];` +
    "[m0][sc]sidechaincompress=threshold=0.015:ratio=5:attack=150:release=1200:knee=4:makeup=1[md];" +
    `[md]afade=t=in:d=2,afade=t=out:st=${fo.toFixed(2)}:d=${(END_SECONDS + 0.2).toFixed(2)}[m];` +
    "[v][m]amix=inputs=2:duration=first:normalize=0[a]";
  execFileSync("ffmpeg", ["-y", "-i", voiceOnly, "-stream_loop", "-1", "-i", music, "-filter_complex", fc,
    "-map", "[a]", "-c:a", "pcm_s24le", mixWav], { stdio: "pipe" });
  let ln = "loudnorm=I=-16:TP=-1.5:LRA=11";
  const pr = spawnSync("ffmpeg", ["-hide_banner", "-i", mixWav, "-af", `${ln}:print_format=json`, "-f", "null", "-"], { encoding: "utf8" });
  const mj = String(pr.stderr || "").match(/\{[^{}]*"input_i"[^{}]*\}/);
  const j = mj ? JSON.parse(mj[0]) : null;
  if (j) ln += `:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
  execFileSync("ffmpeg", ["-y", "-i", voiceOnly, "-i", mixWav, "-map", "0:v", "-map", "1:a", "-af", `${ln},aresample=48000`,
    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", final], { stdio: "pipe" });
  log(`music bed mixed: ${pkg.music} (gain ${gain} dB, ducked under voice)`);
} else {
  if (pkg.music) console.warn(`::warning::Music file ${pkg.music} not found; publishing voice only.`);
  fs.copyFileSync(voiceOnly, final);
}
const total = dur(final);
log(`video ready: ${total.toFixed(1)}s`);
if (vertical && total > 180) fail(`A Short must be 3 minutes or less; this one is ${total.toFixed(0)}s.`);

if (DRY) {
  log("dry run: not uploading");
  process.exit(0);
}
const result = await upload(final, pkg, date);
fs.mkdirSync(path.dirname(logFile), { recursive: true });
fs.writeFileSync(logFile, JSON.stringify({ date, videoId: result.id, publishAt: result.publishAt, uploadedAt: new Date().toISOString(), seconds: Math.round(total) }, null, 2));
log(`uploaded https://youtu.be/${result.id}, goes public at ${result.publishAt}`);
