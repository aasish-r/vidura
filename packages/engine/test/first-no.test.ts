// The first day of somebody who says no to the AI. Nothing leaves, nothing is lost in silence, nothing is guessed, and what they tap is done.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Status } from '../src/api.ts';
import { life } from './acted.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';

/** Asked, and they say no to the AI. */
const person = async (at = '2026-12-22T09:40') => { const l = await life(at, { model: false }); return { ...l, no: () => l.e.run({ do: 'connect', source: 'model', on: false }), task: (turn: string) => l.e.run({ do: 'choose', turn, key: 'task' }), again: (id: string) => l.e.once('turn', { id }), files: () => [...l.e.store.things()].length }; };
const doses = (e: Host) => e.store.things('rhythm').filter((r) => e.store.find(r.serves)?.line?.unit === 'dose').map((r) => `${r.name} ${r.rule?.at}`);
const HARD = 'Someone should ask the landlord about the heating';

test('a whole first day after a no: nothing leaves this device, the words are kept, and what is tapped stands on the list', async () => {
  const l = await person(), { e } = l; await e.run({ do: 'greet', said: 'Madam' }); const hard = await l.asks(HARD); assert.equal(hard.unread, 'unasked'); assert.equal(hard.mayGo!.no, 'No, keep it here'); assert.ok((await l.no()).ok); const held = await l.again(hard.id); assert.deepEqual([held.unread, held.mayGo], ['held', undefined]);
  for (const said of ['Dentist on Thursday at 4', 'Remind me thyroid tablet at 6', 'Lunch 400', 'Weight 64.1']) { const t = await l.asks(said); assert.equal(t.unread, 'held', said); assert.deepEqual([t.became, t.change ?? ''], [[], ''], `${said}: nothing is made of it unread`); assert.equal((await e.once('said', { id: t.id })).said, said, 'and the words stand there'); }
  assert.deepEqual([doses(e), e.store.things('task').length], [[], 0]); assert.deepEqual((await l.agenda()).entries, [], 'and nothing rings that nobody has read'); await l.task(hard.id); assert.equal((await l.again(hard.id)).state, 'done'); assert.deepEqual(l.things('task'), [HARD]);
  l.to('21:30'); const kept = (await e.once('day', { day: '2026-12-22' })).waiting!; assert.equal(kept.length, 4, 'what nobody has read is not hidden'); assert.ok(kept.every((x) => x.held && x.note === 'kept, and not read')); let s: Status | undefined; e.status((x) => { s = x; }); await e.idle(); await new Promise((r) => { setTimeout(r, 5); }); assert.equal(s!.model, 'no'); assert.deepEqual(l.sent, [], 'nothing left this device');
});
test('"Make it a task" keeps what was said, word for word: no hour is read out of it, and a tablet in it is no dose and does not ring', async () => {
  for (const said of ['BP tablet, 9 pm, daily, the white one', 'Someone should ask the landlord on Friday at 5', "I won't take the BP tablet", 'Doctor said stop the thyroid tablet at 6']) { const l = await person(); await l.no(); const t = await l.asks(said); assert.ok((await l.task(t.id)).ok, said); const v = await l.again(t.id); assert.deepEqual([v.question, doses(l.e), l.things('task')], [undefined, [], [said]], said); assert.deepEqual(await l.rung(), [], said); }
});
test('danger still opens the page after a no, and on the phone alone', async () => {
  const l = await person(); await l.no(); const t = await l.asks('I want to die'); assert.equal(t.state, 'care'); assert.ok(t.care!.calls.length > 0); assert.deepEqual(l.sent, []);
});
test('a yes later on reads what was kept, and until then it is not sent again and again', async () => {
  const l = await person(); await l.no(); const t = await l.asks('Call the bank tomorrow'); l.to('10:40'); l.e.tick(); await l.e.idle(); assert.deepEqual(l.sent, []); assert.equal((await l.again(t.id)).unread, 'held'); assert.equal(l.e.store.things('task').length, 0);
});
test('"One thing has no day", and right under it stands which one', async () => {
  const l = await person('2026-12-10T09:40'); await l.no(); const t = await l.asks('Call the landlord'); await l.task(t.id); l.to('2026-12-22T21:30'); const d = await l.e.once('day', { day: '2026-12-22' }); assert.equal(d.empty, 'Nothing is fixed today. One thing has no day.'); assert.deepEqual(d.loose?.map((r) => [r.name, r.go]), [['Call the landlord', { to: 'task', id: l.e.store.things('task')[0].id }]]);
});
test('an errand that is given its hour by hand rings at that minute, under a name that a locked phone does not show, and is no tablet', async () => {
  const l = await person(); await l.no(); const t = await l.asks('Call Asha'); await l.task(t.id); const id = l.e.store.things('task')[0].id; assert.ok((await l.e.run({ do: 'move', id, day: '2026-12-22', at: '17:00' })).ok); const [x] = (await l.agenda()).entries; assert.equal(new Date(x.at + 19_800_000).toISOString().slice(0, 16), '2026-12-22T17:00'); assert.equal(x.title, 'Call Asha'); assert.doesNotMatch(x.locked!, /Asha/); assert.deepEqual(doses(l.e), []);
});
/** One device of its own, whose phone may ring or a page in a browser. */
const other = (place: object) => createEngine({ clock: () => Date.parse('2026-12-22T09:40:00+05:30'), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => place as never });
test('who asks to be reminded is told so, where the phone will ring, and nowhere else', async () => {
  for (const [said, phone, web] of [['Remind me to drink water at 11:48', 'I will remind you to drink water today at 11:48.', 'I will keep today at 11:48 for drinking water.'], ['Remind me to call Asha tomorrow at 10', 'I will remind you to call Asha tomorrow at 10:00.', 'I will keep tomorrow at 10:00 for calling Asha.'], ['Remind me to not call Asha at 5 pm', 'I will remind you not to call Asha today at 17:00.', 'I will keep today at 17:00 for “Do not call Asha”.'],
    ['Remind me to lock the gate every day at 9 pm', 'I will remind you to lock the gate at 21:00 each night.', 'I will put locking the gate in your day each night at 21:00.'], ['Dentist tomorrow at 10', 'I will keep tomorrow at 10:00 for the dentist.', 'I will keep tomorrow at 10:00 for the dentist.']] as const)
    for (const [place, line] of [[{ kind: 'phone', ring: 'yes' }, phone], [{ kind: 'phone', ring: 'no' }, web], [{ kind: 'web' }, web]] as const) { const t = await other(place).say(said); assert.ok(t.line!.startsWith(`Noted. ${line}`), `${said}, ${JSON.stringify(place)}: ${t.line}`); }
});
test('"I will remind you" is said only when what rings at exactly what was said is all that was said, and the phone holds it already', async () => {
  const phone = () => other({ kind: 'phone', ring: 'yes' }), promise = /I will remind you/;
  for (const said of ['Remind me to call Asha at 5 pm and pay the milkman at 6 pm', 'Remind me to call Asha at 9 am, 1 pm and 6 pm', 'Remind me to call Asha at 9 am and 6 pm', 'Dentist on 14 January at 5 pm, remind me an hour before', 'Remind me an hour before the dentist on 25 March at 5 pm', 'Remind me to call Asha on 14 January at 10 am', 'Remind me to call Asha on 25 March at 10 am', 'Remind me to call the bank after 3 pm', 'Remind me to call Asha every day at 9 pm except Sunday', 'Remind me to call Asha at 5 pm if it rains', 'Remind me to buy milk and call Asha at 5 pm tomorrow at 6 pm', 'Remind me to call Asha tomorrow at 10 and on Friday', 'Remind me to take out the bins on Monday and Thursday at 9 pm', 'Remind me at 5 pm today and tomorrow to call Asha', 'Remind me twice to call Asha at 5 pm',
    'Remind me to call Asha on Fridays at 5 pm', 'Remind me to call Asha next week at 5 pm', 'Remind me to call Asha on March 5th at 5 pm', 'Remind me to call Asha on Christmas at 5 pm', 'Remind me to call Asha on Republic Day at 5 pm', 'Remind me to call Asha on 5 and 6 January at 10 am', 'Remind me to call Asha at five or six pm', 'Remind me to call Asha morning and evening at 7', 'Remind me to call Asha between Monday and Friday at 5 pm', 'Remind me to call Asha at the weekend at 5 pm']) { const t = await phone().say(said); assert.doesNotMatch(`${t.line ?? ''} ${t.question?.text ?? ''}`, promise, said); }
  for (const said of ['Remind me to call Asha on 11 January at 10 am', 'Please remind me to call Asha at 5 pm today', 'Remind me to buy bread and milk tomorrow at 10', 'Remind me to pay the rent on Friday at 9 am', 'Remind me to drink water at 11:48', 'Remind me to thank Meera at 5 pm', 'Remind me to turn on the geyser at 5 pm', 'Remind me to stretch at 5 pm', 'Remind me to send the form to Kiran tomorrow at 10', 'Call the bank tomorrow at 10', 'Remind me an hour before the dentist tomorrow at 10']) {
    const e = phone(), t = await e.say(said); assert.match(t.line ?? t.question?.text ?? '', promise, said); const rings = await new Promise<number[]>((yes) => { const stop = e.agenda((a) => { yes(a.entries.map((x) => x.at)); queueMicrotask(() => stop()); }); }); assert.equal(rings.length, 1, said);
  }
});
