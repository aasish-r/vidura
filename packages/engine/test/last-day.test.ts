// Something with a last day and no hour of its own (#143). It once was weighed as ninety minutes on the morning of that day: "There is time for it", about fourteen hours of work.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life as begin, type Life } from './acted.ts';

const LAST = '2026-12-24', life = async () => { const l = await begin('2026-12-17T10:00'); await l.say("Ravi's draft by Saturday", [{ do: 'task', what: "Ravi's draft", until: '2026-12-19' }]); return l; }, tasks = (l: Life) => l.e.store.things('task').filter((t) => t.state !== 'dropped').map((t) => [t.name, t.minutes, t.guessed?.join() ?? '', t.due?.day ?? '']);

test('a choice with a last day is not weighed as ninety minutes: their days are shown, and keeping them keeps the hours that were said', async () => {
  for (const act of [{ do: 'choice', what: 'Meridian website', kind: 'go', n: 14, unit: 'h', until: LAST }, { do: 'choice', what: 'Meridian website', kind: 'go', n: 840, unit: 'min', until: LAST }] as Act[]) {
    const l = await life(), t = await l.say('Should I take on the Meridian website, 14 hours, due the 24th?', [act]); assert.equal(t.shows?.view, 'ahead', t.line); assert.equal(t.futures, undefined); const v = await l.e.once('ahead', { turn: t.id }); assert.doesNotMatch(v.line, /There is time/); assert.equal(v.hours!.value, '14'); assert.equal(tasks(l).length, 1, 'nothing is saved by asking');
    await l.e.run({ do: 'choose', turn: t.id, key: v.keep!.key }); await l.e.idle(); assert.deepEqual(tasks(l).at(-1), ['Meridian website', 840, '', LAST]); await l.undo(await l.turn(t.id)); assert.equal(tasks(l).length, 1, 'and one Undo takes it back');
  }
});
test('no hours were said, and it is taken on: they are asked for, and nothing is saved with a guess', async () => {
  const l = await life(), t = await l.say('Should I take on the Acme website, due the 24th?', [{ do: 'choice', what: 'Take on the Acme website', kind: 'go', until: LAST }]), v = await l.e.once('ahead', { turn: t.id }); assert.match(v.line, /^About how long will it take\?/); assert.equal(v.keep, undefined); assert.equal(tasks(l).length, 1);
});
test('something on record that has a length, asked about with a last day, is not put on today either', async () => {
  const l = await life(); await l.say('Write the report, 3 hours', [{ do: 'task', what: 'Write the report', n: 3, unit: 'h' }]); const was = tasks(l); for (const act of [{ do: 'choice', of: 'Write the report', what: 'Write the report', kind: 'go', until: '2026-12-19' }, { do: 'choice', what: 'Repair the fence', kind: 'go', until: LAST }] as Act[]) { const t = await l.say('Should I write the report by Saturday?', [act]); assert.equal(t.futures, undefined); assert.doesNotMatch(t.line ?? '', /There is time/); assert.deepEqual(tasks(l), was); }
});
test('a task keeps the hours that were said, each act its own, and without them it has no length, and none is guessed (234)', async () => {
  const l = await life(); await l.say('x', [{ do: 'task', what: 'Zeta website', n: 14, unit: 'h', until: LAST }, { do: 'task', what: 'Paint the balcony', n: 90, unit: 'min' }, { do: 'task', what: 'Buy milk' }]); assert.deepEqual(tasks(l).slice(1), [['Zeta website', 840, '', LAST], ['Paint the balcony', 90, '', ''], ['Buy milk', undefined, '', '']]);
});
test('what has its own hour or day is weighed as before, now with the length that was said', async () => {
  const l = await life(); for (const [act, to] of [[{ do: 'choice', what: 'Go to the film', kind: 'go', day: '2026-12-18', time: '20:00' }, '20:00'], [{ do: 'choice', what: 'Help Kiran', kind: 'go', who: 'Kiran', day: '2026-12-19', n: 5, unit: 'h' }, '15:00']] as [Act, string][]) { const t = await l.say('Shall I?', [act]); assert.equal(t.state, 'choosing'); assert.ok(JSON.stringify(t.futures).includes(to), JSON.stringify(t.futures)); }
});
