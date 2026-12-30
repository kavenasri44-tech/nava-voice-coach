#!/usr/bin/env node
// One-off, reproducible migration: legacy TTS maps → content/voice/lexicon/suspected.json.
// Legacy files are NOT deleted (Phase 0 rule). Entries already in approved.json are skipped.
// Usage: node scripts/voice/lexicon/migrate-legacy.mjs   (rewrites suspected.json; run once, then edit by PR)

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LEXICON_DIR, loadLexiconFiles } from './index.mjs';
import { HOMOGRAPHS } from '../normalize/homographs.mjs';

const ROOT = join(LEXICON_DIR, '..', '..', '..');
export const LEGACY = ['content/youtube/pronunciations.json', 'content/radio/pronunciations.json'];
const MIGRATED_AT = '2026-12-30';

const MAP = { 'ا': 'a', 'آ': 'a', 'أ': 'a', 'إ': 'e', 'ب': 'b', 'پ': 'p', 'ت': 't', 'ث': 's', 'ج': 'j', 'چ': 'ch', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'ژ': 'zh', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'z', 'ط': 't', 'ظ': 'z', 'ع': '', 'غ': 'gh', 'ف': 'f', 'ق': 'gh', 'ک': 'k', 'ك': 'k', 'گ': 'g', 'ل': 'l', 'م': 'm', 'ن': 'n', 'و': 'v', 'ؤ': 'v', 'ه': 'h', 'ة': 'h', 'ی': 'y', 'ي': 'y', 'ئ': 'y', 'ء': '', '\u200C': '-', ' ': '-' };

export function slugify(word) {
  const s = [...word.replace(/[\u064B-\u065F\u0670]/g, '')].map((c) => MAP[c] ?? '').join('');
  return s.replace(/-+/g, '-').replace(/^-|-$/g, '') || 'word';
}

export function buildSuspected(root = ROOT, approvedWords = new Set()) {
  const homo = new Set(HOMOGRAPHS.map((h) => h.word));
  const byWord = new Map();
  for (const rel of LEGACY) {
    const words = JSON.parse(readFileSync(join(root, rel), 'utf8')).words ?? {};
    for (const [word, reading] of Object.entries(words)) {
      if (approvedWords.has(word)) continue;
      const cur = byWord.get(word);
      if (cur) {
        if (!cur.sources.includes(rel)) cur.sources.push(rel);
        if (cur.reading !== reading) cur.note += ` | conflicting reading in ${rel}: ${reading}`;
        continue;
      }
      byWord.set(word, {
        word,
        reading,
        status: 'suspected',
        sources: [rel],
        migratedAt: MIGRATED_AT,
        note: homo.has(word)
          ? 'homograph: must be marked inline per sentence, never replaced globally; kept only as history'
          : 'migrated from legacy edge-tts map; not yet confirmed by Kave',
        audioSample: null,
      });
    }
  }
  const used = new Set();
  const entries = [...byWord.values()].map((e) => {
    let slug = slugify(e.word);
    for (let i = 2; used.has(slug); i++) slug = `${slugify(e.word)}-${i}`;
    used.add(slug);
    return { slug, ...e };
  });
  return {
    _note: 'Readings migrated from the legacy TTS maps. Status suspected: NOT applied by default. Kave confirms by ear → entry moves to approved.json (labelled PR).',
    entries,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const approved = new Set(loadLexiconFiles()['approved-by-kave']?.entries?.map((e) => e.word) ?? []);
  const next = JSON.stringify(buildSuspected(ROOT, approved), null, 2) + '\n';
  const path = join(LEXICON_DIR, 'suspected.json');
  writeFileSync(path, next);
  console.log(`wrote ${path}`);
}
