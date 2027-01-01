// What a sentence puts right is right in the records afterwards, wherever it stood, the answer says what stands there, and an Undo turns it back (#75, #160).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Day } from '@vidura/core';
import { createEngine } from '../src/host.ts';
import { hearing, type Said } from './read-as.ts';

/** Monday 28 December 2026, ten in the morning. */
async function life() {
  const h = hearing(), e = createEngine({ clock: () => Date.parse('2026-12-28T10:00:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: h.relay }); await e.run({ do: 'connect', source: 'model', on: true });
  const say = async (...acts: Said[]) => { const t = await h.say(e, 'said', ...acts); return e.once('turn', { id: t.id }); }, day = (d: Day) => e.store.between(d, d).filter((x) => x.act === 'do' && x.state !== 'skipped').map((x) => `${e.store.find(x.thing)?.name ?? x.text} ${x.when.start?.slice(11) ?? ''}`.trim());
  return { e, h, say, day, have: async () => (await e.once('haveOwe', {})).have.map((x) => `${x.name} ${x.right}`), things: (role: string) => [...e.store.things()].filter((t) => t.role === role && t.state !== 'dropped') };
}
test('"No, it was Arjun": the other one owes nothing any more, and an Undo turns it back', async () => {
  const l = await life(); await l.say({ do: 'lend', who: 'Asha', sum: '500', kind: 'owed' }); await l.say({ do: 'correct', who: 'Arjun' }); assert.deepEqual(await l.have(), ['Arjun owes you ₹500']); await l.say({ do: 'undo' }); assert.deepEqual(await l.have(), ['Asha owes you ₹500']);
});
test('"Actually every Friday" makes it every Friday, a task, an event and something that repeats already, and an Undo turns it back', async () => {
  const TASK: Said = { do: 'task', what: 'Call the bank', day: '2026-12-31', time: '10:00' }, EVENT: Said = { do: 'event', what: 'Dentist', day: '2026-12-31', time: '10:00' }, GYM: Said = { do: 'event', what: 'Gym', every: 'week', on: [1], day: '2026-12-28', time: '10:00' };
  for (const first of [TASK, EVENT, GYM]) for (const verb of ['correct', 'move'] as const) {
    const l = await life(), name = `${first.what} 10:00`; await l.say(first); const days: Day[] = ['2026-12-31', '2027-01-01', '2027-01-04', '2027-01-08'], at = () => days.map((d) => l.day(d)), was = at(), t = await l.say({ do: verb, of: first.what!, every: 'week', on: [5] }); assert.match(t.line!, /every Friday/, `${verb} ${name}: ${t.line}`);
    assert.deepEqual(at(), [[], [name], [], [name]], `${verb} ${name}`); await l.say({ do: 'undo' }); assert.deepEqual(at(), was, `${verb} ${name}, and back`); l.e.stop();
  }
});
test('"by Friday" is a last day and no place in the day: it stands so in the records and in the answer', async () => {
  const l = await life(), t = await l.say({ do: 'task', what: 'Finish the form', until: '2027-01-01' }); assert.match(t.line!, /Friday/); assert.equal(l.things('task')[0].due?.day, '2027-01-01'); assert.deepEqual(l.day('2027-01-01'), []);
});
test('how often something comes stands on record as it was said', async () => {
  for (const [act, rule] of [[{ every: 'month' }, ['month', 1]], [{ every: 'year', day: '2027-03-05' }, ['month', 12]], [{ every: 'month', each: 3 }, ['month', 3]], [{ every: 'week', on: [2, 5] }, ['week', 1]], [{ every: 'week', each: 2, on: [5] }, ['week', 2]], [{ every: 'week' }, ['week', 1]], [{ every: 'week', each: 2 }, ['week', 2]], [{ every: 'day' }, ['day', 1]], [{ every: 'day', each: 2 }, ['day', 2]]] as [Partial<Said>, [string, number]][]) for (const base of [{ do: 'task', what: 'Call Amma' }, { do: 'spend', what: 'Netflix', sum: '500' }] as Said[]) {
    const l = await life(), t = await l.say({ ...base, ...act }), [r] = l.things('rhythm'); assert.deepEqual([t.state, r?.rule?.freq, r?.rule?.every ?? 1], ['done', ...rule], `${JSON.stringify(act)}: ${t.line}`); if (act.on) assert.deepEqual(r.rule!.on, act.on); if (rule[0] === 'week') assert.ok(r.rule!.on?.length); if (act.day) assert.equal(r.rule!.monthDay, 5); l.e.stop();
  }
});
test('a measure, a payment that comes again and a debt are each forgotten once that was asked, and nothing else is; of a tablet it is asked which, and "Leave it" leaves it', async () => {
  for (const [act, what, left] of [[{ do: 'log', what: 'Weight', n: 64.1, unit: 'kg' }, 'weight', /Weight/], [{ do: 'spend', what: 'Rent', sum: '22000', every: 'month', day: '2027-01-01' }, 'rent', /Rent/], [{ do: 'lend', who: 'Ravi', sum: '500', kind: 'owed' }, 'Ravi owes', /Ravi/]] as [Said, string, RegExp][]) {
    const l = await life(), all = () => JSON.stringify([...l.e.store.haps()].filter((x) => x.act !== 'said').map((x) => x.text).concat(l.things('rhythm').map((r) => r.name))); await l.say(act); await l.say({ do: 'spend', what: 'Dinner', sum: '600' }); assert.match(all(), left); const t = await l.say({ do: 'forget', what }); assert.equal(t.state, 'asking', `${what}: ${t.line}`); assert.match(all(), left, 'nothing goes before the tap');
    await l.e.run({ do: 'choose', turn: t.id, key: t.question!.options.at(-2)!.key }); assert.doesNotMatch(all(), left, `${what}: gone`); assert.match(all(), /Dinner/, 'and nothing else is'); l.e.stop();
  }
  const p = await life(); await p.say({ do: 'med_set', name: 'Metformin', times: ['20:00'] }); const t = await p.say({ do: 'forget', what: 'Metformin' }); assert.match(t.question!.text, /Metformin/); assert.equal(p.things('rhythm').length, 1, 'nothing goes before the tap'); await p.e.run({ do: 'choose', turn: t.id, key: 'leave' }); assert.equal(p.things('rhythm').length, 1);
});
test('one word that is put right never takes the place of a note with a sum in it: the sum stands nowhere else', async () => {
  const l = await life(), NOTE = 'The gardener gets 1200 for each visit'; await l.say({ do: 'note', what: NOTE }); const notes = () => l.things('note').map((t) => t.text ?? t.name);
  const t = await l.say({ do: 'correct', what: 'the plumber' }); assert.equal(t.state, 'kept', t.line); assert.match(notes().join(), /1200/);
});
test('of sentences said in one minute a correction is about the last one, and about no other', async () => {
  const l = await life(); for (let i = 1; i < 7; i++) { await l.say({ do: 'task', what: `Letter ${i}` }); await l.say({ do: 'correct', what: `Parcel ${i}` }); }
  assert.deepEqual(l.things('task').map((t) => t.name).sort(), [1, 2, 3, 4, 5, 6].map((i) => `Parcel ${i}`));
});
