import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseLoudnorm, parseSilences, parseDuration, evaluate, checkAudio, hasFfmpeg, DEFAULT_THRESHOLDS } from './audio.mjs';
import { compareTranscript, foldWord, runWhisperIndicator } from './whisper.mjs';
import { decide, sensitiveWordSet, MAX_REGENERATIONS } from './gate.mjs';
import { buildReviewMarkdown } from './review.mjs';

const LOUD = `[Parsed_loudnorm_0 @ 0x1]
{
	"input_i" : "-23.40",
	"input_tp" : "-3.10",
	"input_lra" : "4.20",
	"input_thresh" : "-33.6"
}`;
const SIL = `[silencedetect @ 0x1] silence_start: 0
[silencedetect @ 0x1] silence_end: 0.2 | silence_duration: 0.2
[silencedetect @ 0x1] silence_start: 1.5
[silencedetect @ 0x1] silence_end: 3.4 | silence_duration: 1.9
[silencedetect @ 0x1] silence_start: 4.7`;

test('parsers', () => {
  assert.deepEqual(parseLoudnorm(LOUD), { integratedLufs: -23.4, truePeak: -3.1, lra: 4.2 });
  assert.deepEqual(parseSilences(SIL, 5), [
    { start: 0, end: 0.2, duration: 0.2 },
    { start: 1.5, end: 3.4, duration: 1.9 },
    { start: 4.7, end: 5, duration: 0.2999999999999998 },
  ]);
  assert.equal(parseDuration('  Duration: 00:01:02.50, start'), 62.5);
});

test('evaluate flags loudness, long pause; clean edges pass', () => {
  const issues = evaluate({ duration: 5, loudness: parseLoudnorm(LOUD), silences: parseSilences(SIL, 5) });
  assert.deepEqual(issues.map((i) => i.check), ['loudness', 'unnatural-silence']);
});

test('evaluate flags clipped start and end', () => {
  const issues = evaluate({ duration: 3, loudness: { integratedLufs: -16, truePeak: -2, lra: 3 }, silences: [] });
  assert.deepEqual(issues.map((i) => i.check), ['clipped-start', 'clipped-end']);
});

test('ffmpeg integration: tone with no padding is clipped at both edges', { skip: !hasFfmpeg() && 'ffmpeg not installed' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'qc-'));
  const f = join(dir, 'tone.wav');
  const g = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=2', '-af', 'volume=0.2', f]);
  assert.equal(g.status, 0);
  const r = checkAudio(f);
  assert.ok(Math.abs(r.duration - 2) < 0.05);
  const checks = r.issues.map((i) => i.check);
  assert.ok(checks.includes('clipped-start'));
  assert.ok(checks.includes('clipped-end'));
  assert.ok(Number.isFinite(r.loudness.integratedLufs));
  const padded = join(dir, 'padded.wav');
  spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-af', 'adelay=200|200,apad=pad_dur=0.3', padded]);
  const p = checkAudio(padded);
  assert.ok(!p.issues.some((i) => i.check === 'clipped-start' || i.check === 'clipped-end'), JSON.stringify(p.issues));
});

test('whisper indicator: folds harakat, finds the mispronounced word with its timestamp', () => {
  assert.equal(foldWord('بِیت'), 'بیت');
  const heard = [
    { word: 'این', start: 0.1, end: 0.3 },
    { word: 'بیط', start: 0.3, end: 0.7 },
    { word: 'از', start: 0.7, end: 0.8 },
    { word: 'حافظ', start: 0.8, end: 1.2 },
  ];
  const r = compareTranscript('این بِیت از حافظ', heard);
  assert.equal(r.severity, 'indicator');
  assert.deepEqual(r.suspicious, [{ expected: 'بِیت', heard: 'بیط', start: 0.3, end: 0.7, kind: 'substitution' }]);
  assert.equal(r.matchRatio, 0.75);
});

test('whisper hook refuses without a transcriber (Phase 0)', async () => {
  await assert.rejects(runWhisperIndicator({ audioPath: 'x', expectedText: 'y' }), { name: 'NotImplementedError' });
});

test('gate: never publishes; regenerates confirmed errors at most twice', () => {
  const clean = decide({});
  assert.equal(clean.decision, 'human-review');
  assert.equal(clean.publishAllowed, false);
  assert.equal(clean.requiresHumanApproval, true);
  const clipped = [{ check: 'clipped-end', severity: 'confirmed' }];
  assert.equal(decide({ audioIssues: clipped, attempts: 0 }).decision, 'regenerate');
  assert.equal(decide({ audioIssues: clipped, attempts: MAX_REGENERATIONS - 1 }).decision, 'regenerate');
  assert.equal(decide({ audioIssues: clipped, attempts: MAX_REGENERATIONS }).decision, 'human-review');
  // loudness is post-processing, not a regeneration
  assert.equal(decide({ audioIssues: [{ check: 'loudness', severity: 'post-process' }] }).decision, 'human-review');
  // whisper alone never triggers regeneration
  assert.equal(decide({ whisper: { suspicious: [{ expected: 'بیت', heard: 'بیط' }] } }).decision, 'human-review');
  // text problems go back to the author
  assert.equal(decide({ normalizeFlags: [{ type: 'homograph-unmarked', word: 'نی' }], audioIssues: clipped }).decision, 'fix-text');
});

test('gate: sensitive words always reach the reviewer with timestamps', () => {
  const sensitive = sensitiveWordSet({ approvedLexicon: [{ word: 'بیت' }] });
  const g = decide({ words: [{ word: 'این', start: 0 }, { word: 'بِیت', start: 0.3, end: 0.7 }], sensitive });
  assert.deepEqual(g.review, [{ source: 'sensitive-word', word: 'بِیت', start: 0.3, end: 0.7 }]);
});

test('review sheet lists suspicious items with timestamps', () => {
  const g = decide({ whisper: { suspicious: [{ expected: 'بیت', heard: 'بیط', start: 62.5 }] } });
  const md = buildReviewMarkdown({ title: 'test', previewPath: 'build/preview.mp3', lines: [{ id: 'l1', gate: g }] });
  assert.match(md, /01:02\.50/);
  assert.match(md, /بیط/);
  assert.match(md, /build\/preview\.mp3/);
});

test('thresholds are sane', () => {
  assert.ok(DEFAULT_THRESHOLDS.maxTruePeak < 0);
});
