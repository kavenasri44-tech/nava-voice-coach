// Whisper round-trip: an INDICATOR only. A mismatch never fails a render by itself and never
// approves one either; it points the human reviewer at a timestamp (docs §7).
// The transcriber is injected: Phase 1 wires faster-whisper (see PR #51 tts-check gate).
import { NotImplementedError } from '../engines/interface.mjs';
import { FA_WORD_RE } from '../normalize/chars.mjs';

/** Compare-form of a word: no harakat, unified ی/ک, no ZWNJ, no tatweel. */
export function foldWord(w) {
  return String(w)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\u200C/g, '');
}

export function tokenize(text) {
  return [...String(text).matchAll(FA_WORD_RE)].map((m) => m[0]);
}

/**
 * Align expected words with heard words (LCS) and list the mismatches.
 * heard: [{ word, start, end }] word timestamps from the transcriber.
 */
export function compareTranscript(expectedText, heard) {
  const exp = tokenize(expectedText);
  const a = exp.map(foldWord);
  const b = heard.map((h) => foldWord(h.word));
  const n = a.length;
  const m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const suspicious = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      i++;
      j++;
    } else if (i < n && j < m && L[i + 1][j + 1] === L[i][j]) {
      suspicious.push({ expected: exp[i], heard: heard[j].word, start: heard[j].start, end: heard[j].end, kind: 'substitution' });
      i++;
      j++;
    } else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) {
      const near = heard[Math.min(j, m - 1)];
      suspicious.push({ expected: exp[i], heard: null, start: near?.start ?? null, end: near?.end ?? null, kind: 'missing' });
      i++;
    } else {
      suspicious.push({ expected: null, heard: heard[j].word, start: heard[j].start, end: heard[j].end, kind: 'extra' });
      j++;
    }
  }
  const matched = n ? (n - suspicious.filter((s) => s.kind !== 'extra').length) / n : 1;
  return { severity: 'indicator', matchRatio: Number(matched.toFixed(3)), suspicious };
}

export async function runWhisperIndicator({ audioPath, expectedText, transcribe }) {
  if (typeof transcribe !== 'function') throw new NotImplementedError('whisper transcriber not wired in Phase 0');
  const heard = await transcribe(audioPath);
  return compareTranscript(expectedText, heard);
}
