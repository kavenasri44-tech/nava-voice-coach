// Cost / API usage / quota ledger, one JSON line per engine call.
// File: content/voice/usage-log.jsonl (append-only). Caps: content/voice/usage-caps.json.
// Never log text content, keys or tokens: only counts, ids and file paths.

import { appendFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const DEFAULT_LOG = join(ROOT, 'content', 'voice', 'usage-log.jsonl');
export const DEFAULT_CAPS = join(ROOT, 'content', 'voice', 'usage-caps.json');

const REQUIRED = ['engine', 'purpose'];
const PURPOSES = ['preview', 'trial', 'qc', 'render'];
const FORBIDDEN_KEYS = /key|token|secret|password|text/i;

export class QuotaExceededError extends Error {
  constructor(msg, details) {
    super(msg);
    this.name = 'QuotaExceededError';
    this.details = details;
  }
}

/** Build a ledger record. Throws on missing fields or on fields that could leak secrets or text. */
export function makeRecord(r, now = new Date()) {
  for (const k of REQUIRED) if (!r?.[k]) throw new TypeError(`usage record: ${k} required`);
  if (!PURPOSES.includes(r.purpose)) throw new TypeError(`usage record: purpose must be one of ${PURPOSES.join(', ')}`);
  for (const k of Object.keys(r)) if (FORBIDDEN_KEYS.test(k)) throw new TypeError(`usage record: field "${k}" not allowed in the ledger`);
  return {
    ts: now.toISOString(),
    engine: r.engine,
    model: r.model ?? null,
    voiceId: r.voiceId ?? null,
    character: r.character ?? null,
    purpose: r.purpose,
    chars: Number(r.chars ?? 0),
    seconds: Number(r.seconds ?? 0),
    credits: Number(r.credits ?? 0),
    ok: r.ok !== false,
    error: r.error ? String(r.error).slice(0, 200) : null,
    file: r.file ?? null,
    runId: r.runId ?? process.env.GITHUB_RUN_ID ?? null,
  };
}

export function appendUsage(r, { path = DEFAULT_LOG, now } = {}) {
  const rec = makeRecord(r, now);
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, JSON.stringify(rec) + '\n');
  return rec;
}

export function readUsage(path = DEFAULT_LOG) {
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .split('\n')
    .filter((l) => l.trim())
    .map((l, i) => {
      try {
        return JSON.parse(l);
      } catch {
        throw new Error(`usage log line ${i + 1} is not JSON`);
      }
    });
}

/** Totals per engine for one UTC month ("YYYY-MM"). */
export function summarize(records, month) {
  const out = {};
  for (const r of records) {
    if (month && !String(r.ts).startsWith(month)) continue;
    const t = (out[r.engine] ??= { calls: 0, failures: 0, chars: 0, seconds: 0, credits: 0 });
    t.calls++;
    if (!r.ok) t.failures++;
    t.chars += r.chars || 0;
    t.seconds += r.seconds || 0;
    t.credits += r.credits || 0;
  }
  return out;
}

export function readCaps(path = DEFAULT_CAPS) {
  return JSON.parse(readFileSync(path, 'utf8')).engines ?? {};
}

/**
 * Throw QuotaExceededError when a planned call would pass the engine's monthly or per-run cap.
 * A cap of 0 blocks the engine; null means no cap (free engines).
 * `planned` is in the engine's unit (credits / chars / seconds).
 */
export function assertWithinCap(engine, planned, { records = [], caps = {}, now = new Date() } = {}) {
  const key = caps[engine] ? engine : engine.split(':')[0];
  const cap = caps[key];
  if (!cap) throw new QuotaExceededError(`no cap configured for engine ${engine}; refusing paid call`, { engine });
  const unit = cap.unit ?? 'credits';
  if (cap.perRunCap != null && planned > cap.perRunCap)
    throw new QuotaExceededError(`${engine}: planned ${planned} ${unit} > per-run cap ${cap.perRunCap}`, { engine, planned, cap: cap.perRunCap });
  if (cap.monthlyCap != null) {
    const month = now.toISOString().slice(0, 7);
    const used = summarize(records, month)[engine]?.[unit] ?? 0;
    if (used + planned > cap.monthlyCap)
      throw new QuotaExceededError(`${engine}: ${used} + ${planned} ${unit} > monthly cap ${cap.monthlyCap}`, { engine, used, planned, cap: cap.monthlyCap });
  }
  return true;
}
