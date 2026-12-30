import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateGuard, parseNameStatus, APPROVAL_LABEL } from './voices-guard.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

test('modifying voices.json without the label fails', () => {
  const r = evaluateGuard([{ status: 'M', path: 'content/voice/voices.json' }], []);
  assert.equal(r.ok, false);
  assert.deepEqual(r.blocked, ['content/voice/voices.json']);
});

test('with the label it passes', () => {
  assert.equal(evaluateGuard([{ status: 'M', path: 'content/voice/voices.json' }], [APPROVAL_LABEL]).ok, true);
});

test('deleting, renaming away, approved lexicon, references and caps are guarded', () => {
  const r = evaluateGuard(
    [
      { status: 'D', path: 'content/voice/lexicon/approved.json' },
      { status: 'R', oldPath: 'content/voice/voices.json', path: 'tmp/v.json' },
      { status: 'M', path: 'content/voice/references/simin.mp3' },
      { status: 'M', path: 'content/voice/usage-caps.json' },
      { status: 'M', path: 'content/voice/lexicon/suspected.json' },
      { status: 'M', path: 'scripts/voice/normalize/index.mjs' },
    ],
    [],
  );
  assert.equal(r.blocked.length, 4);
});

test('first introduction is allowed and reported', () => {
  const r = evaluateGuard([{ status: 'A', path: 'content/voice/voices.json' }], []);
  assert.equal(r.ok, true);
  assert.deepEqual(r.introduced, ['content/voice/voices.json']);
});

test('parseNameStatus', () => {
  assert.deepEqual(parseNameStatus('M\ta.json\nR100\told.json\tnew.json\n'), [
    { status: 'M', path: 'a.json' },
    { status: 'R', oldPath: 'old.json', path: 'new.json' },
  ]);
});

test('voices.json: every character pending, no edge voice of record, legacy kept', () => {
  const v = JSON.parse(readFileSync(join(ROOT, 'content/voice/voices.json'), 'utf8'));
  const chars = Object.entries(v.characters);
  assert.equal(chars.length, 5);
  for (const [id, c] of chars) {
    for (const k of ['engine', 'model', 'modelVersion', 'voiceId', 'rate', 'tone', 'referenceSample', 'approvedBy', 'approvedAt']) assert.ok(k in c, `${id}.${k}`);
    assert.equal(c.status, 'pending-trial');
    assert.ok(!String(c.engine ?? '').startsWith('edge'));
    assert.equal(c.legacy.status, 'rejected');
  }
});

test('CODEOWNERS covers the voice of record', () => {
  const co = readFileSync(join(ROOT, '.github/CODEOWNERS'), 'utf8');
  assert.match(co, /\/content\/voice\/voices\.json\s+@kavenasri44-tech/);
  assert.match(co, /\/content\/voice\/lexicon\/approved\.json\s+@kavenasri44-tech/);
});
