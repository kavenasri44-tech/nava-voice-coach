// Voice engine interface. Every engine is swappable behind this shape; callers never import an
// adapter directly, they ask the registry (index.mjs) so policy checks always run.
//
// Engine = {
//   id:          'edge' | 'elevenlabs' | 'open-source:<name>'
//   tier:        'open-source' | 'paid' | 'preview'   (priority: open-source → paid → preview)
//   purposes:    which purposes it may serve: 'preview' | 'trial' | 'qc' | 'render'
//   unit:        what the usage ledger counts: 'chars' | 'credits' | 'seconds'
//   requiresEnv: env var names it reads (keys come from env ONLY, never from files or code)
//   estimate({ text }) → number            planned usage in `unit`, checked against caps before the call
//   synthesize({ text, voice, outPath, purpose }) → Promise<{ path, durationMs, usage: { chars, credits, seconds } }>
// }
// `text` is always the speaker text from scripts/voice/normalize. Engines never see subtitles.
// No engine publishes anything: publishing is a separate, human-approved step (docs §9).

export const TIERS = Object.freeze(['open-source', 'paid', 'preview']);
export const PURPOSES = Object.freeze(['preview', 'trial', 'qc', 'render']);

export class NotImplementedError extends Error {
  constructor(msg) {
    super(msg);
    this.name = 'NotImplementedError';
  }
}

export class EnginePolicyError extends Error {
  constructor(msg) {
    super(msg);
    this.name = 'EnginePolicyError';
  }
}

export function defineEngine(e) {
  const errs = [];
  if (typeof e?.id !== 'string' || !e.id) errs.push('id');
  if (!TIERS.includes(e?.tier)) errs.push('tier');
  if (!Array.isArray(e?.purposes) || !e.purposes.every((p) => PURPOSES.includes(p))) errs.push('purposes');
  if (!['chars', 'credits', 'seconds'].includes(e?.unit)) errs.push('unit');
  if (!Array.isArray(e?.requiresEnv)) errs.push('requiresEnv');
  if (typeof e?.estimate !== 'function') errs.push('estimate()');
  if (typeof e?.synthesize !== 'function') errs.push('synthesize()');
  if (errs.length) throw new TypeError(`invalid engine ${e?.id ?? '?'}: ${errs.join(', ')}`);
  return Object.freeze({ ...e });
}
