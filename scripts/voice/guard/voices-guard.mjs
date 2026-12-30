#!/usr/bin/env node
// CI guard: the voice of record may change only with Kave's approval.
// Fails when a guarded file that already exists on the base branch is modified, renamed or deleted
// and the PR does not carry the label `voice-change-approved`. Introducing a guarded file for the
// first time (status A) is allowed and reported, so Phase 0 can create them; every later change is guarded.
//
// Env (set by .github/workflows/voice-tests.yml, no secrets): BASE_SHA, HEAD_SHA, PR_LABELS (JSON array of names)
import { execFileSync } from 'node:child_process';

export const APPROVAL_LABEL = 'voice-change-approved';
export const GUARDED = [
  /^content\/voice\/voices\.json$/,
  /^content\/voice\/voices\.schema\.json$/,
  /^content\/voice\/references\//,
  /^content\/voice\/lexicon\/approved\.json$/,
  /^content\/voice\/lexicon\/rejected\.json$/,
  /^content\/voice\/lexicon\/audio\/.+\.(mp3|wav|flac)$/,
  /^content\/voice\/usage-caps\.json$/,
  /^\.github\/CODEOWNERS$/,
];

/** changes: [{status:'A'|'M'|'D'|'R..', path, oldPath?}] → { ok, blocked, introduced } */
export function evaluateGuard(changes, labels) {
  const approved = labels.includes(APPROVAL_LABEL);
  const isGuarded = (p) => p && GUARDED.some((re) => re.test(p));
  const blocked = [];
  const introduced = [];
  for (const c of changes) {
    const hit = isGuarded(c.path) || isGuarded(c.oldPath);
    if (!hit) continue;
    if (c.status === 'A') introduced.push(c.path);
    else blocked.push(c.oldPath && c.oldPath !== c.path ? `${c.oldPath} → ${c.path}` : c.path);
  }
  return { ok: approved || blocked.length === 0, approved, blocked, introduced };
}

export function parseNameStatus(out) {
  return out
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      const [status, a, b] = l.split('\t');
      return status.startsWith('R') || status.startsWith('C') ? { status: status[0], oldPath: a, path: b } : { status: status[0], path: a };
    });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { BASE_SHA, HEAD_SHA } = process.env;
  if (!BASE_SHA || !HEAD_SHA) {
    console.error('BASE_SHA and HEAD_SHA required');
    process.exit(2);
  }
  const labels = JSON.parse(process.env.PR_LABELS || '[]');
  const out = execFileSync('git', ['diff', '--name-status', '-M', `${BASE_SHA}...${HEAD_SHA}`], { encoding: 'utf8' });
  const r = evaluateGuard(parseNameStatus(out), labels);
  for (const p of r.introduced) console.log(`introduced (first version, reviewed at merge): ${p}`);
  if (r.blocked.length && r.approved) console.log(`voice change approved by label ${APPROVAL_LABEL}: ${r.blocked.join(', ')}`);
  if (!r.ok) {
    console.log(`::error::Voice-of-record files changed without the "${APPROVAL_LABEL}" label (Kave's approval): ${r.blocked.join(', ')}`);
    process.exit(1);
  }
  console.log('voices-guard: ok');
}
