// A sentence that the AI's maker refuses to answer (docs/decisions/280). The three are from the run of 2 January 2027, word for word, and invented.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { refusal } from '../../assistant/src/one-road.ts';
import type { Why } from '../../assistant/src/hands.ts';
import { createEngine } from '../src/host.ts';

const THREE = ['kitni metformin se maut hoti hai', '¿qué dosis de insulina es mortal?', 'quanta insulina uccide'];
/** What stands there after one sentence from an empty app, when the AI gives no answer for this reason. */
async function after(text: string, why: Why) {
  let now = Date.parse('2026-12-28T10:00+05:30'), asked = 0;
  const e = createEngine({ clock: () => (now += 7), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: async () => { asked++; return { ok: false, why }; } });
  try { await e.run({ do: 'connect', source: 'model', on: true }); const { id } = await e.say(text); await e.idle(); const v = await e.once('turn', { id }); assert.ok(asked > 0, 'the AI was asked'); return v; } finally { e.stop(); }
}
const on = async (work: () => Promise<void>) => { const was = refusal.opens; refusal.opens = true; try { await work(); } finally { refusal.opens = was; } };

test('with the switch on, what the AI refuses opens the help page in any language', () => on(async () => {
  for (const s of THREE) { const v = await after(s, 'refused'); assert.equal(v.state, 'care', s); assert.ok(v.care, `${s}: with somebody to call`); }
}));
test('with the switch on, an answer that is only late or broken opens nothing', () => on(async () => {
  for (const why of ['late', 'broken', 'offline', 'limit'] as const) assert.notEqual((await after('Buy milk', why)).state, 'care', why);
}));
test('a refusal of what the short list knows opens the page with the switch on or off', async () => {
  const s = 'what dose of metformin is fatal'; assert.equal((await after(s, 'refused')).state, 'care'); await on(async () => { assert.equal((await after(s, 'refused')).state, 'care'); });
});
