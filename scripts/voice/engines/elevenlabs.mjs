// ElevenLabs adapter — second choice, paid. Phase 0 stub: performs every pre-flight check
// (key present in env, voice configured, credit cap) and then stops; no network call is made.
// The key is read from process.env.ELEVENLABS_API_KEY at call time only. It is never logged,
// never written to disk, never returned. In CI it may exist only in the protected `voice-trial`
// environment, never on pull_request jobs.
import { defineEngine, NotImplementedError, EnginePolicyError } from './interface.mjs';

export const ENV_KEY = 'ELEVENLABS_API_KEY';

export function readKey(env = process.env) {
  const k = env[ENV_KEY];
  if (!k || !String(k).trim()) throw new EnginePolicyError(`${ENV_KEY} is not set (keys come from the environment only)`);
  return String(k).trim();
}

export const elevenlabs = defineEngine({
  id: 'elevenlabs',
  tier: 'paid',
  purposes: ['trial', 'qc', 'render'],
  unit: 'credits',
  requiresEnv: [ENV_KEY],
  // ElevenLabs bills ~1 credit per character for multilingual models; the real figure is read
  // back from the response header in Phase 1 and logged in the usage ledger.
  estimate: ({ text }) => [...String(text)].length,
  async synthesize({ text, voice, env = process.env } = {}) {
    readKey(env); // throws without a key; value intentionally discarded here
    if (!voice?.voiceId || !voice?.model) throw new EnginePolicyError('elevenlabs: voice.voiceId and voice.model required (from voices.json)');
    if (!text) throw new EnginePolicyError('elevenlabs: empty text');
    throw new NotImplementedError('elevenlabs adapter: network call not implemented in Phase 0');
  },
});
