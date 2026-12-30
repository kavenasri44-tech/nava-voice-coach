// Objective audio checks through ffmpeg: loudness (EBU R128), true peak / digital clipping,
// unnatural silences, and clipped word starts/ends at the file edges.
// Parsers are pure (unit-tested with fixtures); runners shell out to ffmpeg.
import { spawnSync } from 'node:child_process';

export const DEFAULT_THRESHOLDS = Object.freeze({
  targetLufs: -16, // speech for YouTube / Instagram / podcast; platforms normalize near -14..-16
  lufsTolerance: 1.5,
  maxTruePeak: -1.0, // dBTP
  silenceNoiseDb: -45, // what counts as silence
  maxInternalSilence: 1.2, // seconds; longer pauses are unnatural unless the script marks them
  minLeadSilence: 0.04, // seconds of quiet before the first word; less = clipped start
  minTailSilence: 0.08, // seconds after the last word; less = clipped ending
});

export function hasFfmpeg() {
  return spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
}

function ff(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.slice(-400)}`);
  return r.stderr;
}

/** Parse the JSON block printed by `-af loudnorm=print_format=json`. */
export function parseLoudnorm(stderr) {
  const m = stderr.match(/\{\s*"input_i"[\s\S]*?\}/);
  if (!m) throw new Error('loudnorm JSON not found');
  const j = JSON.parse(m[0]);
  return { integratedLufs: Number(j.input_i), truePeak: Number(j.input_tp), lra: Number(j.input_lra) };
}

/** Parse `silencedetect` output into [{start, end, duration}]. A trailing open silence ends at `total`. */
export function parseSilences(stderr, total) {
  const out = [];
  let start = null;
  for (const line of stderr.split('\n')) {
    const s = line.match(/silence_start:\s*(-?[\d.]+)/);
    if (s) start = Math.max(0, Number(s[1]));
    const e = line.match(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/);
    if (e && start !== null) {
      out.push({ start, end: Number(e[1]), duration: Number(e[2]) });
      start = null;
    }
  }
  if (start !== null && total != null) out.push({ start, end: total, duration: total - start });
  return out;
}

export function parseDuration(stderr) {
  const m = stderr.match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

/** Pure evaluation of measured values against thresholds → list of issues. */
export function evaluate({ duration, loudness, silences }, t = DEFAULT_THRESHOLDS) {
  const issues = [];
  if (loudness) {
    if (Math.abs(loudness.integratedLufs - t.targetLufs) > t.lufsTolerance)
      issues.push({ check: 'loudness', severity: 'post-process', detail: `${loudness.integratedLufs} LUFS (target ${t.targetLufs}±${t.lufsTolerance})` });
    if (loudness.truePeak > t.maxTruePeak)
      issues.push({ check: 'true-peak', severity: loudness.truePeak >= 0 ? 'confirmed' : 'post-process', detail: `${loudness.truePeak} dBTP (max ${t.maxTruePeak})` });
  }
  const sil = silences ?? [];
  const lead = sil.find((s) => s.start <= 0.001);
  const leadDur = lead ? lead.end : 0;
  if (leadDur < t.minLeadSilence) issues.push({ check: 'clipped-start', severity: 'confirmed', at: 0, detail: `lead silence ${leadDur.toFixed(3)}s` });
  const tail = duration != null ? sil.find((s) => Math.abs(s.end - duration) < 0.02) : null;
  const tailDur = tail ? tail.duration : 0;
  if (duration != null && tailDur < t.minTailSilence) issues.push({ check: 'clipped-end', severity: 'confirmed', at: duration, detail: `tail silence ${tailDur.toFixed(3)}s` });
  for (const s of sil) {
    if (s === lead || s === tail) continue;
    if (s.duration > t.maxInternalSilence)
      issues.push({ check: 'unnatural-silence', severity: 'confirmed', at: s.start, detail: `${s.duration.toFixed(2)}s pause` });
  }
  return issues;
}

/** Run all ffmpeg checks on one file. */
export function checkAudio(path, t = DEFAULT_THRESHOLDS) {
  const loud = ff(['-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']);
  const duration = parseDuration(loud);
  const loudness = parseLoudnorm(loud);
  const silStderr = ff(['-i', path, '-af', `silencedetect=noise=${t.silenceNoiseDb}dB:d=0.03`, '-f', 'null', '-']);
  const silences = parseSilences(silStderr, duration);
  return { path, duration, loudness, silences, issues: evaluate({ duration, loudness, silences }, t) };
}
