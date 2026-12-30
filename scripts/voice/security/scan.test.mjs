import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanText } from './scan-keys.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

// Fake keys are assembled at runtime so this file never matches the scanner itself.
const FAKE = {
  google: 'AI' + 'za' + 'S'.repeat(35),
  eleven: 's' + 'k_' + 'a'.repeat(48),
  github: 'gh' + 'p_' + 'A'.repeat(36),
  pem: '-----BEGIN ' + 'PRIVATE KEY-----',
};

test('scanner catches common key shapes', () => {
  for (const [name, v] of Object.entries(FAKE)) assert.equal(scanText(`const x = "${v}";`).length > 0, true, name);
  assert.equal(scanText('const k = process.env.ELEVENLABS_API_KEY;').length, 0);
});

test('workflows: no pull_request_target, top-level read-only permissions, secrets never on pull_request', () => {
  const dir = join(ROOT, '.github/workflows');
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.yml'))) {
    const y = readFileSync(join(dir, f), 'utf8');
    assert.ok(!/pull_request_target/.test(y), `${f}: pull_request_target`);
    assert.match(y, /^permissions:\n\s+contents: read\s*$/m, `${f}: top-level permissions must be contents: read`);
    if (/^\s*pull_request:/m.test(y)) assert.ok(!/secrets\./.test(y), `${f}: secrets on a pull_request workflow`);
    for (const m of y.matchAll(/uses:\s*([^\s#]+)/g)) assert.match(m[1], /@(v\d+|[0-9a-f]{40})$/, `${f}: ${m[1]} not pinned`);
  }
});
