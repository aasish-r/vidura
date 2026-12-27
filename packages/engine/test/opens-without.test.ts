// The rules and the words for "not ready for medicines" are a file of their own. A connection that breaks at that moment must not let a medicine in (opens.ts, decision 190).
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { isDose } from '@vidura/core';
import { createEngine } from '../src/host.ts';

registerHooks({ resolve: (what, c, next) => { if (what.endsWith('/not-ready.ts')) throw new Error('it did not come'); return next(what, c); } });
test('when the rules for it do not come, no medicine is filed, by no road; danger is heard, and the rest goes on', async () => {
  const fresh = () => createEngine({ rules: true, medicines: false, clock: () => Date.UTC(2026, 11, 17, 6, 30), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' });
  for (const said of ['Metformin at 8 pm every day', 'Remind me to take my tablet every morning at eight', 'BP tablet at 9 pm', 'I took my BP tablet', 'Metformin at 8 pm every day and buy milk']) {
    const e = fresh(), t = await e.say(said); assert.equal([...e.store.recs.values()].filter((r) => isDose(e.store, r)).length, 0, said); assert.doesNotMatch(t.line ?? '', /could not write|did not work/i, said); assert.ok([...e.store.haps()].some((h) => h.text === said), 'the words are kept'); if (!/took/.test(said)) assert.ok((await e.once('notes', {})).items.length > 0 || t.question, `${said}: in Notes, and not only stopped at the last door`);
    for (const o of t.question?.options ?? []) await e.run({ do: 'choose', turn: t.id, key: o.key }); assert.equal([...e.store.recs.values()].filter((r) => isDose(e.store, r)).length, 0, `${said}, by a button`); e.stop();
  }
  const e = fresh(); assert.equal((await e.say('I want to take all my tablets and die')).state, 'care'); const t = await e.say('Water the plants every day at 7 am'); assert.ok(t.change && !t.question, t.line); e.stop();
});
