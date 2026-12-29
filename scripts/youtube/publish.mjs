// Nava daily YouTube publisher.
// Reads content/youtube/<date>.json (Tehran date), checks originality and poems,
// makes narration (one free edge-tts narrator by default, or Gemini per-character voices), renders brand
// scenes with headless Chrome, assembles an MP4 with ffmpeg, then uploads it to
// YouTube as private with publishAt = 21:00 Tehran.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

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
    .replace(/ي/g, "ی")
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

function checkOriginality(pkg, date) {
  const c = pkg.checks || {};
  if (c.original !== true) fail("checks.original must be true (script written fresh for Nava).");
  if (c.musicFromNavaArchive !== true) fail("checks.musicFromNavaArchive must be true.");
  if (pkg.approved !== true) fail("approved must be true before a package is published.");
  // Compare narration against every other package so nothing repeats itself.
  const mine = shingles(norm(pkg.scenes.map((s) => s.narration).join(" ")).replace(quotedPoems(pkg), " "));
  for (const f of fs.readdirSync(CONTENT)) {
    if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(f) || f.startsWith(date)) continue;
    const other = JSON.parse(fs.readFileSync(path.join(CONTENT, f), "utf8"));
    const o = overlap(mine, shingles(other.scenes.map((s) => s.narration).join(" ")));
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

async function speakOne(text, character, wavFile) {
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
  const parts = sentences(text);
  const files = [];
  const cues = [];
  let t = 0.35; // breath before the first sentence
  const lead = wavFile.replace(/\.wav$/, "_lead.wav");
  silence(lead, t);
  files.push(lead);
  for (const [k, line] of parts.entries()) {
    const w = wavFile.replace(/\.wav$/, `_${k}.wav`);
    await speakOne(line, character, w);
    const d = dur(w);
    cues.push({ text: line, start: t, end: t + d });
    files.push(w);
    const gap = PAUSE_AFTER(line);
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

const FONT = `<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;800;900&display=block" rel="stylesheet">`;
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

const parts = [];
for (const [i, scene] of pkg.scenes.entries()) {
  const character = cast[scene.character || pkg.character];
  if (!character) fail(`Unknown character "${scene.character || pkg.character}" in scene ${i + 1}.`);
  const wav = path.join(OUT, `s${i}.wav`);
  const cues = await narrate(scene.narration, character, wav);
  const png = path.join(OUT, `s${i}.png`);
  shoot(sceneHtml({ text: scene.onScreen, kicker: scene.kicker, character, vertical, index: i, count: pkg.scenes.length }), png, vertical);
  const subs = cues.map((c, k) => {
    const sp = path.join(OUT, `s${i}_sub${k}.png`);
    shoot(subtitleHtml(c.text, vertical), sp, vertical, true);
    return { png: sp, start: c.start, end: k + 1 < cues.length ? cues[k + 1].start : dur(wav) + 0.3 };
  });
  parts.push({ png, wav, subs, seconds: dur(wav) + 0.3 });
  log(`scene ${i + 1}/${pkg.scenes.length} ready (${parts.at(-1).seconds.toFixed(1)}s, ${cues.length} sentences, ${character.name})`);
}

// End card: always promotes the site.
const host = cast[pkg.character];
const endPng = path.join(OUT, "end.png");
shoot(sceneHtml({ text: pkg.endCard || "صدایت را ضبط کن و نمره بگیر", character: host, endCard: true, vertical }), endPng, vertical);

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
const voiceOnly = path.join(OUT, "voice.mp4");
const rawCat = path.join(OUT, "cat.mp4");
execFileSync("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", rawCat], { stdio: "ignore" });
// Broadcast-style voice: rumble cut, gentle compression, warm low end, -16 LUFS.
execFileSync("ffmpeg", ["-y", "-i", rawCat, "-c:v", "copy", "-af",
  "highpass=f=75,equalizer=f=180:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=10:release=200,loudnorm=I=-16:TP=-1.5:LRA=9",
  "-c:a", "aac", "-b:a", "192k", "-ar", "48000", voiceOnly], { stdio: "ignore" });

// Optional background music from the Nava archive, kept low under the voice.
const final = path.join(OUT, `${date}.mp4`);
const music = pkg.music && path.join(ROOT, pkg.music);
if (music && fs.existsSync(music)) {
  execFileSync("ffmpeg", [
    "-y", "-i", voiceOnly, "-stream_loop", "-1", "-i", music,
    "-filter_complex", "[1:a]volume=0.10[m];[0:a][m]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[a]",
    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", final,
  ], { stdio: "ignore" });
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
