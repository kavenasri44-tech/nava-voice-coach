// Engine registry + policy. All synthesis goes through synthesizeWithPolicy().
import { EnginePolicyError } from './interface.mjs';
import { edge } from './edge.mjs';
import { elevenlabs } from './elevenlabs.mjs';
import { createOpenSourceEngine } from './open-source.mjs';
import { assertWithinCap, appendUsage, readUsage, readCaps } from '../usage/index.mjs';

export * from './interface.mjs';
export { edge, elevenlabs, createOpenSourceEngine };

const registry = new Map([
  [edge.id, edge],
  [elevenlabs.id, elevenlabs],
]);

export function registerEngine(e) {
  registry.set(e.id, e);
  return e;
}

export function getEngine(id) {
  const e = registry.get(id);
  if (!e) throw new EnginePolicyError(`unknown engine ${id}`);
  return e;
}

export function listEngines() {
  const order = { 'open-source': 0, paid: 1, preview: 2 };
  return [...registry.values()].sort((a, b) => order[a.tier] - order[b.tier]);
}

/** Policy that holds before any engine call. Throws EnginePolicyError. */
export function assertAllowed(engine, purpose) {
  if (!engine.purposes.includes(purpose)) throw new EnginePolicyError(`${engine.id} may not be used for ${purpose}`);
  if (engine.tier === 'preview' && purpose !== 'preview') throw new EnginePolicyError(`${engine.id} is preview-only`);
  return true;
}

/**
 * Policy → cap → synthesize → ledger. Ledger entries are written for failures too.
 * deps lets tests inject caps/records/log path.
 */
export async function synthesizeWithPolicy(engineId, req, deps = {}) {
  const engine = getEngine(engineId);
  assertAllowed(engine, req.purpose);
  const planned = engine.estimate(req);
  if (engine.tier === 'paid') {
    assertWithinCap(engine.id, planned, {
      caps: deps.caps ?? readCaps(deps.capsPath),
      records: deps.records ?? readUsage(deps.logPath),
    });
  }
  const base = { engine: engine.id, model: req.voice?.model, voiceId: req.voice?.voiceId, character: req.character, purpose: req.purpose };
  try {
    const res = await engine.synthesize(req);
    appendUsage({ ...base, ...res.usage, file: res.path }, { path: deps.logPath });
    return res;
  } catch (err) {
    if (deps.logFailures !== false) appendUsage({ ...base, ok: false, error: err.name }, { path: deps.logPath });
    throw err;
  }
}
