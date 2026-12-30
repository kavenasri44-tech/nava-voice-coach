import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, normalizeScript, integerToWords, ordinalWords, ordinalMinWords, lettersOf, toAsciiDigits } from './index.mjs';
import { findUnmarkedHomographs } from './homographs.mjs';
import { loadLexicon } from '../lexicon/index.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const suite = JSON.parse(readFileSync(join(ROOT, 'content/voice/testsuite/items.json'), 'utf8'));
const approved = loadLexicon();

test('integer words', () => {
  const cases = [
    [0, 'صفر'], [7, 'هفت'], [13, 'سیزده'], [20, 'بیست'], [21, 'بیست و یک'], [100, 'صد'], [105, 'صد و پنج'],
    [999, 'نهصد و نود و نه'], [1000, 'هزار'], [1001, 'هزار و یک'], [1405, 'هزار و چهارصد و پنج'], [2500, 'دو هزار و پانصد'],
    [12000, 'دوازده هزار'], [1000000, 'یک میلیون'], [1200000, 'یک میلیون و دویست هزار'], [2000000000, 'دو میلیارد'],
  ];
  for (const [n, w] of cases) assert.equal(integerToWords(n), w, String(n));
});

test('ordinals', () => {
  assert.equal(ordinalWords(1), 'یکم');
  assert.equal(ordinalWords(3), 'سوم');
  assert.equal(ordinalWords(9), 'نهم');
  assert.equal(ordinalWords(23), 'بیست و سوم');
  assert.equal(ordinalWords(30), 'سی\u200Cام');
  assert.equal(ordinalMinWords(12), 'دوازدهمین');
});

test('digits of every script are read', () => {
  assert.equal(toAsciiDigits('۱۲۳٤٥٦'), '123456');
  assert.equal(normalize('۵ و ٥ و 5').speaker, 'پنج و پنج و پنج');
});

test('Solar Hijri dates', () => {
  assert.equal(normalize('۱۴۰۵/۱۰/۹').speaker, 'نهم دی\u200Cماه هزار و چهارصد و پنج');
  assert.equal(normalize('۱۴۰۵-۰۷-۳۰').speaker, 'سی\u200Cام مهر\u200Cماه هزار و چهارصد و پنج');
  const bad = normalize('۱۴۰۵/۱۳/۰۱');
  assert.ok(bad.flags.some((f) => f.type === 'invalid-date'));
});

test('times', () => {
  assert.equal(normalize('ساعت ۲۱:۳۰').speaker, 'ساعت بیست و یک و سی دقیقه');
  assert.equal(normalize('ساعت ۰۸:۰۰').speaker, 'ساعت هشت');
  assert.ok(normalize('۲۵:۹۰').flags.some((f) => f.type === 'invalid-time'));
});

test('money, percent, decimals, codes', () => {
  assert.equal(normalize('۲٬۵۰۰ تومان').speaker, 'دو هزار و پانصد تومان');
  assert.equal(normalize('2,500 تومان').speaker, 'دو هزار و پانصد تومان');
  assert.equal(normalize('۱۵٪').speaker, 'پانزده درصد');
  assert.equal(normalize('۳٫۰۵').speaker, 'سه ممیز صفر پنج');
  assert.equal(normalize('۰۹۱۲').speaker, 'صفر نه یک دو');
});

test('punctuation normalization only touches the speaker text', () => {
  const r = normalize('كتاب  عربي...');
  assert.equal(r.speaker, 'کتاب عربی…');
  assert.equal(r.original, 'كتاب  عربي...');
});

test('INVARIANT: original text is returned unchanged and inputs are not mutated', () => {
  for (const item of suite.items) {
    const seg = Object.freeze({ text: item.text, kind: item.kind ?? 'prose' });
    const r = normalize(seg, { lexicon: approved });
    assert.equal(r.original, item.text, item.id);
    assert.ok(Object.isFrozen(r));
  }
  const script = [{ text: 'ساعت ۲۱:۳۰' }, { text: 'غزل ۱', kind: 'poem' }];
  const snapshot = JSON.stringify(script);
  normalizeScript(script, { lexicon: approved });
  assert.equal(JSON.stringify(script), snapshot);
});

test('INVARIANT: poems keep their letters (only harakat may be added)', () => {
  for (const item of suite.items.filter((i) => i.kind === 'poem')) {
    const r = normalize({ text: item.text, kind: 'poem' }, { lexicon: approved });
    assert.equal(lettersOf(r.speaker), lettersOf(item.text), item.id);
    assert.ok(!r.flags.some((f) => f.type === 'poem-letters-changed'), item.id);
    assert.equal(lettersOf(item.expectedSpeakerText), lettersOf(item.text), `${item.id} expected text changes letters`);
  }
});

test('test suite: numbers/dates/times match expectedSpeakerText exactly', () => {
  const items = suite.items.filter((i) => i.category === 'numbers-dates-times');
  assert.ok(items.length >= 10);
  for (const item of items) assert.equal(normalize(item.text).speaker, item.expectedSpeakerText, item.id);
});

test('test suite: homograph flags', () => {
  for (const item of suite.items.filter((i) => i.category === 'homographs')) {
    const r = normalize(item.text, { lexicon: approved });
    const flagged = r.flags.filter((f) => f.type === 'homograph-unmarked').map((f) => f.word);
    assert.deepEqual(flagged, item.expectFlags, item.id);
  }
});

test('homographs: marked words are never flagged, unmarked ones are', () => {
  assert.deepEqual(findUnmarkedHomographs('بشنو این نِی'), []);
  assert.deepEqual(findUnmarkedHomographs('بشنو این نی،').map((h) => h.word), ['نی']);
  assert.deepEqual(findUnmarkedHomographs('به خانه رفت'), []); // «به» has a safe default
});

test('approved lexicon is applied to speaker text only', () => {
  const r = normalize('این بیت را بخوانید و گلو را شل کنید.', { lexicon: approved });
  assert.equal(r.speaker, 'این بِیت را بخوانید و گَلو را شُل کنید.');
  assert.equal(r.original, 'این بیت را بخوانید و گلو را شل کنید.');
  // a reading the author already marked is kept
  assert.equal(normalize('پای اسب شَل شد.', { lexicon: approved }).speaker, 'پای اسب شَل شد.');
});
