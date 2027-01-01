// The page with every medicine, now and earlier (the owner, 1 January 2027, docs/decisions/255): one's own first, and each other person behind a tap with their name.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, life } from './acted.ts';

const M = { medicine: 'yes' } as const, set = (name: string, more: Act = {}): Act => ({ do: 'task', ...M, name, times: ['08:00'], every: 'day', ...more }), needed = (name: string, more: Act = {}): Act => ({ do: 'task', ...M, name, needed: true, ...more });
const page = async () => {
  const l = await life('2026-09-12T07:00'), say = (...acts: Act[]) => l.say(JSON.stringify(acts), acts); await say(set('Zorvex', { dose: '20 mg' })); await say(needed('Dolmar', { dose: '1 tablet' })); await say({ do: 'remember', what: 'I am allergic to penicillin' }); await say({ do: 'remember', what: 'Amma is allergic to peanuts', who: 'Amma' });
  l.to('2026-11-03T07:00'); await say({ do: 'move', ...M, of: 'Zorvex, 20 mg', dose: '40 mg', times: ['08:00', '20:00'] }); await say(set('Pantorin', { kind: 'past', dose: '1 tablet', times: ['07:30'], from: '2025-03-01', until: '2025-05-31', what: 'The doctor said it has done its work' })); await say({ do: 'task', ...M, kind: 'past', name: 'Lervo' }); await say(set('Telvana', { whose: 'Amma', dose: '80 mg', times: ['21:00'] })); return { l, say };
};
const told = (all: { name: string; amount?: string; often: string; since: string; before?: string[]; words?: string; later?: string }[]) => all.map((m) => [m.name, m.amount, m.often, m.since, m.later, ...m.before ?? [], m.words].filter(Boolean).join(' | '));

test('what is taken now stands first, with how it was before under it, then what was taken earlier, each with its dates, and what nobody said is unknown', async () => {
  const { l } = await page(), v = await l.e.once('medicines', {}); assert.equal(v.title, 'Medicines');
  assert.deepEqual(told(v.now), ['Zorvex | 40 mg | Every day at 08:00 and 20:00 | since 3 Nov 2026 | 20 mg, every day at 08:00, 12 Sep to 2 Nov 2026', 'Dolmar | 1 tablet | Only when needed']);
  assert.deepEqual(told(v.earlier), ['Pantorin | 1 tablet | Every day at 07:30 | Mar to May 2025 | The doctor said it has done its work', 'Lervo | amount unknown | dates unknown']);
  assert.deepEqual((await l.e.once('health', {})).medicines.map((r) => [r.name, r.note, r.go?.to]), [['Medicines', '2 now, 2 earlier', 'medicines']]);
});
test("somebody else's stand behind a tap with their name, and never on one's own page; what each must not have stands on their own page alone", async () => {
  const { l } = await page(), v = await l.e.once('medicines', {}), [amma] = v.others; assert.deepEqual(v.others.map((r) => [r.name, r.right]), [['Amma', '1 now']]); assert.deepEqual(v.warn.map((r) => r.name), ['I am allergic to penicillin']); assert.doesNotMatch(JSON.stringify([v.now, v.earlier]), /Telvana/);
  const a = await l.e.once('medicines', { about: amma.id }); assert.equal(a.title, "Amma's medicines"); assert.deepEqual(told(a.now), ['Telvana | 80 mg | Every day at 21:00 | since 3 Nov 2026']); assert.deepEqual([a.others, a.earlier, a.warn.map((r) => r.name)], [[], [], ['Amma is allergic to peanuts']]);
});
test('a change that is still to come stands there with its day, one that is stopped goes down to the earlier ones, and with none it says so', async () => {
  const empty = await (await life('2026-09-12T07:00')).e.once('medicines', {}); assert.deepEqual([empty.now, empty.earlier, empty.line], [[], [], 'You have told me no medicine yet.']);
  const { l, say } = await page(); await say({ do: 'move', ...M, of: 'Zorvex, 40 mg', times: ['09:00'], from: '2026-11-10' }); assert.equal((await l.e.once('medicines', {})).now[0].later, 'From Tue 10 on at 09:00.');
  l.to('2026-11-20T10:00'); await say({ do: 'drop', ...M, of: 'Zorvex, 40 mg' }); const v = await l.e.once('medicines', {}); assert.deepEqual(v.now.map((m) => m.name), ['Dolmar']); assert.match(told(v.earlier)[0], /^Zorvex \| 40 mg \| Every day at 09:00 \| 10 Nov to 19 Nov 2026 \| every day at 08:00 and 20:00, 3 Nov to 9 Nov 2026 \| 20 mg, every day at 08:00, 12 Sep to 2 Nov 2026$/);
});
test('"I took it" on the page of one that is taken when needed writes one dose down for now, twice in a minute is once, and it has its Undo; one with hours has no such button', async () => {
  const { l } = await page(), v = await l.e.once('medicines', {}), [zorvex, dolmar] = v.now; assert.equal((await l.e.once('line', { id: zorvex.id })).needed, undefined); assert.equal((await l.e.once('line', { id: dolmar.id })).needed, 'I took it');
  const marks = () => l.haps().filter((h) => h.state === 'done' && h.text?.startsWith('Dolmar')).length, d = await l.e.run({ do: 'tick', id: dolmar.id, done: true }); await l.e.run({ do: 'tick', id: dolmar.id, done: true }); assert.equal(marks(), 1); assert.equal((await l.e.once('medicines', {})).now[1].since, 'last marked 3 Nov 2026'); await l.undo(d); assert.equal(marks(), 0);
  l.to('08:00'); await l.e.run({ do: 'tick', id: dolmar.id, done: true }); l.to('12:00'); await l.e.run({ do: 'tick', id: dolmar.id, done: true }); assert.equal(marks(), 2);
  // Opened again it was not taken, and it was never due: nothing waits for a mark.
  for (const r of (await l.e.once('line', { id: dolmar.id })).doses!) await l.e.run({ do: 'tick', id: r.id, done: false }); assert.equal(marks(), 0); assert.doesNotMatch(JSON.stringify(await l.e.once('day', { day: '2026-11-03' as never })), /Dolmar/);
});
