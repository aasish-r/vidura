// A choice that is said as a statement (the owner, 2 January 2027): what it moves is drawn before anything is saved, and what moves nothing is written down at once.
// The acts are written by hand, in the form that the instructions ask for (prompts/act.ts). The real AI has not read the sentence about the phone in this form yet.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host } from '../src/host.ts';
import type { Turn } from '../src/api.ts';
import { hands, type Told } from './hands.ts';

const FILM: Told = { do: 'event', what: 'Film with Asha', who: 'Asha', in: 0 }, PHONE: Told = { do: 'task', kind: 'buy', what: 'Buy the new phone', sum: '40000' };
async function life(empty = false) {
  const h = hands(), t = { now: Date.parse('2026-12-17T16:42:00+05:30') }, o = { relay: h.relay, clock: () => t.now }, e: Host = empty ? createEngine({ ...o, random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' }) : demoEngine(o); if (empty) await e.run({ do: 'connect', source: 'model', on: true });
  const turn = (id: string) => e.once('turn', { id }) as Promise<Turn>, say = async (words: string, ...acts: Told[]) => { h.hear(...acts); const x = await e.say(words); await e.idle(); return turn(x.id); };
  return { e, t, h, say, turn, tap: async (x: Turn, key: string) => { const d = await e.run({ do: 'choose', turn: x.id, key }); await e.idle(); return d; }, plan: () => JSON.stringify([...e.store.haps()].filter((x) => x.act !== 'said').concat([...e.store.things()] as never)), evening: async () => (await e.once('day', { day: '2026-12-17' })).below.map((r) => `${r.time?.from ?? ''} ${r.name}`), track: async () => JSON.stringify(await e.once('track', {})), bell: async () => (await e.once('bell', {})).tasks.filter((r) => r.id.startsWith('look:')).map((r) => `${r.name}, ${r.note}`) };
}
const costs = (x: Turn) => x.futures![0].costs.map((c) => c.text);

test('"Film with Asha tonight, 600 rupees" shows dinner, the call and the money, saves nothing before the tap, and one Undo brings all of it back', async () => {
  const l = await life(), before = l.plan(), x = await l.say('Film with Asha tonight, 600 rupees', { ...FILM, sum: '600' });
  assert.equal(x.state, 'choosing'); assert.equal(x.stated, true); assert.equal(l.h.sent.length, 1, 'one call and no second one'); assert.equal(l.plan(), before, 'nothing is saved by looking');
  assert.equal(x.line, 'Film with Asha, tonight. You gave no hour, so this is drawn for 19:30.');
  assert.deepEqual(costs(x), ["₹600 out of December's Goa fund deposit", 'Dinner, moved to today 18:30', 'Call Amma, moved to Friday 21:00', 'Review: Q4 plan, moved to today 16:45']);
  assert.deepEqual(x.futures!.map((f) => [f.label, f.button]), [['Your plan with it', 'Keep this plan'], ['As it is now', 'Leave my plan as it is']]); assert.ok(x.futures![1].day.some((r) => r.name === 'Dinner' && r.time?.from === '19:30'), 'the evening as it is now stands beside it'); assert.deepEqual(x.futures![1].costs, []);
  assert.ok(!/should/i.test(JSON.stringify(x.futures) + x.line)); assert.deepEqual(await l.bell(), ['Film with Asha, not in your plan yet'], 'not answered, it waits');
  const d = await l.tap(x, 'yes'); assert.ok(d.ok && d.change); assert.deepEqual(await l.bell(), []); const now = await l.evening(); assert.ok(now.includes('19:30 Film with Asha') && now.includes('18:30 Dinner') && !now.some((r) => /Amma/.test(r)), now.join('; '));
  const film = [...l.e.store.haps()].find((r) => r.text === 'Film with Asha')!; assert.equal(film.when.minutes, undefined, 'nobody said how long it takes'); assert.equal(film.state, 'planned'); assert.equal(film.about, 'asha'); assert.ok(film.effects.some((f) => f.n === 60000), 'the sum is money, and no word of the name');
  await l.e.run({ do: 'undo', change: d.change! }); await l.e.idle(); assert.equal(l.plan(), before); assert.equal((await l.turn(x.id)).line, 'Back as it was.');
});
test('"Film with Asha tonight at 7:30": the hour that was said, and no money where none was named', async () => {
  const l = await life(), x = await l.say('Film with Asha tonight at 7:30', { ...FILM, time: '19:30' }); assert.equal(x.state, 'choosing'); assert.equal(x.line, 'Film with Asha, today 19:30. Nothing is saved until you keep it.'); assert.ok(costs(x).some((c) => /Dinner/.test(c)) && costs(x).some((c) => /Amma/.test(c)) && !costs(x).some((c) => /₹/.test(c)));
});
test('the plan stays as it is: nothing is written, and that is said', async () => {
  const l = await life(), before = l.plan(), x = await l.say('Film with Asha tonight at 7:30', { ...FILM, time: '19:30' }), d = await l.tap(x, 'no'); assert.equal(d.line, 'Nothing changes, and “Film with Asha” is not in your plan.'); assert.equal(l.plan(), before); assert.deepEqual(await l.bell(), []);
});
test('"I\'m buying the new phone, 40,000" shows what it takes from the goal. Kept, it is on the list, and it is spent only once it is ticked', async () => {
  const l = await life(), before = l.plan(), x = await l.say("I'm buying the new phone, 40,000", PHONE); assert.equal(x.state, 'choosing'); assert.equal(l.h.sent.length, 1); assert.equal(l.plan(), before);
  assert.deepEqual(costs(x), ["₹15,000 out of December's Goa fund deposit", "₹15,000 out of January's Goa fund deposit", "₹10,000 out of February's Goa fund deposit"]); assert.equal(x.futures![0].next, 'Goa fund: ₹80,000 by 14 March, and not ₹1,20,000.');
  const spent = () => [...l.e.store.haps()].filter((r) => r.act === 'do' && r.state === 'done' && r.effects.some((f) => f.n === 4_000_000)).length; const d = await l.tap(x, 'yes'); assert.match(d.line!, /on your list, and counts as spent once you tick it/); assert.equal(spent(), 0); assert.match(await l.track(), /What is planned for Goa fund is ₹40,000 short/, 'the goal says what it lost');
  const phone = [...l.e.store.things('task')].find((t) => /new phone/.test(t.name))!; assert.equal(phone.state, 'open'); assert.ok((l.e.store.get('dep1') as Happening).effects.every((f) => f.n === 0), 'the deposit gave way');
  await l.e.run({ do: 'undo', change: d.change! }); await l.e.idle(); assert.equal(l.plan(), before);
  const y = await l.say("I'm buying the new phone, 40,000", PHONE); await l.tap(y, 'yes'); await l.e.run({ do: 'tick', id: [...l.e.store.things('task')].find((t) => /new phone/.test(t.name) && t.state === 'open')!.id, done: true }); await l.e.idle(); assert.equal(spent(), 1, 'ticked, it is paid, once');
});
test('"I bought a phone for 40,000" is money that is spent, as it was', async () => { const l = await life(), x = await l.say('I bought a phone for 40,000', { do: 'spend', what: 'Phone', sum: '40000' }); assert.equal(x.state, 'done'); assert.ok(x.change); assert.equal(x.became[0].right, '₹40,000'); });
test('"Pay the electricity bill, 1,800, by Friday": the sum is said once', async () => {
  const l = await life(), x = await l.say('Pay the electricity bill, 1,800, by Friday', { do: 'task', what: 'Pay the electricity bill', sum: '1800', until: '2026-12-25' }); assert.equal(x.line, 'Pay the electricity bill, ₹1,800, by Fri 25.');
});
test('"Pay the electricity bill, 1,800, by Friday", and the bill is on the list already: it gets its sum and its last day, is paid once it is ticked, and Undo takes both off', async () => {
  const l = await life(true); await l.say('Pay the electricity bill', { do: 'task', what: 'Pay the electricity bill' }); const bill = () => [...l.e.store.things('task')].filter((t) => /electricity/.test(t.name) && !t.gone), is = bill()[0].id, paid = () => [...l.e.store.haps()].filter((r) => r.act === 'do' && r.state === 'done').flatMap((r) => r.effects).filter((f) => f.kind === 'moves' && f.n! > 0).map((f) => f.n);
  const x = await l.say('Pay the electricity bill, 1,800, by Friday', { do: 'move', what: 'Pay the electricity bill', of: 'Pay the electricity bill', sum: '1800', until: '2026-12-25' }); assert.equal(x.line, 'Pay the electricity bill, ₹1,800, by Fri 25.'); assert.deepEqual(bill().map((t) => [t.id, t.name, t.due?.day]), [[is, 'Pay the electricity bill, ₹1,800', '2026-12-25']]); assert.deepEqual(paid(), []);
  await l.say('The electricity bill is 2,000', { do: 'move', what: 'electricity bill', of: 'Pay the electricity bill', sum: '2000' }); assert.equal(bill()[0].name, 'Pay the electricity bill, ₹2,000', 'a new sum takes the place of the old one');
  await l.e.run({ do: 'tick', id: is, done: true }); await l.e.idle(); assert.deepEqual(paid(), [200_000]); await l.e.run({ do: 'tick', id: is, done: false }); await l.e.idle(); assert.deepEqual(paid(), []);
  const y = await life(true); await y.say('Pay the electricity bill', { do: 'task', what: 'Pay the electricity bill' }); const z = await y.say('1,800, by Friday', { do: 'move', what: 'electricity bill', of: 'Pay the electricity bill', sum: '1800', until: '2026-12-25' }); await y.e.run({ do: 'undo', change: z.change! }); const t = [...y.e.store.things('task')][0]; assert.deepEqual([t.name, t.due, t.does], ['Pay the electricity bill', undefined, undefined]);
});
test('what moves nothing is written down at once: a free hour, hours of work, a sum where no goal is saved for, and every one of them in an empty app', async () => {
  const l = await life(); for (const [words, act] of [['Lunch with Kiran on Sunday at one', { do: 'event', what: 'Lunch with Kiran', who: 'Kiran', time: '13:00', in: 3 }], ['Meeting with Kiran on Monday at 3', { do: 'event', what: 'Meeting with Kiran', who: 'Kiran', time: '15:00', in: 4 }], ['Amma is coming on Saturday', { do: 'event', what: 'Amma is coming', in: 2 }]] as [string, Told][]) { const x = await l.say(words, act); assert.equal(x.state, 'done', words); assert.ok(x.change, words); }
  for (const [words, act] of [['Film with Asha tonight, 600 rupees', { ...FILM, sum: '600' }], ['Film with Asha tonight at 7:30', { ...FILM, time: '19:30' }], ["I'm buying the new phone, 40,000", PHONE]] as [string, Told][]) { const m = await life(true), x = await m.say(words, act); assert.equal(x.state, 'done', words); assert.ok(x.change); assert.ok(![...m.e.store.haps()].some((r) => r.act === 'do' && r.state === 'done'), 'nothing is counted as spent'); await m.e.run({ do: 'undo', change: x.change! }); await m.e.idle(); assert.equal((await m.turn(x.id)).line, 'Back as it was.'); }
});
test('what was pinned to its hour never moves: it is named, and the person decides', async () => {
  const l = await life(); await l.say('Dentist on Monday at 4', { do: 'event', what: 'Dentist', time: '16:00', in: 4 }); const x = await l.say('Coffee with Kiran on Monday at 4', { do: 'event', what: 'Coffee with Kiran', who: 'Kiran', time: '16:00', in: 4 }); assert.equal(x.state, 'choosing'); assert.deepEqual(costs(x), ['Dentist is at the same hour']); await l.tap(x, 'yes'); const day = (await l.e.once('day', { day: '2026-12-21' })).below.map((r) => `${r.time?.from ?? ''} ${r.name}`); assert.ok(day.includes('16:00 Dentist') && day.includes('16:00 Coffee with Kiran'));
});
test('on a hard day, beside something else, and for somebody without help with choices it is written down as it was', async () => {
  const l = await life(), x = await l.say('Film with Asha tonight at 7:30, and buy milk', { ...FILM, time: '19:30' }, { do: 'task', what: 'Buy milk' }); assert.equal(x.state, 'done'); assert.equal(x.became.length, 2);
  const h = hands(), e = demoEngine({ relay: h.relay, weighs: () => false }); h.hear({ ...FILM, time: '19:30' }); assert.equal((await e.say('Film with Asha tonight at 7:30')).state, 'done');
});
test('what was drawn and is not true any more is drawn again, and nothing is written', async () => {
  const l = await life(), x = await l.say('Film with Asha tonight at 7:30', { ...FILM, time: '19:30' }), call = [...l.e.store.haps()].find((r) => /^call/.test(r.id))!; await l.e.run({ do: 'move', id: call.id, day: '2026-12-19' }); const before = l.plan(), d = await l.tap(x, 'yes'); assert.equal(d.ok, false); assert.equal(l.plan(), before); assert.equal(d.line, 'Your day has changed since. Here it is as it stands now.');
});
