// edge-tts adapter — PREVIEW ONLY. Rejected for narration by Kave on 2026-12-30
// (mispronounces «بیت», colloquializes poetry, clips word endings). It may make quick drafts
// for the author's ear; it can never render a video, radio episode or reference sample.
import { defineEngine, NotImplementedError } from './interface.mjs';

export const edge = defineEngine({
  id: 'edge',
  tier: 'preview',
  purposes: ['preview'],
  unit: 'chars',
  requiresEnv: [],
  estimate: ({ text }) => [...String(text)].length,
  /** Returns the edge-tts command it would run. Execution lands in Phase 1 (preview tool). */
  plan({ text, voice, outPath }) {
    return ['edge-tts', '--voice', voice?.voiceId ?? 'fa-IR-DilaraNeural', '--rate', voice?.rate ?? '+0%', '--text', text, '--write-media', outPath];
  },
  async synthesize() {
    throw new NotImplementedError('edge adapter: preview execution not implemented in Phase 0');
  },
});
