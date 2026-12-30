import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LEXICON_DIR, loadLexiconFiles, validateFile, validateEntry, createLexicon, loadLexicon } from './index.mjs';
import { LEGACY } from './migrate-legacy.mjs';

const ROOT = join(LEXICON_DIR, '..', '..', '..');

test('lexicon files are valid', () => {
  const files = loadLexiconFiles();
  for (const [status, obj] of Object.entries(files)) assert.deepEqual(validateFile(obj, status), [], status);
});

test('approved lexicon holds exactly the readings Kave confirmed', () => {
  const ap = loadLexiconFiles()['approved-by-kave'].entries;
  assert.deepEqual(
    ap.map((e) => [e.word, e.reading, e.romanization]).sort(),
    [['بیت', 'بِیت', 'beyt'], ['شل', 'شُل', 'shol'], ['گلو', 'گَلو', 'galu']].sort(),
  );
  for (const e of ap) {
    assert.equal(e.harakatOnly, true);
    assert.ok(e.audioSample === null || e.audioSample === `content/voice/lexicon/audio/${e.slug}.mp3`);
  }
});

test('every legacy word is migrated as suspected (or already approved); legacy files kept', () => {
  const files = loadLexiconFiles();
  const known = new Set([...files['approved-by-kave'].entries, ...files.suspected.entries].map((e) => e.word));
  for (const rel of LEGACY) {
    const words = JSON.parse(readFileSync(join(ROOT, rel), 'utf8')).words;
    for (const w of Object.keys(words)) assert.ok(known.has(w), `${rel}: ${w} not migrated`);
  }
  assert.ok(files.suspected.entries.every((e) => e.status === 'suspected'));
});

test('validator rejects bad entries', () => {
  assert.ok(validateEntry({ slug: 'X', word: 'a', reading: 'b', status: 'approved-by-kave' }).length >= 3);
  assert.ok(validateEntry({ slug: 'ok', word: 'شل', reading: 'شُل', status: 'nope' }).some((e) => e.startsWith('status')));
  assert.ok(validateEntry({ slug: 'ok', word: 'شل', reading: 'شول', status: 'suspected', harakatOnly: true }).some((e) => e.startsWith('harakatOnly')));
  assert.ok(validateEntry({ slug: 'ok', word: 'شل', reading: 'شُل', status: 'suspected', audioSample: 'x.mp3' }).some((e) => e.startsWith('audioSample')));
});

test('apply: whole words, longest key first, no re-matching inside readings', () => {
  const lx = createLexicon(
    [
      { slug: 'a', word: 'مست', reading: 'مَست', status: 'approved-by-kave' },
      { slug: 'b', word: 'مست و هشیار', reading: 'مَست و هُشیار', status: 'approved-by-kave' },
      { slug: 'c', word: 'مستی', reading: 'مَستی', status: 'suspected' },
    ],
  );
  assert.equal(lx.apply('مست و هشیار و مستی و مست').text, 'مَست و هُشیار و مستی و مَست');
});

test('apply in poems skips readings that change letters', () => {
  const lx = createLexicon([{ slug: 'k', word: 'کآرام', reading: 'که آرام', status: 'approved-by-kave' }]);
  const r = lx.apply('دل کآرام', { harakatOnly: true });
  assert.equal(r.text, 'دل کآرام');
  assert.equal(r.skipped.length, 1);
});

test('suspected and rejected entries are not applied by default', () => {
  const lx = loadLexicon();
  assert.equal(lx.apply('حافظ').text, 'حافظ'); // suspected legacy entry
  assert.ok(lx.entries.every((e) => e.status === 'approved-by-kave'));
});
