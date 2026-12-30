import { FA_WORD_RE } from './chars.mjs';

// Homographs: words with more than one reading. They are NEVER put in the lexicon as a single
// replacement (see the nava-persian-voice-gate rule): the author marks the reading inline
// (e.g. «رَو», «بِه», «نِی») and this module flags any occurrence left unmarked.
//
// `flagUnmarked: false` = the bare spelling has a safe default reading (e.g. «به» = be, the preposition),
// so a bare occurrence is not flagged; only the marked alternative is written with harakat.

export const HOMOGRAPHS = Object.freeze([
  { word: 'رو', readings: [{ mark: 'رو', reading: 'ru', meaning: 'روی / چهره / را (گفتاری)' }, { mark: 'رَو', reading: 'raw', meaning: 'برو (امر، ادبی)' }], flagUnmarked: true },
  { word: 'به', readings: [{ mark: 'به', reading: 'be', meaning: 'حرف اضافه' }, { mark: 'بِه', reading: 'beh', meaning: 'میوهٔ به / بهتر' }], flagUnmarked: false },
  { word: 'نی', readings: [{ mark: 'نِی', reading: 'ney', meaning: 'ساز نی / نیزار' }, { mark: 'نی', reading: 'ni', meaning: 'نه (کهن)' }], flagUnmarked: true },
  { word: 'شل', readings: [{ mark: 'شُل', reading: 'shol', meaning: 'سست، نه سفت' }, { mark: 'شَل', reading: 'shal', meaning: 'لنگ' }], flagUnmarked: true },
  { word: 'کرم', readings: [{ mark: 'کَرَم', reading: 'karam', meaning: 'بخشندگی' }, { mark: 'کِرم', reading: 'kerm', meaning: 'جانور' }, { mark: 'کِرِم', reading: 'kerem', meaning: 'پماد / رنگ' }], flagUnmarked: true },
  { word: 'گل', readings: [{ mark: 'گُل', reading: 'gol', meaning: 'گل گیاه' }, { mark: 'گِل', reading: 'gel', meaning: 'خاک و آب' }], flagUnmarked: true },
  { word: 'مرد', readings: [{ mark: 'مَرد', reading: 'mard', meaning: 'انسان مذکر' }, { mark: 'مُرد', reading: 'mord', meaning: 'درگذشت' }], flagUnmarked: true },
  { word: 'مهر', readings: [{ mark: 'مِهر', reading: 'mehr', meaning: 'محبت / ماه مهر' }, { mark: 'مُهر', reading: 'mohr', meaning: 'نشان، مهر و موم' }], flagUnmarked: true },
  { word: 'شکر', readings: [{ mark: 'شِکَر', reading: 'shekar', meaning: 'قند' }, { mark: 'شُکر', reading: 'shokr', meaning: 'سپاس' }], flagUnmarked: true },
  { word: 'دم', readings: [{ mark: 'دَم', reading: 'dam', meaning: 'نفس / لحظه' }, { mark: 'دُم', reading: 'dom', meaning: 'دنباله' }], flagUnmarked: true },
  { word: 'سر', readings: [{ mark: 'سَر', reading: 'sar', meaning: 'بخش بالای بدن' }, { mark: 'سِرّ', reading: 'serr', meaning: 'راز' }], flagUnmarked: false },
  { word: 'کشتی', readings: [{ mark: 'کَشتی', reading: 'kashti', meaning: 'شناور' }, { mark: 'کُشتی', reading: 'koshti', meaning: 'ورزش' }], flagUnmarked: true },
  { word: 'ملک', readings: [{ mark: 'مُلک', reading: 'molk', meaning: 'سرزمین' }, { mark: 'مَلِک', reading: 'malek', meaning: 'پادشاه' }, { mark: 'مَلَک', reading: 'malak', meaning: 'فرشته' }, { mark: 'مِلک', reading: 'melk', meaning: 'دارایی' }], flagUnmarked: true },
  { word: 'خرد', readings: [{ mark: 'خِرَد', reading: 'kherad', meaning: 'عقل' }, { mark: 'خُرد', reading: 'khord', meaning: 'کوچک / شکسته' }], flagUnmarked: true },
  { word: 'بم', readings: [{ mark: 'بَم', reading: 'bam', meaning: 'صدای پایین / شهر بم' }], flagUnmarked: false },
]);

const MARKS = /[\u064B-\u065F\u0670]/;
const WORD = FA_WORD_RE;

/** Return every bare (unmarked) homograph occurrence that needs a reading decision. */
export function findUnmarkedHomographs(text) {
  const out = [];
  const byWord = new Map(HOMOGRAPHS.filter((h) => h.flagUnmarked).map((h) => [h.word, h]));
  for (const m of String(text).matchAll(WORD)) {
    const token = m[0];
    if (MARKS.test(token)) continue; // the author already marked a reading
    const h = byWord.get(token);
    if (h) out.push({ word: token, index: m.index, candidates: h.readings.map((r) => r.mark) });
  }
  return out;
}
