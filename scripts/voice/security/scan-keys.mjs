#!/usr/bin/env node
// Key-pattern scan over every tracked file. Exits 1 on a hit and prints file:line with the
// match redacted. Run locally or in CI (no secrets needed).
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

export const PATTERNS = [
  ['google-api-key', /AIza[0-9A-Za-z_-]{35}/],
  ['google-oauth-refresh', /\b1\/\/0[0-9A-Za-z_-]{30,}/],
  ['google-oauth-access', /\bya29\.[0-9A-Za-z_-]{20,}/],
  ['aws-access-key', /\bAKIA[0-9A-Z]{16}\b/],
  ['github-token', /\bgh[pousr]_[0-9A-Za-z]{36}\b/],
  ['github-pat', /\bgithub_pat_[0-9A-Za-z_]{40,}\b/],
  ['openai-key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/],
  ['elevenlabs-key', /\bsk_[a-f0-9]{40,}\b/],
  ['slack-token', /\bxox[abprs]-[0-9A-Za-z-]{10,}/],
  ['telegram-bot-token', /\b\d{8,10}:AA[0-9A-Za-z_-]{33}\b/],
  ['facebook-token', /\bEAA[A-Za-z0-9]{60,}/],
  ['private-key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ['cloudflare-token', /\b(?:CF|CLOUDFLARE)_API_TOKEN\s*[:=]\s*["']?[A-Za-z0-9_-]{40}\b/],
  ['hardcoded-secret', /\b(?:api[_-]?key|secret|password|access[_-]?token)\b["']?\s*[:=]\s*["'][A-Za-z0-9_./+=-]{20,}["']/i],
];

const SKIP = [/^bun\.lock$/, /\.(png|jpe?g|gif|webp|mp3|mp4|wav|flac|ico|woff2?|ttf|zip)$/i];

export function scanText(text, file = '') {
  const hits = [];
  text.split('\n').forEach((line, i) => {
    for (const [name, re] of PATTERNS) if (re.test(line)) hits.push({ file, line: i + 1, rule: name });
  });
  return hits;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const hits = [];
  for (const f of files) {
    if (SKIP.some((re) => re.test(f))) continue;
    let st;
    try {
      st = statSync(f);
    } catch {
      continue;
    }
    if (!st.isFile() || st.size > 5 << 20) continue;
    hits.push(...scanText(readFileSync(f, 'utf8'), f));
  }
  for (const h of hits) console.log(`::error file=${h.file},line=${h.line}::possible ${h.rule} (value not shown)`);
  console.log(`scan-keys: ${files.length} tracked files, ${hits.length} hit(s)`);
  process.exit(hits.length ? 1 : 0);
}
