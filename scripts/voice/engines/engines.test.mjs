import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getEngine, listEngines, assertAllowed, synthesizeWithPolicy, registerEngine, createOpenSourceEngine, defineEngine, EnginePolicyError, NotImplementedError } from './index.mjs';
import { readKey, ENV_KEY } from './elevenlabs.mjs';
import { QuotaExceededError } from '../usage/index.mjs';

test('engines follow the interface and priority: open-source → paid → preview', () => {
  registerEngine(createOpenSourceEngine('candidate'));
  assert.deepEqual(listEngines().map((e) => e.tier), ['open-source', 'paid', 'preview']);
  assert.throws(() => defineEngine({ id: 'x' }), TypeError);
});

test('edge is preview-only', () => {
  const edge = getEngine('edge');
  assert.ok(assertAllowed(edge, 'preview'));
  for (const p of ['trial', 'qc', 'render']) assert.throws(() => assertAllowed(edge, p), EnginePolicyError);
});

test('elevenlabs reads its key from env only and never without one', async () => {
  assert.throws(() => readKey({}), EnginePolicyError);
  assert.equal(readKey({ [ENV_KEY]: ' abc ' }), 'abc');
  const el = getEngine('elevenlabs');
  await assert.rejects(el.synthesize({ text: 'سلام', voice: { voiceId: 'v', model: 'm' }, env: {} }), EnginePolicyError);
  await assert.rejects(el.synthesize({ text: 'سلام', voice: { voiceId: 'v', model: 'm' }, env: { [ENV_KEY]: 'fake' } }), NotImplementedError);
});

test('elevenlabs source contains no key literal', () => {
  const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'elevenlabs.mjs'), 'utf8');
  assert.ok(!/sk_[a-f0-9]{20,}/.test(src));
  assert.ok(/process\.env/.test(src));
});

test('paid engine is blocked by a 0 cap before any call; failures are logged without text', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'voice-'));
  const logPath = join(dir, 'usage.jsonl');
  const caps = { elevenlabs: { unit: 'credits', monthlyCap: 0, perRunCap: 0 } };
  await assert.rejects(
    synthesizeWithPolicy('elevenlabs', { text: 'سلام', purpose: 'trial', voice: { voiceId: 'v', model: 'm' } }, { caps, records: [], logPath }),
    QuotaExceededError,
  );
  assert.deepEqual(readdirSync(dir), []); // nothing called, nothing logged
  await assert.rejects(
    synthesizeWithPolicy('open-source:candidate', { text: 'سلام', purpose: 'trial' }, { logPath }),
    NotImplementedError,
  );
  const rec = JSON.parse(readFileSync(logPath, 'utf8').trim());
  assert.equal(rec.engine, 'open-source:candidate');
  assert.equal(rec.ok, false);
  assert.ok(!JSON.stringify(rec).includes('سلام'));
});
