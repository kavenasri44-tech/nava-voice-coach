// Narration quality gate (Studio Nava teaches speaking and singing, so its own voice must be exact).
//
// 1. Homographs: every word in homographs.json that reaches the voice without harakat fails
//    the render. The reading must be written inline in the package (رَو، گُل، مُرد ...), so one
//    global respelling never mis-reads another line.
// 2. Whisper round-trip: every voiced line is transcribed back (faster-whisper, Persian) and
//    compared word by word with what was meant; any word heard differently fails the render.
//    The report lists each line, what was heard and what differs: build/<name>/tts-verify.json.
//
// A package may list "ttsAccept": [{"source": "...", "heard": "..."}] for whisper spellings a person
// listened to and confirmed are said correctly (whisper's own bias, not the voice). Keep it rare.
// TTS_VERIFY=off skips step 2 for local debugging only; it is refused when publishing.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HARAKAT = /[\u064B-\u065F\u0670]/;
const SUFFIX = /^(?:\u200c?(?:هایتان|هایشان|هایمان|هایت|هایش|هایم|های|ها|یتان|یشان|یمان|یت|یش|یم|ی|تان|شان|مان|ای|اش|ام|ات|ت|ش|م|تر|ترین))?$/u;
const H = JSON.parse(fs.readFileSync(path.join(HERE, "homographs.json"), "utf8"));
const WORDS = Object.entries(H.words).filter(([k, v]) => !k.startsWith("_") && v.length).sort((a, b) => b[0].length - a[0].length);
const POEM_ONLY = new Set(H.poemOnly?.words || []);
const NOT_HOMOGRAPH = new Set(H.notHomographs?.words || []);

export function homographsIn(ttsText, poem = false) {
  const out = [];
  for (const tok of String(ttsText).match(/[\p{L}\p{M}\u200c]+/gu) || []) {
    if (HARAKAT.test(tok)) continue;
    for (const part of tok.split("\u200c")) {
      if (NOT_HOMOGRAPH.has(part)) continue;
      const hit = WORDS.find(([w]) => part.startsWith(w) && SUFFIX.test(part.slice(w.length)));
      if (hit && !(POEM_ONLY.has(hit[0]) && !poem)) out.push({ word: part, readings: hit[1] });
    }
  }
  return out;
}

export function createGate({ outDir, fail, log = console.log }) {
  const lines = [];
  const homographIssues = [];
  return {
    // Call once per voiced line, before or after TTS. text = what the viewer reads, tts = what the voice got.
    record({ id, text, tts, audio, poem = false }) {
      for (const h of homographsIn(tts, poem)) homographIssues.push({ id, text, ...h });
      lines.push({ id, text, tts, audio, poem });
    },
    homographs() {
      return homographIssues;
    },
    // Fails the run on any unresolved homograph or any misheard word.
    verify({ publishing = false, accept = [] } = {}) {
      const report = { homographs: homographIssues, lines: [] };
      const reportFile = path.join(outDir, "tts-verify.json");
      const skip = String(process.env.TTS_VERIFY || "").toLowerCase() === "off";
      if (homographIssues.length) {
        fs.writeFileSync(reportFile, JSON.stringify(report, null, 1));
        for (const h of homographIssues) log(`::error::homograph «${h.word}» needs a written reading (${h.readings.join(" / ")}) in: ${h.text}`);
        fail(`${homographIssues.length} homograph(s) without a fixed reading; write the reading inline in the package text. See ${reportFile}.`);
      }
      if (skip && publishing) fail("TTS_VERIFY=off is for local debugging only; publishing needs the narration check.");
      if (!skip) {
        const manifest = path.join(outDir, "tts-manifest.json");
        const strip = (s) => String(s).replace(/[\u064B-\u065F\u0670]/g, "");
        fs.writeFileSync(manifest, JSON.stringify({ accept, items: lines.map((l) => ({ id: l.id, text: strip(l.tts), shown: l.text, audio: l.audio })) }, null, 1));
        let ok = true;
        try {
          execFileSync("python3", [path.join(HERE, "verify.py"), manifest, "--report", path.join(outDir, "tts-whisper.json")], { stdio: "inherit" });
        } catch (e) {
          if (e.status !== 1) fail(`Narration check could not run (is faster-whisper installed?): ${e.message}`);
          ok = false;
        }
        try {
          report.lines = JSON.parse(fs.readFileSync(path.join(outDir, "tts-whisper.json"), "utf8"));
        } catch {}
        fs.writeFileSync(reportFile, JSON.stringify(report, null, 1));
        if (!ok) {
          const bad = report.lines.filter((l) => !l.ok);
          fail(`Narration check: ${bad.length} line(s) not heard as written, e.g. ${bad.slice(0, 5).map((l) => l.errors.map((e) => `«${e.source}»→«${e.heard}»`).join(" ")).join(" | ")}. See ${reportFile}.`);
        }
      }
      fs.writeFileSync(reportFile, JSON.stringify(report, null, 1));
      log(`narration check passed: ${lines.length} lines`);
    },
  };
}
