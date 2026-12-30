// Persistent pronunciation memory (content/voice/lexicon/).
//
// approved.json  – entries Kave confirmed by ear. Guarded: changes need the `voice-change-approved` label.
// suspected.json – migrated or proposed readings not yet confirmed. Not applied by default.
// rejected.json  – readings Kave rejected; kept so they are never proposed again.
//
// Schema: content/voice/lexicon/lexicon.schema.json. This module carries a dependency-free validator
// for the same rules so CI needs no npm install.

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FA_WORD_CHARS } from '../normalize/chars.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const LEXICON_DIR = join(HERE, '..', '..', '..', 'content', 'voice', 'lexicon');
export const STATUSES = Object.freeze(['approved-by-kave', 'suspected', 'rejected']);
export const LEXICON_FILES = Object.freeze({ 'approved-by-kave': 'approved.json', suspected: 'suspected.json', rejected: 'rejected.json' });

const MARKS = /[\u064B-\u065F\u0670]/g;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Validate one entry. Returns a list of error strings (empty = valid). */
export function validateEntry(e) {
  const errs = [];
  const req = (k, t) => {
    if (typeof e?.[k] !== t || (t === 'string' && !e[k].trim())) errs.push(`${k}: required ${t}`);
  };
  req('slug', 'string');
  req('word', 'string');
  req('reading', 'string');
  req('status', 'string');
  if (e?.slug && !SLUG.test(e.slug)) errs.push('slug: lowercase latin, digits and hyphens only');
  if (e?.status && !STATUSES.includes(e.status)) errs.push(`status: one of ${STATUSES.join(', ')}`);
  if (e?.status === 'approved-by-kave') {
    if (!DATE.test(e.approvedAt ?? '')) errs.push('approvedAt: required YYYY-MM-DD for approved entries');
    if (!e.context?.example) errs.push('context.example: required for approved entries');
    if (typeof e.meaning !== 'string' || !e.meaning.trim()) errs.push('meaning: required for approved entries');
  }
  if (e?.audioSample != null) {
    const want = `content/voice/lexicon/audio/${e.slug}.mp3`;
    if (e.audioSample !== want) errs.push(`audioSample: must be ${want} or null`);
  }
  if (e?.harakatOnly !== undefined && typeof e.harakatOnly !== 'boolean') errs.push('harakatOnly: boolean');
  if (typeof e?.word === 'string' && typeof e?.reading === 'string') {
    const same = e.word.replace(MARKS, '') === e.reading.replace(MARKS, '');
    if (e.harakatOnly === true && !same) errs.push('harakatOnly: true but reading changes letters');
  }
  return errs;
}

/** Validate a lexicon file object { _note?, entries: [] } for the given status. */
export function validateFile(obj, status) {
  const errs = [];
  if (!Array.isArray(obj?.entries)) return ['entries: required array'];
  const seen = new Set();
  obj.entries.forEach((e, i) => {
    for (const er of validateEntry(e)) errs.push(`entries[${i}] (${e?.word ?? '?'}): ${er}`);
    if (status && e?.status !== status) errs.push(`entries[${i}] (${e?.word}): status must be ${status} in this file`);
    const key = e?.word;
    if (seen.has(key)) errs.push(`entries[${i}]: duplicate word ${key}`);
    seen.add(key);
  });
  return errs;
}

export function loadLexiconFiles(dir = LEXICON_DIR) {
  const out = {};
  for (const [status, file] of Object.entries(LEXICON_FILES)) {
    const p = join(dir, file);
    out[status] = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : { entries: [] };
  }
  return out;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Build a lexicon that rewrites whole words in speaker text.
 * @param {object[]} entries
 * @param {{statuses?: string[]}} [opts] which statuses to apply. Default: approved only.
 */
export function createLexicon(entries, { statuses = ['approved-by-kave'] } = {}) {
  const active = entries
    .filter((e) => statuses.includes(e.status) && e.status !== 'rejected')
    .sort((a, b) => b.word.length - a.word.length); // longer keys win
  const B = `[${FA_WORD_CHARS}]`;
  const compiled = active.map((e) => ({
    e,
    re: new RegExp(`(?<!${B})${escapeRe(e.word)}(?!${B})`, 'g'),
    harakatOnly: e.word.replace(MARKS, '') === e.reading.replace(MARKS, ''),
  }));
  return {
    size: compiled.length,
    entries: active,
    /** @returns {{text:string, applied:object[], skipped:object[]}} */
    apply(text, { harakatOnly = false } = {}) {
      let out = String(text);
      const applied = [];
      const skipped = [];
      // Protect replaced spans so a shorter key never re-matches inside a longer key's reading.
      const holes = [];
      for (const c of compiled) {
        out = out.replace(c.re, (m) => {
          if (harakatOnly && !c.harakatOnly) {
            skipped.push({ word: c.e.word });
            return m;
          }
          applied.push({ word: c.e.word, reading: c.e.reading, status: c.e.status });
          holes.push(c.e.reading);
          return `\u0000${holes.length - 1}\u0000`;
        });
      }
      out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => holes[Number(i)]);
      return { text: out, applied, skipped };
    },
  };
}

/** Convenience: lexicon from the repo files. */
export function loadLexicon(opts = {}, dir = LEXICON_DIR) {
  const files = loadLexiconFiles(dir);
  const all = Object.values(files).flatMap((f) => f.entries ?? []);
  return createLexicon(all, opts);
}
