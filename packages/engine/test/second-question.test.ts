// Things in one sentence that each have to be asked about: the next question comes after the one before it, each answer files its own, and nothing is lost in silence behind it (#116, #115, proposal 062). On Wednesday 23 December at 15:26.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import { medicine, rings } from './medicines.ts';
import { hearing, type Said } from './read-as.ts';

const RENT = (sum: string): Said => ({ do: 'spend', what: 'Rent', sum, day: '2027-01-05', every: 'month' }), LENT: Said = { do: 'lend', what: '', who: 'Zoya', sum: '500' }, ALL: Said[] = [RENT('22000'), { do: 'spend', what: 'Dinner', sum: '900' }, { do: 'lend', what: 'Dinner', who: 'Kiran', sum: '300' }, LENT], SAID = 'Rent is 22,000 every month on the 5th, dinner was 900 and 300 of it is for Kiran, and I lent Zoya 500';
async function life() {
  let now = Date.parse('2026-12-23T15:26:00+05:30'); const m = hearing(), e = createEngine({ clock: () => (now += 5), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }), relay: m.relay });
  e.change(() => e.store.commit('meera', [medicine('BP tablet', '09:00'), ...['the neighbour', 'from school'].map((text, i) => ({ id: `zoya${i}`, role: 'person', name: 'Zoya', text, by: 'meera', via: 'said' }))].flat() as never)); await e.run({ do: 'connect', source: 'model', on: true }); await m.say(e, 'Rent 20,000 every month on the 5th', RENT('20000'));
  const turn = (id: string) => e.once('turn', { id }), tap = async (id: string, label: RegExp) => { const o = (await turn(id)).question!.options.find((x) => label.test(x.label))!; assert.ok(o, String(label)); await e.run({ do: 'choose', turn: id, key: o.key }); return turn(id); };
  /** Every sum on record that is no counterpart, and what still has to be paid in January. */
  const holds = () => [...e.store.haps()].filter((h) => h.act === 'do' && !e.store.isOff(h.id) && !h.slot && h.effects.some((x) => x.kind === 'moves')).map((h) => `${(h.thing && e.store.find(h.thing)?.name) || h.text} ${h.effects.map((x) => `${x.thing}:${'n' in x ? x.n : ''}`).sort().join(' ')}`).sort(), due = () => e.store.between('2027-01-01', '2027-01-31').filter((h) => h.act === 'do' && h.state === 'planned' && h.effects.some((x) => x.kind === 'moves')).map((h) => Math.max(...h.effects.map((x) => x.n ?? 0)) / 100).sort();
  return { e, m, turn, tap, holds, due };
}
const KIRAN = 'Is Kiran’s ₹300 a part of the ₹900 for Dinner?', ZOYA = 'Which Zoya? Is it a part of the ₹900 for Dinner?';
test('three things to ask in one sentence are asked one after the other, each answer files its own once, and what needed no question is there at once', async () => {
  const l = await life(), t = await l.turn((await l.m.say(l.e, SAID, ...ALL)).id); assert.equal(t.line, '₹900, Dinner, today.'); assert.match(t.question!.text, /^Rent is on record already/); assert.deepEqual([l.holds(), l.due()], [['Dinner account:-90000 food:90000'], [20_000]]); assert.ok(![...l.e.store.things('person')].some((x) => x.name === 'Kiran'), 'nobody stands on record for an answer that has not come');
  let v = await l.tap(t.id, /Instead of/); assert.equal(v.question?.text, ZOYA); assert.deepEqual(v.question.options.map((o) => o.label), ['Zoya, the neighbour, a part of it', 'Zoya, the neighbour, on its own', 'Zoya, from school, a part of it', 'Zoya, from school, on its own']); assert.deepEqual(l.due(), [22_000]); assert.deepEqual(l.holds(), ['Dinner account:-90000 food:90000'], 'it is on neither account yet');
  v = await l.tap(t.id, /from school, on its own/); assert.equal(v.line, 'Zoya owes you ₹500.'); assert.equal(v.question?.text, KIRAN);
  v = await l.tap(t.id, /A part of it/); assert.equal(v.line, 'Kiran owes you ₹300.'); assert.equal(v.question, undefined); const has = l.holds(); assert.equal(has.length, 2); assert.match(has[0], /account:-90000 food:60000 owed:\w+:30000/); assert.match(has[1], /account:-50000 owed:zoya1:50000/); assert.deepEqual(l.due(), [22_000]);
  // The last one can go back by itself, and the rest stays.
  await l.e.run({ do: 'undo', change: v.change! }); assert.deepEqual(l.holds(), ['Dinner account:-90000 food:90000', has[1]]); assert.deepEqual(l.due(), [22_000]);
});
test('a no to one question leaves the next one standing, and what was filed before it', async () => {
  const l = await life(), t = await l.m.say(l.e, SAID, ...ALL); let v = await l.tap(t.id, /Leave it/); assert.equal(v.question?.text, ZOYA); assert.deepEqual(l.due(), [20_000]); v = await l.tap(t.id, /neighbour, a part/); assert.equal(v.question?.text, KIRAN); await l.tap(t.id, /On its own/); assert.deepEqual(l.holds().map((x) => /account:(-\d+)/.exec(x)![1]).sort(), ['-30000', '-90000']); assert.match(l.holds().join(), /food:40000 owed:zoya0:50000/);
});
test('an answer that opens another question loses none that waits: it comes after that', async () => {
  const l = await life(), ask = (text: string, ...options: string[]) => { l.m.more({ sure: false, ask: text, options }); }; l.m.next({ do: 'spend', what: 'Dinner', sum: '900' }, { do: 'lend', what: 'Dinner', who: 'Kiran', sum: '300' }); ask('Who was there?', 'Family', 'Friends'); const t = await l.e.say('dinner was 900 and 300 of it is for Kiran, with the others'); await l.e.idle();
  let v = await l.turn(t.id); assert.equal(v.question?.text, 'Who was there?'); l.m.next(); ask('Which friends?', 'From school', 'From work'); v = await l.tap(t.id, /Friends/); assert.equal(v.question?.text, 'Which friends?');
  l.m.next({ do: 'note', what: 'Friends from school' }); l.m.more({}); v = await l.tap(t.id, /From school/); assert.equal(v.question?.text, KIRAN); v = await l.tap(t.id, /A part of it/); assert.equal(v.question, undefined); assert.match(l.holds().join(), /account:-90000 food:60000 owed:\w+:30000/);
});
test('beside the card of a medicine nothing that was paid waits or is lost, and the medicine rings only after its yes', async () => {
  const l = await life(), t = await l.turn((await l.m.say(l.e, 'Metformin every day at 8 pm, and I paid the plumber 600', { do: 'med_set', name: 'Metformin', every: 'day', times: ['20:00'] }, { do: 'spend', what: 'Plumber', sum: '600' })).id); assert.equal(t.medicines?.rows.length, 1); assert.match(l.holds().join(), /account:-60000/); assert.ok(!(await rings(l.e)).some((x) => /metformin/i.test(JSON.stringify(x))));
  await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: t.medicines!.rows[0].key }] }); assert.ok(l.e.store.things('rhythm').some((x) => x.name === 'Metformin' && !l.e.store.isOff(x.id))); assert.equal(l.holds().length, 1);
});
test('an Undo that takes a medicine back says its name, whatever else was said beside it', async () => {
  const l = await life(), t = await l.m.say(l.e, 'Metformin every day at 8 pm', { do: 'med_set', name: 'Metformin', every: 'day', times: ['20:00'] }); await l.e.run({ do: 'medicines', turn: t.id, rows: [{ key: (await l.turn(t.id)).medicines!.rows[0].key }] }); assert.equal((await l.m.say(l.e, 'undo', { do: 'undo' })).line, 'Back as it was: Metformin.'); assert.ok(!(await rings(l.e)).some((x) => /metformin/i.test(JSON.stringify(x))));
});
