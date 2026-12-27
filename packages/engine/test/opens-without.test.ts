// The rules and the words for "not ready for medicines" are a file of their own. A connection that breaks at that moment must not let a medicine in (opens.ts, decision 190).
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { isDose } from '@vidura/core';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Says } from './hears.ts';

registerHooks({ resolve: (what, c, next) => { if (what.endsWith('/not-ready.ts')) throw new Error('it did not come'); return next(what, c); } });
test('when the rules for it do not come, no medicine is filed or marked, whatever the AI gives; danger is heard, and the rest goes on', async () => {
  const fresh = () => { const ai = mind(); return { ai, e: createEngine({ medicines: false, relay: ai.relay, clock: () => Date.UTC(2026, 11, 17, 6, 30), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }) }; }, pill: Says = { do: 'med_set', name: 'Metformin', times: ['20:00'], every: 'day' };
  for (const acts of [[pill], [{ ...pill, times: undefined }], [{ do: 'med_taken', name: 'BP tablet' }], [{ do: 'med_doubt', name: 'BP tablet' }], [pill, { do: 'task', what: 'Buy milk' }], [{ do: 'task', medicine: 'yes', what: 'BP tablet', time: '21:00', every: 'day' }]] as Says[][]) {
    const { e, ai } = fresh(), why = JSON.stringify(acts), t = await ai.say(e, 'Metformin at 8 pm', acts), doses = () => [...e.store.recs.values()].filter((r) => isDose(e.store, r)).length; assert.equal(doses(), 0, why); assert.ok([...e.store.haps()].some((h) => h.text === 'Metformin at 8 pm'), 'the words are kept'); assert.equal(t.medicines, undefined, why);
    for (const o of t.question?.options ?? []) await e.run({ do: 'choose', turn: t.id, key: o.key }); await e.run({ do: 'medicines', turn: t.id, rows: [{ key: 'm1', times: ['20:00'] }] }); assert.equal(doses(), 0, `${why}, by a button`); e.stop();
  }
  const { e, ai } = fresh(); assert.equal((await ai.say(e, 'everything is fine', [{ do: 'care' }])).state, 'care'); const t = await ai.say(e, 'water the plants at seven', [{ do: 'task', what: 'Water the plants', time: '07:00', every: 'day' }]); assert.ok(t.change && !t.question, t.line); e.stop();
});
