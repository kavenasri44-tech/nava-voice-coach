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
// Writes narration for one scene to a 24 kHz mono WAV file.
async function narrate(text, character, wavFile) {
  if (TTS_PROVIDER === "gemini") return writeWav(wavFile, await tts(text, character));
  const txt = wavFile.replace(/\.wav$/, ".txt");
  const mp3 = wavFile.replace(/\.wav$/, ".mp3");
  fs.writeFileSync(txt, text);
  let err = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      execFileSync("edge-tts", ["--voice", NARRATOR_VOICE, "--rate=-5%", "-f", txt, "--write-media", mp3], { stdio: "pipe" });
      execFileSync("ffmpeg", ["-y", "-i", mp3, "-ar", String(SAMPLE_RATE), "-ac", "1", wavFile], { stdio: "ignore" });
      return;
    } catch (e) {
      err = String(e.stderr || e.message).slice(0, 400);
      await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)));
    }
  }
  fail(`Narration (edge-tts, ${NARRATOR_VOICE}) failed: ${err}`);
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

function sceneHtml({ text, kicker, character, endCard, vertical }) {
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const bg = path.join(ROOT, "public/og-image.jpg");
  const logo = path.join(ROOT, "public/icon.svg");
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700;900&display=block" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;background:#0A0A0C;font-family:Vazirmatn,'Noto Naskh Arabic',sans-serif;color:#F3EEE4}
.bg{position:absolute;inset:0;background:url('file://${bg}') center/cover;filter:brightness(.42) saturate(1.05)}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,10,12,.55) 0%,rgba(10,10,12,.15) 40%,rgba(10,10,12,.85) 100%)}
.logo{position:absolute;top:${vertical ? 70 : 48}px;right:${vertical ? 60 : 64}px;display:flex;align-items:center;gap:18px;font-weight:900;font-size:${vertical ? 46 : 40}px;color:#F5B544}
.logo img{width:${vertical ? 86 : 72}px;height:${vertical ? 86 : 72}px;border-radius:22px}
.wrap{position:absolute;left:${vertical ? 70 : 160}px;right:${vertical ? 70 : 160}px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:40px;text-align:center}
.who{align-self:center;padding:14px 34px;border-radius:999px;border:2px solid ${character.accent};color:${character.accent};font-weight:700;font-size:${vertical ? 40 : 34}px;background:rgba(10,10,12,.55)}
.kicker{color:#F5B544;font-weight:700;font-size:${vertical ? 44 : 38}px}
.text{font-weight:900;font-size:${vertical ? 74 : 66}px;line-height:1.55;text-shadow:0 4px 30px rgba(0,0,0,.8)}
.site{position:absolute;bottom:${vertical ? 120 : 56}px;left:0;right:0;text-align:center;font-weight:700;font-size:${vertical ? 42 : 34}px;color:#F5B544;direction:ltr}
.end .text{color:#F5B544}
</style></head><body class="${endCard ? "end" : ""}">
<div class="bg"></div><div class="shade"></div>
<div class="logo"><img src="file://${logo}"><span>استودیو نوا</span></div>
<div class="wrap">
  <div class="who">${esc(character.name)} · ${esc(character.role)}</div>
  ${kicker ? `<div class="kicker">${esc(kicker)}</div>` : ""}
  <div class="text">${esc(text).replace(/\n/g, "<br>")}</div>
</div>
<div class="site">studionava.ir · رادیو ۲۴ ساعته نوا</div>
</body></html>`;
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

function shoot(html, png, vertical) {
  const htmlFile = png.replace(/\.png$/, ".html");
  fs.writeFileSync(htmlFile, html);
  execFileSync(chrome(), [
    "--headless=new",
    "--no-sandbox",
    "--hide-scrollbars",
    "--allow-file-access-from-files",
    "--virtual-time-budget=8000",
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
if (fs.existsSync(logFile) && !DRY) {
  log(`${date} already uploaded, skipping`);
  process.exit(0);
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
  await narrate(scene.narration, character, wav);
  const png = path.join(OUT, `s${i}.png`);
  shoot(sceneHtml({ text: scene.onScreen, kicker: scene.kicker, character, vertical }), png, vertical);
  parts.push({ png, wav, seconds: dur(wav) + 0.6 });
  log(`scene ${i + 1}/${pkg.scenes.length} ready (${parts.at(-1).seconds.toFixed(1)}s, ${character.name})`);
}

// End card: always promotes the site.
const host = cast[pkg.character];
const endPng = path.join(OUT, "end.png");
shoot(sceneHtml({ text: pkg.endCard || "صدات رو ضبط کن و نمره بگیر\nstudionava.ir", character: host, endCard: true, vertical }), endPng, vertical);

// Each scene: still image with a slow push-in, its own narration.
const segs = [];
for (const [i, p] of [...parts, { png: endPng, wav: null, seconds: 4 }].entries()) {
  const seg = path.join(OUT, `seg${i}.mp4`);
  const frames = Math.ceil(p.seconds * 30);
  const size = vertical ? "1080x1920" : "1920x1080";
  const args = ["-y", "-loop", "1", "-i", p.png];
  if (p.wav) args.push("-i", p.wav);
  else args.push("-f", "lavfi", "-i", `anullsrc=r=${SAMPLE_RATE}:cl=mono`);
  args.push(
    "-filter_complex",
    `[0:v]scale=${vertical ? "1188:2112" : "2112:1188"},zoompan=z='min(zoom+0.0006,1.08)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${size}:fps=30,format=yuv420p[v];[1:a]apad,atrim=0:${p.seconds.toFixed(2)},aresample=48000[a]`,
    "-map", "[v]", "-map", "[a]", "-t", p.seconds.toFixed(2),
    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-ac", "2", seg
  );
  execFileSync("ffmpeg", args, { stdio: "ignore" });
  segs.push(seg);
}
const list = path.join(OUT, "list.txt");
fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join("\n"));
const voiceOnly = path.join(OUT, "voice.mp4");
execFileSync("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", voiceOnly], { stdio: "ignore" });

// Optional background music from the Nava archive, kept low under the voice.
const final = path.join(OUT, `${date}.mp4`);
const music = pkg.music && path.join(ROOT, pkg.music);
if (music && fs.existsSync(music)) {
  execFileSync("ffmpeg", [
    "-y", "-i", voiceOnly, "-stream_loop", "-1", "-i", music,
    "-filter_complex", "[1:a]volume=0.12[m];[0:a][m]amix=inputs=2:duration=first:dropout_transition=2[a]",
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
