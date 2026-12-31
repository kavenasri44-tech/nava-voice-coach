// Radio Nava daily episode publisher.
//
// Reads content/radio/<date>.json (Tehran date), checks originality and verifies every
// poem line on Ganjoor, voices each line with free edge-tts in the character's fixed voice
// (content/youtube/characters.json), lays the royalty-free Nava archive music under the
// voice as a low ducked bed, adds intro/outro stings and music breaks, masters the whole
// episode to -16 LUFS and writes build/radio/<date>.mp3 (10 to 20 minutes).
//
// Then (unless DRY_RUN=true) it publishes the episode on studionava.ir through the radio
// admin API, the same path the admin studio uses:
//   POST /api/radio/admin/login                      {password}         -> {token}
//   GET  /api/admin/radio2/dashboard                 (Bearer token)     -> licenses
//   POST /api/admin/radio2/licenses                  (only if no AI license exists)
//   POST /api/admin/radio2/jobs                      {showId,title,topic,scriptText,presenterName}
//   POST /api/admin/radio2/jobs/<id>/upload-audio    {audioBase64,mimeType,durationSeconds,licenseId}
//   PATCH /api/admin/radio2/jobs/<id>                {stage:"approved",publisherTitle,publisherDescription,...}
//   POST /api/admin/radio2/jobs/<id>/publish-episode                    -> {episodeId}
// and writes content/radio/log/<date>.json. A date that is already logged is skipped.
import fs from "node:fs";
import path from "node:path";
import { execFileSync, execFile, spawnSync } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const ROOT = process.cwd();
const CONTENT = path.join(ROOT, "content/radio");
const YT = path.join(ROOT, "content/youtube");
const OUT = path.join(ROOT, "build/radio");
const DRY = String(process.env.DRY_RUN || "").toLowerCase() === "true";
const SITE = (process.env.RADIO_SITE_URL || "https://studionava.ir").replace(/\/+$/, "");
const SR = 44100;
const VOICE_SR = 24000;
const MIN_SECONDS = 600;
const MAX_SECONDS = 1200;
const MP3_BITRATE = "80k";
const UA = "NavaRadioBot/1.0 (+https://studionava.ir)";
const POETS = { hafez: "حافظ", saadi: "سعدی", moulavi: "مولانا", parvin: "پروین اعتصامی" };

// Royalty-free tracks of the Nava archive (farsiCategory «موسیقی آرشیوی بدون حق‌پخش»).
const MUSIC = {
  night: "track-archive-night-001", // شب آرام نوا
  evening: "track-archive-evening-001", // غروب نوا
  morning: "track-archive-morning-001", // صبح آرام نوا
};

const log = (...a) => console.log("[radio]", ...a);
const fail = (msg) => {
  console.error(`::error::${msg}`);
  process.exit(1);
};

function tehranDate() {
  return new Date(Date.now() + 3.5 * 3600 * 1000).toISOString().slice(0, 10); // Iran has no DST
}

const date = (process.env.PACKAGE_DATE || "").trim() || tehranDate();
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`Bad date "${date}" (use YYYY-MM-DD).`);
// PACKAGE_FILE: publish another package file (e.g. a hand-made one-off episode) instead of content/radio/<date>.json.
// PRERENDERED_MP3: skip the edge-tts render and publish this already rendered and checked MP3 (PRERENDERED_SECONDS = its length).
const PRE_MP3 = (process.env.PRERENDERED_MP3 || "").trim();
const pkgFile = process.env.PACKAGE_FILE ? path.join(ROOT, process.env.PACKAGE_FILE) : path.join(CONTENT, `${date}.json`);
const logFile = path.join(CONTENT, "log", path.basename(pkgFile));
if (!fs.existsSync(pkgFile)) fail(`No radio package for ${date}: ${path.relative(ROOT, pkgFile)}`);
if (fs.existsSync(logFile) && !DRY) {
  log(`${date} is already published (${path.relative(ROOT, logFile)}); nothing to do.`);
  process.exit(0);
}
if (!DRY && !(process.env.RADIO_ADMIN_PASSWORD || "").trim()) {
  fail("RADIO_ADMIN_PASSWORD secret is missing. Add it under Settings > Secrets and variables > Actions (the same password you use to sign in to the radio admin on studionava.ir).");
}
const pkg = JSON.parse(fs.readFileSync(pkgFile, "utf8"));
const cast = JSON.parse(fs.readFileSync(path.join(YT, "characters.json"), "utf8"));
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "parts"), { recursive: true });

// ---------- text helpers ----------
const norm = (s) =>
  String(s)
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[\u200c\u200f\u200e]/g, " ")
    .replace(/[يئ]/g, "ی")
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
const spokenOf = (p) =>
  (p.segments || [])
    .flatMap((s) => (s.type === "speech" ? [s.text] : s.type === "dialogue" ? s.lines.map((l) => l.text) : []))
    .concat(p.intro?.text || [], p.outro?.text || [])
    .join(" ");

async function getJson(url, { tries = 4, ms = 30000, headers = {} } = {}) {
  let last = "";
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { "User-Agent": UA, ...headers } });
      if (res.ok) return await res.json();
      last = `HTTP ${res.status}`;
    } catch (e) {
      last = e?.name === "TimeoutError" ? `timeout after ${ms / 1000}s` : String(e?.message || e);
    }
    if (i < tries - 1) await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
  }
  throw new Error(`${url}: ${last}`);
}

// ---------- checks ----------
function checkPackage() {
  const c = pkg.checks || {};
  if (pkg.approved !== true) fail("approved must be true before a package is published.");
  if (c.original !== true) fail("checks.original must be true (script written fresh for Radio Nava).");
  if (c.musicFromNavaArchive !== true) fail("checks.musicFromNavaArchive must be true.");
  for (const k of ["title", "description", "showId", "host", "category"]) if (!pkg[k]) fail(`Package is missing "${k}".`);
  if (!Array.isArray(pkg.segments) || !pkg.segments.length) fail("Package has no segments.");
  if (!pkg.intro?.text || !pkg.outro?.text) fail("Package needs intro.text and outro.text.");
  if (!/studionava\.ir/.test(pkg.outro.text) || !/@studonava/.test(pkg.outro.text)) fail("outro.text must name studionava.ir and @studonava.");
  const speakers = new Set([pkg.intro.speaker, pkg.outro.speaker]);
  for (const s of pkg.segments) {
    if (s.type === "speech" || s.type === "poem") speakers.add(s.speaker);
    if (s.type === "dialogue") s.lines.forEach((l) => speakers.add(l.speaker));
    if (s.type === "poem" && !pkg.poems?.[s.poem]) fail(`Poem segment points to missing poem "${s.poem}".`);
    if (s.type === "music" && !MUSIC[s.track]) fail(`Unknown music track "${s.track}".`);
    if (!["speech", "dialogue", "poem", "music"].includes(s.type)) fail(`Unknown segment type "${s.type}".`);
  }
  for (const sp of speakers) if (!cast[sp]) fail(`Unknown speaker "${sp}".`);
  for (const [id, p] of Object.entries(pkg.poems || {})) {
    const poet = (p.ganjoor || "").split("/")[1];
    if (!POETS[poet]) fail(`Poem "${id}": only Hafez, Saadi, Rumi and Parvin are allowed (got ${p.ganjoor}).`);
  }
  // No modern (copyrighted) poets quoted.
  const banned = /شاملو|اخوان ثالث|سپهری|فروغ فرخزاد|فریدون مشیری|ابتهاج|سیمین بهبهانی|قیصر امین‌پور/;
  const hit = spokenOf(pkg).match(banned);
  if (hit) fail(`Package text names a modern poet (${hit[0]}); radio packages quote only classical poets.`);
  // Not a repeat of another radio package.
  const mine = shingles(spokenOf(pkg));
  for (const f of fs.readdirSync(CONTENT)) {
    if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(f) || path.join(CONTENT, f) === pkgFile) continue;
    const other = JSON.parse(fs.readFileSync(path.join(CONTENT, f), "utf8"));
    const o = overlap(mine, shingles(spokenOf(other)));
    if (o > 0.12) fail(`Script repeats ${f} (${Math.round(o * 100)}% shared phrases).`);
  }
  log("package checks passed");
}

async function verifyPoems() {
  for (const [id, p] of Object.entries(pkg.poems || {})) {
    const page = await getJson(`https://api.ganjoor.net/api/ganjoor/page?url=${encodeURIComponent(p.ganjoor)}`).catch((e) => fail(`Ganjoor: ${e.message}`));
    const source = norm(page?.poem?.plainText || "");
    if (!source) fail(`Ganjoor returned no text for ${p.ganjoor}`);
    for (const line of p.lines) if (!source.includes(norm(line))) fail(`Poem "${id}" line not found on Ganjoor ${p.ganjoor}: «${line}»`);
    p.fullTitle = page.fullTitle || p.title || "";
    log(`poem verified on Ganjoor: ${p.ganjoor} (${p.lines.length} lines)`);
  }
}

// ---------- voice ----------
function loadPron(file) {
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    return Object.entries(raw.words || raw).filter(([k, v]) => !k.startsWith("_") && typeof v === "string" && k.trim());
  } catch {
    return [];
  }
}
// Radio extras override the shared YouTube map.
const PRON_MAP = new Map([...loadPron(path.join(YT, "pronunciations.json")), ...loadPron(path.join(CONTENT, "pronunciations.json"))]);
const PRON_SUFFIX = "(?:\u200c?(?:هایتان|هایشان|هایمان|هایت|هایش|هایم|های|ها|یتان|یشان|یمان|یت|یش|یم|ی|تان|شان|مان|ای|اش|ام|ات|ت|ش|م|تر|ترین))?";
const PRON_RE = PRON_MAP.size
  ? new RegExp(
      `(?<![\\p{L}\\p{M}])(${[...PRON_MAP.keys()]
        .sort((a, b) => b.length - a.length)
        .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("|")})(${PRON_SUFFIX})(?![\\p{L}\\p{M}])`,
      "gu"
    )
  : null;
// Latin names are said in Persian; the transcript keeps them as written.
const SPOKEN = [
  [/https?:\/\/(www\.)?studionava\.ir\/?/g, "استودیو نَوا دات آی آر"],
  [/studionava\.ir/g, "استودیو نَوا دات آی آر"],
  [/t\.me\/studonava/g, "تلگرام، اِستود نَوا"],
  [/@studonava/g, "اِستود نَوا"],
];
const forVoice = (text) => {
  let t = String(text);
  for (const [re, s] of SPOKEN) t = t.replace(re, s);
  return PRON_RE ? t.replace(PRON_RE, (_, w, suf) => (PRON_MAP.get(w) ?? w) + suf) : t;
};

function sentences(text) {
  return String(text)
    .split(/(?<=[.!?؟؛:…])\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}
const PAUSE_AFTER = (t) => (/[؛:]$/.test(t) ? 0.45 : /[؟?!]$/.test(t) ? 0.75 : /…$/.test(t) ? 1.0 : 0.65);
const TURN_PAUSE = 0.5;

const dur = (file) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim());
const ff = (args) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "ignore", "pipe"] });

function silence(file, seconds, sr = VOICE_SR) {
  ff(["-f", "lavfi", "-i", `anullsrc=r=${sr}:cl=mono`, "-t", Math.max(0.05, seconds).toFixed(3), "-c:a", "pcm_s16le", file]);
}

function rateWith(base, delta) {
  const n = parseInt(String(base || "-8%"), 10) + (delta || 0);
  return `${n >= 0 ? "+" : ""}${n}%`;
}

let ttsCount = 0;
async function speak(text, speaker, wavFile, rateDelta = 0) {
  const ch = cast[speaker];
  const txt = wavFile.replace(/\.wav$/, ".txt");
  const mp3 = wavFile.replace(/\.wav$/, ".mp3");
  fs.writeFileSync(txt, forVoice(text));
  const voice = ch.edgeVoice || "fa-IR-DilaraNeural";
  let err = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await run("edge-tts", ["--voice", voice, `--rate=${rateWith(ch.edgeRate, rateDelta)}`, `--pitch=${ch.edgePitch || "+0Hz"}`, "-f", txt, "--write-media", mp3], { timeout: 90000 });
      await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", mp3, "-af",
        "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse",
        "-ar", String(VOICE_SR), "-ac", "1", "-c:a", "pcm_s16le", wavFile]);
      if (dur(wavFile) < 0.2) throw new Error("empty audio");
      ttsCount++;
      return;
    } catch (e) {
      err = String(e.stderr || e.message).slice(0, 400);
      await new Promise((r) => setTimeout(r, 4000 * (attempt + 1)));
    }
  }
  fail(`edge-tts (${voice}) failed on «${text.slice(0, 60)}»: ${err}`);
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) {
      const k = i++;
      await fn(items[k], k);
    }
  }));
}

// parts: [{text, speaker, pause, rateDelta}] -> one voice wav (24 kHz mono)
async function voiceTrack(parts, wavFile) {
  const files = parts.map((_, k) => wavFile.replace(/\.wav$/, `_${k}.wav`));
  await pool(parts, Number(process.env.TTS_CONCURRENCY || 4), (p, k) => speak(p.text, p.speaker, files[k], p.rateDelta));
  const seq = [];
  const lead = wavFile.replace(/\.wav$/, "_lead.wav");
  silence(lead, 0.4);
  seq.push(lead);
  parts.forEach((p, k) => {
    seq.push(files[k]);
    const g = wavFile.replace(/\.wav$/, `_${k}_gap.wav`);
    silence(g, p.pause);
    seq.push(g);
  });
  const list = wavFile.replace(/\.wav$/, "_list.txt");
  fs.writeFileSync(list, seq.map((f) => `file '${f}'`).join("\n"));
  ff(["-f", "concat", "-safe", "0", "-i", list, "-ar", String(VOICE_SR), "-ac", "1", "-c:a", "pcm_s16le", wavFile]);
  for (const f of seq) fs.rmSync(f, { force: true });
}

function partsOf(seg) {
  if (seg.type === "speech") {
    const ss = sentences(seg.text);
    return ss.map((t) => ({ text: t, speaker: seg.speaker, pause: PAUSE_AFTER(t) }));
  }
  if (seg.type === "dialogue") {
    const out = [];
    seg.lines.forEach((l, li) => {
      const ss = sentences(l.text);
      ss.forEach((t, k) => out.push({ text: t, speaker: l.speaker, pause: k === ss.length - 1 && li < seg.lines.length - 1 ? TURN_PAUSE : PAUSE_AFTER(t) }));
    });
    return out;
  }
  if (seg.type === "poem") {
    const p = pkg.poems[seg.poem];
    // Each misra on its own breath: a short rest inside a couplet, a longer one between couplets.
    return p.lines.map((t, k) => ({ text: t, speaker: seg.speaker, rateDelta: -6, pause: k % 2 === 0 ? 0.9 : 1.7 }));
  }
  return [];
}

// ---------- music ----------
const musicFiles = {};
async function getMusic() {
  let ok = false;
  try {
    const list = await getJson(`${SITE}/api/radio/tracks`);
    const tracks = list.tracks || list;
    for (const [key, id] of Object.entries(MUSIC)) {
      const t = tracks.find((x) => x.id === id);
      if (!t) throw new Error(`track ${id} is not in the archive`);
      if (!/بدون حق/.test(t.farsiCategory || "")) throw new Error(`track ${id} is not marked royalty-free`);
      const res = await fetch(`${SITE}/api/radio/audio/${id}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(90000) });
      if (!res.ok) throw new Error(`audio ${id}: HTTP ${res.status}`);
      const raw = path.join(OUT, `${key}.src`);
      fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
      // One clean, loudness-matched copy per track (-16 LUFS, same level as the voice).
      const wav = path.join(OUT, `${key}.wav`);
      ff(["-i", raw, "-af", "loudnorm=I=-16:TP=-2:LRA=11", "-ar", String(SR), "-ac", "1", "-c:a", "pcm_s16le", wav]);
      musicFiles[key] = { wav, seconds: dur(wav), title: t.title };
      log(`music: ${t.title} (${musicFiles[key].seconds.toFixed(0)}s)`);
    }
    ok = true;
  } catch (e) {
    console.warn(`::warning::Nava archive music unavailable (${e.message}); rendering voice only.`);
  }
  return ok;
}

const VOICE_CHAIN = "highpass=f=75,equalizer=f=180:t=q:w=1:g=2,equalizer=f=3500:t=q:w=1.5:g=1.5,acompressor=threshold=-20dB:ratio=3:attack=10:release=200";

// Voice over a looped, ducked bed. bedDb is the bed's level relative to the voice.
function mixOverBed(voiceWav, outWav, track, offset, bedDb = -24) {
  const v = dur(voiceWav) + 1.2;
  if (!track || !musicFiles[track]) {
    ff(["-i", voiceWav, "-af", `${VOICE_CHAIN},apad=pad_dur=1.2`, "-ar", String(SR), "-ac", "1", "-c:a", "pcm_s16le", outWav]);
    return;
  }
  const m = musicFiles[track];
  const off = (offset % Math.max(1, m.seconds - 20)).toFixed(2);
  ff([
    "-i", voiceWav,
    "-stream_loop", "-1", "-ss", off, "-i", m.wav,
    "-filter_complex",
    `[0:a]${VOICE_CHAIN},aresample=${SR},apad=pad_dur=1.2,asplit=2[v][key];` +
      `[1:a]atrim=0:${v.toFixed(2)},asetpts=PTS-STARTPTS,volume=${bedDb}dB,afade=t=in:d=2,afade=t=out:st=${Math.max(0, v - 2.5).toFixed(2)}:d=2.5[bed];` +
      `[bed][key]sidechaincompress=threshold=0.03:ratio=4:attack=40:release=700:makeup=1[duck];` +
      `[v][duck]amix=inputs=2:duration=first:normalize=0[a]`,
    "-map", "[a]", "-ar", String(SR), "-ac", "1", "-c:a", "pcm_s16le", outWav,
  ]);
}

function musicClip(outWav, track, seconds, offset, { db = -3, fadeIn = 1.5, fadeOut = 3 } = {}) {
  const m = musicFiles[track];
  if (!m) return silenceClip(outWav, Math.min(seconds, 1.5));
  const off = (offset % Math.max(1, m.seconds - seconds - 1)).toFixed(2);
  ff(["-stream_loop", "-1", "-ss", off, "-i", m.wav, "-af",
    `atrim=0:${seconds.toFixed(2)},asetpts=PTS-STARTPTS,volume=${db}dB,afade=t=in:d=${fadeIn},afade=t=out:st=${Math.max(0, seconds - fadeOut).toFixed(2)}:d=${fadeOut}`,
    "-ar", String(SR), "-ac", "1", "-c:a", "pcm_s16le", outWav]);
}
function silenceClip(outWav, s) {
  silence(outWav, s, SR);
}

// ---------- transcript ----------
function transcript() {
  const who = (k) => cast[k].name;
  const out = [`${pkg.title}`, `رادیو نوا · ${pkg.hostName || who(pkg.host)}`, ""];
  out.push(`${who(pkg.intro.speaker)}: ${pkg.intro.text}`, "");
  for (const s of pkg.segments) {
    if (s.type === "speech") out.push(`${who(s.speaker)}: ${s.text}`, "");
    if (s.type === "dialogue") {
      for (const l of s.lines) out.push(`${who(l.speaker)}: ${l.text}`);
      out.push("");
    }
    if (s.type === "poem") {
      const p = pkg.poems[s.poem];
      out.push(`${who(s.speaker)} (${p.title || POETS[p.ganjoor.split("/")[1]]}):`);
      for (let k = 0; k < p.lines.length; k += 2) out.push(`${p.lines[k]}${p.lines[k + 1] ? " / " + p.lines[k + 1] : ""}`);
      out.push(`(متن از گنجور: https://ganjoor.net${p.ganjoor})`, "");
    }
    if (s.type === "music") out.push(`[موسیقی: ${musicFiles[s.track]?.title || "آرشیو نوا"}]`, "");
  }
  out.push(`${who(pkg.outro.speaker)}: ${pkg.outro.text}`);
  return out.join("\n").slice(0, 21900);
}

// ---------- render ----------
async function render() {
  const hasMusic = await getMusic();
  const bed = pkg.bed || "night";
  const sting = pkg.sting || "evening";
  const P = (n) => path.join(OUT, "parts", n);
  const pieces = []; // {file} or {music: seg, k}

  // Voice all speaking segments first (so music breaks can be sized to hit 10 to 20 minutes).
  const spoken = [{ id: "intro", seg: { type: "speech", speaker: pkg.intro.speaker, text: pkg.intro.text } }]
    .concat(pkg.segments.map((s, k) => ({ id: `s${k}`, seg: s })))
    .concat([{ id: "outro", seg: { type: "speech", speaker: pkg.outro.speaker, text: pkg.outro.text } }]);
  let voiced = 0;
  for (const { id, seg } of spoken) {
    if (seg.type === "music") continue;
    const raw = P(`${id}_voice.wav`);
    await voiceTrack(partsOf(seg), raw);
    voiced += dur(raw);
    log(`voiced ${id} (${seg.type}): ${dur(raw).toFixed(1)}s`);
  }
  const breaks = pkg.segments.filter((s) => s.type === "music");
  const STING = 9, TAIL = 9;
  const fixed = voiced + spoken.length * 1.2 + (hasMusic ? STING + TAIL : 0);
  const planned = breaks.reduce((a, b) => a + (b.seconds || 40), 0);
  let scale = 1;
  if (hasMusic && breaks.length) {
    const target = Math.max(MIN_SECONDS + 25, Math.min(fixed + planned, MAX_SECONDS - 25));
    scale = Math.max(0.6, Math.min(2.2, (target - fixed) / planned));
  }
  log(`speech ${voiced.toFixed(0)}s, music breaks scaled x${scale.toFixed(2)}`);

  let offset = 7;
  if (hasMusic) {
    musicClip(P("00_sting.wav"), sting, STING, 0, { db: -1, fadeIn: 0.6, fadeOut: 3.5 });
    pieces.push(P("00_sting.wav"));
  }
  for (const [k, { id, seg }] of spoken.entries()) {
    const out = P(`${String(k + 1).padStart(2, "0")}_${id}.wav`);
    if (seg.type === "music") {
      const secs = Math.max(20, Math.min(110, (seg.seconds || 40) * scale));
      musicClip(out, seg.track, secs, offset + 31 * k, { db: -3 });
    } else {
      const track = seg.type === "poem" ? seg.bed || pkg.poemBed || bed : seg.bed || bed;
      const level = id === "outro" ? -19 : seg.type === "poem" ? -22 : -24;
      mixOverBed(P(`${id}_voice.wav`), out, hasMusic ? track : null, offset + 23 * k, level);
    }
    pieces.push(out);
  }
  if (hasMusic) {
    musicClip(P("99_tail.wav"), sting, TAIL, 40, { db: -4, fadeIn: 1, fadeOut: 6 });
    pieces.push(P("99_tail.wav"));
  }
  const list = path.join(OUT, "list.txt");
  fs.writeFileSync(list, pieces.map((f) => `file '${f}'`).join("\n"));
  const cat = path.join(OUT, "cat.wav");
  // Concatenate, and catch stray peaks (stings, plosives) so the linear loudness pass can reach -16 LUFS.
  ff(["-f", "concat", "-safe", "0", "-i", list, "-af", "alimiter=limit=0.71:attack=5:release=80:level=false", "-ar", String(SR), "-ac", "1", "-c:a", "pcm_s16le", cat]);

  // Two-pass loudness: measure, then normalise linearly to -16 LUFS / -1.5 dBTP.
  let m = null;
  try {
    const r = spawnSync("ffmpeg", ["-hide_banner", "-i", cat, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    const e = r.stderr || "";
    m = JSON.parse(e.slice(e.lastIndexOf("{"), e.lastIndexOf("}") + 1));
  } catch {
    m = null;
  }
  const mp3 = path.join(OUT, `${date}.mp3`);
  const ln = m
    ? `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
    : "loudnorm=I=-16:TP=-1.5:LRA=11";
  ff(["-i", cat, "-af", ln, "-ar", String(SR), "-ac", "1", "-c:a", "libmp3lame", "-b:a", MP3_BITRATE,
    "-id3v2_version", "3", "-metadata", `title=${pkg.title}`, "-metadata", "artist=رادیو نوا · studionava.ir", "-metadata", `date=${date}`, mp3]);
  const seconds = dur(mp3);
  log(`episode ready: ${mp3} ${(seconds / 60).toFixed(2)} min, ${(fs.statSync(mp3).size / 1048576).toFixed(1)} MB, ${ttsCount} voice lines`);
  if (seconds < MIN_SECONDS || seconds > MAX_SECONDS) fail(`Episode is ${(seconds / 60).toFixed(1)} min; it must be 10 to 20 minutes. Lengthen or shorten the script.`);
  for (const f of fs.readdirSync(OUT)) if (/\.(src|wav)$/.test(f)) fs.rmSync(path.join(OUT, f), { force: true });
  fs.rmSync(cat, { force: true });
  fs.rmSync(path.join(OUT, "parts"), { recursive: true, force: true });
  return { mp3, seconds };
}

// ---------- publish ----------
async function api(method, p, { token, body, ms = 60000, tries = 3 } = {}) {
  let last = "";
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`${SITE}${p}`, {
        method,
        signal: AbortSignal.timeout(ms),
        headers: { "User-Agent": UA, "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;
      last = `HTTP ${res.status} ${data?.error || ""}`.trim();
      if (res.status < 500 && res.status !== 429) break; // a refusal: retrying will not change it
    } catch (e) {
      last = e?.name === "TimeoutError" ? `timeout after ${ms / 1000}s` : String(e?.message || e);
    }
    if (i < tries - 1) await new Promise((r) => setTimeout(r, 5000 * (i + 1)));
  }
  throw new Error(`${method} ${p}: ${last}`);
}

async function publish(mp3, seconds, text) {
  // Already on the site (e.g. the log commit failed last time)? Then just log it.
  const overview = await api("GET", "/api/radio2/overview").catch(() => null);
  const show = overview?.shows?.find((s) => s.id === pkg.showId);
  if (overview && !show) fail(`Show "${pkg.showId}" does not exist on the site.`);
  if (show && show.categoryLabel && show.categoryLabel !== pkg.category) {
    console.warn(`::warning::Package category «${pkg.category}» differs from the show's category «${show.categoryLabel}»; the site uses the show's.`);
  }
  const existing = overview?.episodes?.find((e) => e.title === pkg.title);
  if (existing) {
    log(`an episode titled «${pkg.title}» is already published (${existing.id}); logging it, not publishing again.`);
    return { episodeId: existing.id, jobId: null, already: true };
  }

  const { token } = await api("POST", "/api/radio/admin/login", { body: { password: process.env.RADIO_ADMIN_PASSWORD.trim() }, tries: 2 })
    .catch((e) => fail(`Admin login failed (${e.message}). Check the RADIO_ADMIN_PASSWORD secret.`));
  if (!token) fail("Admin login returned no token.");
  const dash = await api("GET", "/api/admin/radio2/dashboard", { token });
  const lic = pkg.voiceLicense; // optional: {match, title, sourceName, attributionText}
  let license = lic
    ? (dash.licenses || []).find((l) => l.aiGenerated && l.siteAllowed && new RegExp(lic.match, "i").test(`${l.sourceName} ${l.title}`))
    : (dash.licenses || []).find((l) => l.aiGenerated && l.siteAllowed && /edge|نوا/i.test(`${l.sourceName} ${l.title}`))
      || (dash.licenses || []).find((l) => l.aiGenerated && l.siteAllowed);
  let licenseId = license?.id;
  if (!licenseId && lic) {
    const r = await api("POST", "/api/admin/radio2/licenses", {
      token,
      body: { title: lic.title, sourceName: lic.sourceName, scope: "ai_generated", siteAllowed: true, youtubeAllowed: true, aiGenerated: true, attributionText: lic.attributionText, notes: lic.notes || "" },
    });
    licenseId = r.id;
  }
  if (!licenseId) {
    const r = await api("POST", "/api/admin/radio2/licenses", {
      token,
      body: {
        title: "گویندگی هوش مصنوعی (edge-tts) و موسیقی آرشیوی نوا",
        sourceName: "Microsoft edge-tts + آرشیو موسیقی بدون حق‌پخش نوا",
        scope: "ai_generated",
        siteAllowed: true,
        youtubeAllowed: true,
        aiGenerated: true,
        attributionText: "گویندگی با هوش مصنوعی تولید شده است. موسیقی از آرشیو بدون حق‌پخش استودیو نوا.",
        notes: "مجوز خودکار خط تولید روزانه رادیو نوا (GitHub Actions).",
      },
    });
    licenseId = r.id;
  }
  const hostName = pkg.hostName || cast[pkg.host].name;
  const job = await api("POST", "/api/admin/radio2/jobs", {
    token,
    body: { showId: pkg.showId, title: pkg.title, topic: pkg.topic || pkg.title, scriptText: text, scriptManual: true, presenterName: hostName, presenterDualHost: pkg.format === "conversation" },
  });
  const jobId = job.id;
  log(`job created: ${jobId}`);
  const b64 = fs.readFileSync(mp3).toString("base64");
  await api("POST", `/api/admin/radio2/jobs/${encodeURIComponent(jobId)}/upload-audio`, {
    token,
    ms: 300000,
    body: { audioBase64: b64, mimeType: "audio/mpeg", durationSeconds: Math.round(seconds), licenseId },
  });
  log(`audio uploaded (${(b64.length / 1048576).toFixed(1)} MB base64)`);
  await api("PATCH", `/api/admin/radio2/jobs/${encodeURIComponent(jobId)}`, {
    token,
    body: {
      stage: "approved",
      licenseId,
      presenterName: hostName,
      publisherTitle: pkg.title,
      publisherDescription: pkg.description,
      researchSummary: pkg.description,
      aiDisclosureRequired: true,
      editorNotes: `رادیو نوا · بسته ${path.relative(ROOT, pkgFile)}`,
    },
  });
  const pub = await api("POST", `/api/admin/radio2/jobs/${encodeURIComponent(jobId)}/publish-episode`, { token, ms: 120000, tries: 2 });
  return { episodeId: pub.episodeId, jobId, already: false };
}

// ---------- main ----------
async function prerendered() {
  const mp3 = path.join(ROOT, PRE_MP3);
  if (!fs.existsSync(mp3)) fail(`PRERENDERED_MP3 not found: ${PRE_MP3}`);
  const bytes = fs.statSync(mp3).size;
  if (bytes > 24 * 1048576) fail(`Episode MP3 is ${(bytes / 1048576).toFixed(1)} MB; the site takes up to 24 MB.`);
  const seconds = Number(process.env.PRERENDERED_SECONDS) || dur(mp3);
  if (!(seconds >= MIN_SECONDS && seconds <= MAX_SECONDS)) fail(`Episode is ${(seconds / 60).toFixed(1)} min; it must be 10 to 20 minutes.`);
  log(`using pre-rendered episode ${PRE_MP3}: ${(seconds / 60).toFixed(2)} min, ${(bytes / 1048576).toFixed(1)} MB`);
  return { mp3, seconds };
}

checkPackage();
await verifyPoems();
const { mp3, seconds } = PRE_MP3 ? await prerendered() : await render();
const text = transcript();
fs.writeFileSync(path.join(OUT, `${date}.txt`), text);
fs.writeFileSync(path.join(OUT, `${date}.meta.json`), JSON.stringify({ date, title: pkg.title, showId: pkg.showId, host: pkg.hostName, category: pkg.category, seconds: Math.round(seconds), bytes: fs.statSync(mp3).size }, null, 2));
if (DRY) {
  log("dry run: rendered only, not publishing");
  process.exit(0);
}
const res = await publish(mp3, seconds, text);
fs.mkdirSync(path.dirname(logFile), { recursive: true });
fs.writeFileSync(logFile, JSON.stringify({
  date,
  title: pkg.title,
  showId: pkg.showId,
  episodeId: res.episodeId,
  jobId: res.jobId,
  url: `${SITE}/radio/episode/${res.episodeId}`,
  seconds: Math.round(seconds),
  bytes: fs.statSync(mp3).size,
  publishedAt: new Date().toISOString(),
  alreadyOnSite: res.already,
}, null, 2) + "\n");
log(`published ${SITE}/radio/episode/${res.episodeId}`);
