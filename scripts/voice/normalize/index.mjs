// Text normalization for the narrator ("speaker text").
//
// Contract (docs/voice-architecture.md §3):
//   - Input is the original text: what subtitles, captions and transcripts show. It is never modified.
//   - Output `speaker` is a separate string sent only to the voice engine.
//   - Poems (kind: "poem") keep their letters: only harakat-only readings may be added; anything else is flagged.
//   - Homographs are never guessed: an unmarked homograph is flagged for the author/reviewer.

import {
  toAsciiDigits,
  integerToWords,
  ordinalWords,
  ordinalMinWords,
  digitsOneByOne,
  decimalToWords,
} from './numbers.mjs';
import { findUnmarkedHomographs } from './homographs.mjs';
import { FA_WORD as FA_LETTER } from './chars.mjs';

export * from './numbers.mjs';

const D = '[0-9۰-۹٠-٩]';

export const SOLAR_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
export const GREGORIAN_MONTHS = ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'];

/** Harakat and other marks that change reading but not letters. */
const MARKS = /[\u064B-\u065F\u0670\u0640]/g;

/** Letters only: drop harakat, tatweel, ZWNJ and spaces. Used for the poem invariant. */
export function lettersOf(s) {
  return String(s).replace(MARKS, '').replace(/[\u200C\s]/g, '');
}

function solarMonthDays(m) {
  return m <= 6 ? 31 : m <= 11 ? 30 : 30; // Esfand has 30 days in leap years; accept 30.
}

function rule(state, name, re, fn) {
  state.speaker = state.speaker.replace(re, (...args) => {
    const match = args[0];
    const out = fn(...args);
    if (out == null || out === match) return match;
    state.changes.push({ rule: name, from: match, to: out });
    return out;
  });
}

function readNumberToken(raw, state) {
  const ascii = toAsciiDigits(raw).replace(/[٬,]/g, '');
  const [intPart, frac] = ascii.split(/[٫.]/);
  if (frac !== undefined) return decimalToWords(intPart, frac);
  if (intPart.length > 1 && intPart.startsWith('0')) return digitsOneByOne(intPart);
  if (intPart.length > 15) {
    state.flags.push({ type: 'long-number', text: raw, note: 'read digit by digit; check it is a code, not an amount' });
    return digitsOneByOne(intPart);
  }
  return integerToWords(intPart);
}

/**
 * Normalize one segment.
 * @param {string|{text:string, kind?:'prose'|'poem'|'quote'}} input
 * @param {{lexicon?: {apply:(text:string, opts:object)=>{text:string, applied:object[]}}}} [opts]
 * @returns {Readonly<{original:string, speaker:string, kind:string, changes:object[], flags:object[]}>}
 */
export function normalize(input, opts = {}) {
  const seg = typeof input === 'string' ? { text: input } : input;
  if (typeof seg?.text !== 'string') throw new TypeError('normalize: text must be a string');
  const original = seg.text;
  const kind = seg.kind ?? 'prose';
  const state = { speaker: original, changes: [], flags: [] };

  // 1. Characters and punctuation (speaker only).
  rule(state, 'arabic-yeh-kaf', /[يك]/g, (c) => (c === 'ي' ? 'ی' : 'ک'));
  rule(state, 'tatweel', /\u0640+/g, () => '');
  rule(state, 'ellipsis', /\.{3,}/g, () => '…');
  rule(state, 'spaces', /[ \t\u00A0]{2,}/g, () => ' ');

  // 2. Dates: YYYY/MM/DD. 13xx–14xx is Solar Hijri, 19xx–20xx Gregorian.
  rule(
    state,
    'date',
    new RegExp(`(?<!${D}|/)(${D}{4})[/\\-](${D}{1,2})[/\\-](${D}{1,2})(?!${D}|/)`, 'g'),
    (m, y, mo, d) => {
      const Y = Number(toAsciiDigits(y));
      const M = Number(toAsciiDigits(mo));
      const Dd = Number(toAsciiDigits(d));
      let months = null;
      if (Y >= 1300 && Y <= 1499 && M >= 1 && M <= 12 && Dd >= 1 && Dd <= solarMonthDays(M)) months = SOLAR_MONTHS;
      else if (Y >= 1900 && Y <= 2099 && M >= 1 && M <= 12 && Dd >= 1 && Dd <= 31) months = GREGORIAN_MONTHS;
      if (!months) {
        state.flags.push({ type: 'invalid-date', text: m });
        return null;
      }
      const monthName = months === SOLAR_MONTHS ? months[M - 1] + '\u200Cماه' : months[M - 1];
      return `${ordinalWords(Dd)} ${monthName} ${integerToWords(Y)}`;
    },
  );

  // 3. Times: HH:MM (24h). ۲۱:۳۰ → بیست و یک و سی دقیقه.
  rule(state, 'time', new RegExp(`(?<!${D})(${D}{1,2}):(${D}{2})(?!${D})`, 'g'), (m, h, mi) => {
    const H = Number(toAsciiDigits(h));
    const MI = Number(toAsciiDigits(mi));
    if (H > 24 || MI > 59) {
      state.flags.push({ type: 'invalid-time', text: m });
      return null;
    }
    return MI ? `${integerToWords(H)} و ${integerToWords(MI)} دقیقه` : integerToWords(H);
  });

  // 4. Percent.
  rule(state, 'percent', new RegExp(`(${D}+(?:[٫.]${D}+)?)\\s?[٪%]`, 'g'), (m, n) => readNumberToken(n, state) + ' درصد');

  // 5. Ordinal suffixes written after digits: ۳ام، ۲۰مین، ۳امین.
  rule(state, 'ordinal', new RegExp(`(?<!${D})(${D}+)\\u200C?(امین|مین|ام)(?!${FA_LETTER})`, 'g'), (m, n, suf) => {
    const v = Number(toAsciiDigits(n));
    return suf === 'ام' ? ordinalWords(v) : ordinalMinWords(v);
  });

  // 6. Plain numbers, with ٬ or , thousands groups and ٫ or . decimals.
  rule(
    state,
    'number',
    new RegExp(`(?<!${D})(${D}{1,3}(?:[٬,]${D}{3})+|${D}+)(?:[٫.](${D}+))?(?!${D})`, 'g'),
    (m) => readNumberToken(m, state),
  );

  if (kind === 'poem' && state.changes.some((c) => ['date', 'time', 'percent', 'ordinal', 'number'].includes(c.rule))) {
    state.flags.push({ type: 'digits-in-poem', note: 'poem contains digits; reviewer must confirm the reading' });
  }

  // 7. Approved pronunciation lexicon (speaker only).
  if (opts.lexicon) {
    const res = opts.lexicon.apply(state.speaker, { harakatOnly: kind === 'poem' });
    for (const a of res.applied) state.changes.push({ rule: 'lexicon', from: a.word, to: a.reading, status: a.status });
    for (const s of res.skipped ?? []) state.flags.push({ type: 'lexicon-skipped-in-poem', text: s.word, note: 'reading changes letters; not applied inside a poem' });
    state.speaker = res.text;
  }

  // 8. Homographs without a written mark.
  for (const h of findUnmarkedHomographs(state.speaker)) state.flags.push({ type: 'homograph-unmarked', ...h });

  // Poem invariant: letters are exactly the original's.
  if (kind === 'poem' && lettersOf(state.speaker) !== lettersOf(original.replace(/[يك]/g, (c) => (c === 'ي' ? 'ی' : 'ک')))) {
    state.flags.push({ type: 'poem-letters-changed', note: 'speaker text of a poem changed letters, not just marks' });
  }

  return Object.freeze({
    original,
    speaker: state.speaker.trim(),
    kind,
    changes: Object.freeze(state.changes),
    flags: Object.freeze(state.flags),
  });
}

/** Normalize a whole script. Returns a new array; the input array and its objects are untouched. */
export function normalizeScript(segments, opts = {}) {
  return segments.map((s) => normalize(s, opts));
}
