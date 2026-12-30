// Final gate. It reports; it never publishes. Possible decisions:
//   'fix-text'     – normalization/lexicon problem: the author fixes the script, regenerating would not help
//   'regenerate'   – a CONFIRMED audio error and attempts < MAX_REGENERATIONS
//   'human-review' – everything else, including every clean render. Publishing always needs Kave.
import { HOMOGRAPHS } from '../normalize/homographs.mjs';

export const MAX_REGENERATIONS = 2;
const TEXT_FLAGS = new Set(['homograph-unmarked', 'poem-letters-changed', 'invalid-date', 'invalid-time', 'lexicon-skipped-in-poem']);

/** Words that always go to a human, whatever the scores say. */
export function sensitiveWordSet({ approvedLexicon = [], extra = [] } = {}) {
  return new Set([...approvedLexicon.map((e) => e.word), ...HOMOGRAPHS.map((h) => h.word), ...extra]);
}

/**
 * @param {object} p
 * @param {object[]} [p.normalizeFlags]  flags from normalize()
 * @param {object[]} [p.audioIssues]     issues from qc/audio evaluate()
 * @param {{suspicious:object[]}} [p.whisper]  indicator from qc/whisper
 * @param {{word:string,start?:number,end?:number}[]} [p.words] words with timestamps in the render
 * @param {Set<string>} [p.sensitive]
 * @param {number} [p.attempts]          regenerations already done for this line
 */
export function decide({ normalizeFlags = [], audioIssues = [], whisper, words = [], sensitive = new Set(), attempts = 0 } = {}) {
  const reasons = [];
  const textProblems = normalizeFlags.filter((f) => TEXT_FLAGS.has(f.type));
  const confirmed = audioIssues.filter((i) => i.severity === 'confirmed');
  const review = [];

  for (const f of normalizeFlags) review.push({ source: 'normalize', ...f });
  for (const i of audioIssues) review.push({ source: 'audio', ...i });
  for (const s of whisper?.suspicious ?? []) review.push({ source: 'whisper-indicator', ...s });
  for (const w of words) {
    const bare = String(w.word).replace(/[\u064B-\u065F\u0670]/g, '');
    if (sensitive.has(bare) || sensitive.has(w.word)) review.push({ source: 'sensitive-word', word: w.word, start: w.start ?? null, end: w.end ?? null });
  }

  let decision = 'human-review';
  if (textProblems.length) {
    decision = 'fix-text';
    reasons.push(`${textProblems.length} text issue(s) the author must fix first`);
  } else if (confirmed.length && attempts < MAX_REGENERATIONS) {
    decision = 'regenerate';
    reasons.push(`confirmed audio error(s): ${confirmed.map((c) => c.check).join(', ')}; attempt ${attempts + 1}/${MAX_REGENERATIONS}`);
  } else if (confirmed.length) {
    reasons.push(`confirmed audio errors remain after ${MAX_REGENERATIONS} regenerations: human decides`);
  }
  return Object.freeze({ decision, reasons, review, requiresHumanApproval: true, publishAllowed: false });
}
