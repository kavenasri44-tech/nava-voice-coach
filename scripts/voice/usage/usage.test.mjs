import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appendUsage, readUsage, summarize, assertWithinCap, makeRecord, readCaps, QuotaExceededError } from './index.mjs';

test('append + read + summarize per engine and month', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'usage-')), 'log.jsonl');
  appendUsage({ engine: 'elevenlabs', purpose: 'trial', chars: 100, credits: 100 }, { path, now: new Date('2027-01-02T10:00:00Z') });
  appendUsage({ engine: 'elevenlabs', purpose: 'trial', chars: 50, credits: 50, ok: false, error: 'HTTP 429' }, { path, now: new Date('2027-01-03T10:00:00Z') });
  appendUsage({ engine: 'edge', purpose: 'preview', chars: 30 }, { path, now: new Date('2026-12-30T10:00:00Z') });
  const recs = readUsage(path);
  assert.equal(recs.length, 3);
  assert.deepEqual(summarize(recs, '2027-01').elevenlabs, { calls: 2, failures: 1, chars: 150, seconds: 0, credits: 150 });
  assert.equal(summarize(recs, '2027-01').edge, undefined);
});

test('ledger refuses fields that could hold secrets or text', () => {
  assert.throws(() => makeRecord({ engine: 'x', purpose: 'trial', apiKey: 'k' }), TypeError);
  assert.throws(() => makeRecord({ engine: 'x', purpose: 'trial', text: 'سلام' }), TypeError);
  assert.throws(() => makeRecord({ engine: 'x', purpose: 'publish' }), TypeError);
});

test('caps: monthly, per-run, zero blocks, missing cap refuses', () => {
  const caps = { elevenlabs: { unit: 'credits', monthlyCap: 1000, perRunCap: 300 } };
  const now = new Date('2027-01-10T00:00:00Z');
  const records = [{ ts: '2027-01-05T00:00:00Z', engine: 'elevenlabs', credits: 800, ok: true }];
  assert.ok(assertWithinCap('elevenlabs', 200, { caps, records, now }));
  assert.throws(() => assertWithinCap('elevenlabs', 250, { caps, records, now }), QuotaExceededError);
  assert.throws(() => assertWithinCap('elevenlabs', 301, { caps, records: [], now }), QuotaExceededError);
  assert.throws(() => assertWithinCap('unknown', 1, { caps }), QuotaExceededError);
  assert.throws(() => assertWithinCap('elevenlabs', 1, { caps: readCaps() }), QuotaExceededError); // repo cap is 0 in Phase 0
});

test('repo ledger file is valid JSONL', () => {
  assert.ok(Array.isArray(readUsage()));
});
