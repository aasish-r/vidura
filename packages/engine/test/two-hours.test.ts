// A medicine with two hours, and one that two people have (#167): what is said of one hour, or of one person's tablet, changes no other. And two tablets at once are marked as two.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDose, type Rec } from '@vidura/core';
import { createOwn as createEngine } from './ai.ts';
import { mind, type Says } from './hears.ts';
import { medicine, rings } from './medicines.ts';

const DAY = '2026-12-28', ms = (at: string, day = DAY) => Date.parse(`${day}T${at}:00+05:30`);
const MINE = (): Rec[] => [...medicine('Thyronorm', '07:00'), ...medicine('Telma', '09:00'), ...medicine('Metformin', '14:00'), { ...medicine('Metformin', '20:00')[1], id: 'night' } as Rec], BOTH = (): Rec[] => [{ id: 'amma', role: 'person', name: 'Amma', by: 'me', via: 'said' } as Rec, ...medicine("Amma's Telma", '09:00'), ...medicine("Amma's Metformin", '20:00'), ...medicine('Thyronorm', '07:00'), ...medicine('Metformin', '20:00')];
async function life(have: Rec[], at: string) {
  const ai = mind(), t = { now: ms('05:00', '2026-12-27') }, e = createEngine({ clock: () => (t.now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: ai.relay });
  e.change(() => e.store.commit(e.ctx().w.me, have)); t.now = ms(at); await e.run({ do: 'connect', source: 'model', on: true });
  const marks = () => e.store.between(DAY, DAY).filter((h) => h.act === 'do' && h.state === 'done' && isDose(e.store, h)).map((h) => `${(e.store.find(h.thing) as { name: string }).name} ${h.effects[0].n}`), tomorrow = async () => [...new Set((await rings(e)).filter((x) => x.at >= ms('00:00', '2026-12-29') && x.at < ms('00:00', '2026-12-30')).map((x) => new Date(x.at + 19_800_000).toISOString().slice(11, 16)).filter((x) => x.endsWith(':00')))];       // the second ring, half an hour later, left aside
  return { e, say: (...acts: Says[]) => ai.say(e, 'about my tablets', acts), marks, tomorrow, asked: ai.asked };
}
test('one of two hours is stopped for good: that one ends, and the other one rings on; without an hour both end, and an Undo brings them back', async () => {
  const l = await life(MINE(), '10:00'); await l.say({ do: 'med_stop', of: 'Metformin', times: ['14:00'] }); const next = await l.tomorrow(); assert.ok(next.includes('20:00') && !next.includes('14:00'), `${next}`); l.e.stop();
  const all = await life(MINE(), '10:00'), t = await all.say({ do: 'med_stop', of: 'Metformin' }), none = await all.tomorrow(); assert.ok(!none.includes('14:00') && !none.includes('20:00') && none.includes('07:00'), `${none}`); assert.ok((await all.e.run({ do: 'undo', change: t.change! })).ok); const back = await all.tomorrow(); assert.ok(back.includes('14:00') && back.includes('20:00'), `${back}`); all.e.stop();
});
test('one of two hours becomes another one: the other rings on, and nothing rings at the old hour', async () => {
  const l = await life(MINE(), '18:00'); await l.say({ do: 'move', of: 'Metformin', time: '13:00' }, { do: 'med_set', of: 'Telma', times: ['22:00'] }); assert.deepEqual((await l.tomorrow()).sort(), ['07:00', '13:00', '20:00', '22:00']); l.e.stop();
});
test('a tablet that was given is marked for the one it was given to, and for nobody else, and the name of that person does not leave with the name of the medicine', async () => {
  const l = await life(BOTH(), '20:15'); await l.say({ do: 'med_taken', of: "P1's Metformin" }); assert.deepEqual(l.marks(), ["Amma's Metformin 1"]); assert.match(JSON.stringify(l.asked), /P1's Metformin/); assert.doesNotMatch(JSON.stringify(l.asked), /Amma/); l.e.stop();
});
test('two of a medicine are marked, the number is said back and stands with the mark, and it goes with the mark', async () => {
  for (const n of [2, 1]) {
    const l = await life(MINE(), '15:00'), t = await l.say({ do: 'med_taken', of: 'Metformin', ...(n > 1 ? { n } : {}) }); assert.equal(t.line, `Metformin, 14:00: taken${n > 1 ? `, ${n}` : ''}.`); assert.deepEqual(l.marks(), [`Metformin ${n}`]);
    const row = (await l.e.once('line', { id: 'metformin' })).doses?.find((r) => r.tick === 'done'); assert.equal(/, 2$/.test(row?.right ?? ''), n > 1, row?.right); await l.e.run({ do: 'tick', id: row!.id, done: false } as never); assert.deepEqual(l.marks(), []); await l.e.run({ do: 'tick', id: row!.id, done: true } as never); assert.deepEqual(l.marks(), ['Metformin 1']); l.e.stop();
  }
  const l = await life(MINE(), '15:00'); await l.say({ do: 'med_taken', of: 'Metformin', n: 2 }, { do: 'med_taken', of: 'Telma' }); assert.deepEqual(l.marks().sort(), ['Metformin 2', 'Telma 1']); l.e.stop();
});
