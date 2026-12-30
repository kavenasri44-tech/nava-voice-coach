// Open-source engine adapter — FIRST choice (free, runs locally or on a CI runner, no payment
// from Iran needed). Phase 0 stub: the concrete model (and its pinned version / checkpoint hash)
// is chosen in Phase 1–2 by listening, not by a technical score (docs §1, requirement 3).
import { defineEngine, NotImplementedError } from './interface.mjs';

export function createOpenSourceEngine(name, { purposes = ['preview', 'trial', 'qc', 'render'] } = {}) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new TypeError('open-source engine name: lowercase slug');
  return defineEngine({
    id: `open-source:${name}`,
    tier: 'open-source',
    purposes,
    unit: 'seconds',
    requiresEnv: [],
    estimate: ({ text }) => Math.ceil([...String(text)].length / 12), // rough seconds of audio
    async synthesize() {
      throw new NotImplementedError(`open-source:${name}: not implemented in Phase 0`);
    },
  });
}
