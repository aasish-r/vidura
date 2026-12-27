// Several sums in one sentence (#77 i). Each is filed with its own sum, and what is asked about one of them loses none of the others.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isThing } from '@vidura/core';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Says } from './hears.ts';

function life() {
  const ai = mind(), e = createEngine({ clock: () => Date.parse('2026-12-17T07:00:00Z'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: ai.relay });
  const paid = () => [...e.store.haps()].filter((h) => !isThing(h) && h.act === 'do' && !h.gone).map((h) => [h.text, -(h.effects.find((x) => x.thing === 'account')?.n ?? 0) / 100, h.when.day]).sort();
  /** What each of them still owes. */
  const owes = () => { const all = new Map<string, number>(); for (const h of e.store.haps()) for (const x of h.effects) { const who = x.kind === 'moves' && e.store.find(e.store.find(x.thing)?.about)?.name; if (who) all.set(who, (all.get(who) ?? 0) + x.n! / 100); } return Object.fromEntries(all); };
  return { ai, e, paid, owes };
}
test('two sums in one sentence are both filed, each with its own thing, and one Undo takes both back', async () => {
  const { ai, e, paid } = life(), t = await ai.say(e, '640 at the chemist and 120 for the rickshaw, 760 together', [{ do: 'spend', what: 'Chemist', sum: '640' }, { do: 'spend', what: 'Rickshaw', sum: '120' }]); assert.equal(t.state, 'done', t.line); assert.deepEqual(paid(), [['Chemist', 640, '2026-12-17'], ['Rickshaw', 120, '2026-12-17']]); assert.match(t.line!, /₹640.*₹120/);
  await e.run({ do: 'undo', change: t.change! }); assert.deepEqual(paid(), []);
});
test('two sums whose part in the bill nobody said are asked one after the other, neither is lost, and the bill stands meanwhile', async () => {
  const DINNER: Says[] = [{ do: 'spend', what: 'Dinner', sum: '900' }, { do: 'lend', what: 'Dinner', sum: '300', who: 'Kiran' }, { do: 'lend', what: 'Dinner', sum: '200', who: 'Asha' }];
  for (const [one, two] of [['part', 'part'], ['apart', 'part'], ['part', 'apart']]) {
    const { ai, e, owes } = life(), t = await ai.say(e, 'dinner 900, Kiran 300, Asha 200', DINNER); assert.match(t.question!.text, /Kiran/); assert.ok([...e.store.haps()].some((h) => h.text === 'Dinner'), 'the bill is on record'); assert.deepEqual(owes(), {});
    assert.ok((await e.run({ do: 'choose', turn: t.id, key: one })).ok); const next = await e.once('turn', { id: t.id }); assert.match(next.question?.text ?? '', /Asha/, `${one}: the second one waits`); assert.ok((await e.run({ do: 'choose', turn: t.id, key: two })).ok);
    assert.equal((await e.once('turn', { id: t.id })).question, undefined); assert.deepEqual(owes(), { Kiran: 300, Asha: 200 }, `${one}, ${two}`); assert.equal(ai.asked.filter((x) => x.job === 'act').length, 1, 'and nothing was read again');
  }
});
