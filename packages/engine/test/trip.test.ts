// "Asha is getting married in Jaipur on Friday. I'm going, Thursday to Saturday, 40,000." One sentence is one choice: one view with a line for each thing it moves, one Keep and one Undo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Happening } from '@vidura/core';
import { SAID, WEDDING, wedding, week } from './wedding.ts';
import type { Told } from './hands.ts';

const lines = (v: { lines?: { spoken: string }[] }) => (v.lines ?? []).map((x) => x.spoken), money = (v: { lines?: { area: string; spoken: string; more?: string; ask?: string }[] }) => (v.lines ?? []).filter((x) => x.area === 'money');
const spent = (w: Awaited<ReturnType<typeof wedding>>) => [...w.e.store.haps()].flatMap((h: Happening) => (h.state === 'planned' && h.thing !== 'deposit' ? h.effects.filter((e) => e.kind === 'moves' && e.n! > 0).map((e) => [h.when.day, e.n]) : []));

test('the whole sentence opens one view, in one call, and nothing is saved by it: the launch page comes forward, and Goa has both of its dates', async () => {
  const w = await wedding(), was = w.plan(), t = await w.say(); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: t.id } }); assert.equal(w.h.sent.length, 1); assert.equal(w.plan(), was); const v = await w.see(t.id);
  assert.equal(v.status, 'Nothing is saved yet'); assert.match(v.line, /^For Jaipur, the launch page has to be ready on Wednesday 10, and Goa waits until 1 May\./);
  const all = lines(v); for (const x of ['Work: Launch page, from Fri 12 to Wed 10.', 'Work: Two other tasks, Mon 15.', 'Money: Goa reached, from 1 Mar to 1 May.']) assert.ok(all.includes(x), `${x}: ${all.join(' | ')}`);
  const launch = v.lines!.find((x) => x.name === 'Launch page')!; assert.equal(launch.more, '12 hours in all. The 6 hours from Thursday and Friday go to Tuesday and Wednesday. Promised for Friday 12.');
  assert.match(money(v)[0].more!, /^₹40,000 comes out of the next deposits: ₹20,000 on 1 Mar and ₹20,000 on 1 Apr\. The ₹1,00,000 you have stays\. 1 May is still before 31 May, the day you set\./);
  assert.equal(v.leave?.label, 'Leave my plan as it is'); assert.doesNotMatch(JSON.stringify(v), /should|better|sorry/i);
});
test('kept, the wedding stands on Friday, the days away are once on each day, the money once, and one Undo brings all of it back', async () => {
  const w = await wedding(), was = w.plan(), t = await w.say(), d = await w.tap(t.id, (await w.see(t.id)).keep!.key); assert.equal(d.ok, true);
  assert.ok(w.day(12).includes("Asha's wedding in Jaipur")); for (const n of [11, 12, 13]) assert.equal(w.day(n).filter((x) => x === 'Jaipur').length, 1); assert.ok(!w.day(11).some((x) => /Work|Launch/.test(x))); assert.ok(!w.day(14).includes('Jaipur'));
  assert.deepEqual(spent(w), [['2027-02-11', 4_000_000]]); assert.equal([...w.e.store.haps()].find((h) => h.text === "Asha's wedding in Jaipur")!.about, 'asha');
  for (const m of ['2027-03-01', '2027-04-01']) assert.ok(w.e.store.between(m as never, m as never).filter((h) => h.thing === 'deposit').every((h) => h.effects.every((e) => Math.abs(e.n!) === 0)), m);
  for (const d of ['2027-02-11', '2027-02-12', '2027-02-13']) assert.equal((await w.e.once('day', { day: d as never })).today.filter((r) => r.name === 'Jaipur').length, 1, `${d}: on her own day, also where the money is`);
  const v = await w.see(t.id); assert.equal(v.status, 'Saved'); assert.ok(lines(v).includes('Money: Goa reached, from 1 Mar to 1 May.'));
  assert.equal((await w.e.run({ do: 'undo', change: d.change! })).ok, true); assert.equal(w.plan(), was); assert.equal((await w.see(t.id)).status, 'Nothing is saved yet');
});
test('the plan is left as it is: nothing is written, and it can be opened again', async () => {
  const w = await wedding(), was = w.plan(), t = await w.say(); assert.equal((await w.tap(t.id, 'leave')).ok, true); assert.equal(w.plan(), was); assert.equal((await w.see(t.id)).kept!.text, 'Nothing was added.'); await w.tap(t.id, 'open'); assert.equal((await w.see(t.id)).kept, undefined);
});
test('the money is counted once, whichever of the two it was given with', async () => {
  for (const acts of [[{ ...WEDDING[0], sum: '40000' }, { ...WEDDING[1], sum: undefined }], [{ ...WEDDING[0], sum: '40000' }, WEDDING[1]], [WEDDING[1], WEDDING[0]]] as Told[][]) {
    const w = await wedding(), t = await w.say(SAID, acts.map((a) => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined)) as Told)); assert.ok(t.shows); await w.tap(t.id, (await w.see(t.id)).keep!.key); assert.deepEqual(spent(w), [['2027-02-11', 4_000_000]]);
  }
});
test('days away with work and no money, and with money and no work', async () => {
  const w = await wedding(week(['money'])), t = await w.say("I'm in Pune Thursday and Friday", [{ do: 'event', kind: 'go', what: 'Pune', in: 3, to: 4 }]), v = await w.see(t.id); assert.ok(lines(v).includes('Work: Launch page, from Fri 12 to Wed 10.')); assert.deepEqual(money(v), []);
  const m = await wedding(week(['work', 'home', 'own'])), u = await m.say(); assert.deepEqual(lines(await m.see(u.id)), ['Money: Goa reached, from 1 Mar to 1 May.']);
});
test('whom they go to may be named beside the days: "visiting Amma" is away as well, and its money is counted', async () => {
  const w = await wedding(), t = await w.say("We're visiting Amma from Saturday to Tuesday, train and gifts 12,000", [{ do: 'event', kind: 'go', what: 'Visiting Amma', who: 'Amma', sum: '12000', in: 5, to: 8 }]); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: t.id } }); await w.tap(t.id, (await w.see(t.id)).keep!.key);
  assert.deepEqual(spent(w), [['2027-02-13', 1_200_000]]); assert.ok(!w.day(15).includes('Work')); assert.ok(w.day(16).includes('Visiting Amma'));
});
test('what they go for may take more than one of the days: a training on Thursday and Friday stands on both, and Undo takes both back', async () => {
  const w = await wedding(), was = w.plan(), t = await w.say("I'm in Pune on Thursday and Friday for a training", [{ do: 'event', what: 'Training in Pune', in: 3, to: 4 }, { do: 'event', kind: 'go', what: 'Pune', in: 3, to: 4 }]), d = await w.tap(t.id, (await w.see(t.id)).keep!.key);
  for (const n of [11, 12]) assert.equal(w.day(n).filter((x) => x === 'Training in Pune').length, 1, String(n)); assert.ok(!w.day(13).includes('Training in Pune')); await w.e.run({ do: 'undo', change: d.change! }); assert.equal(w.plan(), was);
});
test('a visit of some days is said back with its first and its last day', async () => {
  const w = await wedding(), SEEN = { do: 'event', what: 'Amma is coming', who: 'Amma', in: 3, to: 5 } as const; await w.say('Buy milk', [{ do: 'task', what: 'Buy milk' }]); assert.equal((await w.say('Amma is coming from Thursday to Saturday.', [SEEN])).line, 'Amma is coming, Thu 11 to Sat 13.'); for (const n of [11, 12, 13]) assert.ok(w.day(n).includes('Amma is coming'));
});
test('in an empty app nothing gives way, so it is written down at once: the days and the money once, the wedding on Friday, and one Undo', async () => {
  const w = await wedding([]), t = await w.say(); assert.equal(t.shows, undefined); assert.equal(t.line, "Jaipur, ₹40,000, Thu 11 to Sat 13. Asha's wedding in Jaipur, Fri 12."); assert.deepEqual(w.day(12).sort(), ["Asha's wedding in Jaipur", 'Jaipur']); assert.deepEqual(spent(w), [['2027-02-11', 4_000_000]]);
  await w.e.run({ do: 'undo', change: t.change! }); assert.deepEqual([11, 12, 13].flatMap((n) => w.day(n)), []);
});
test('of two goals nobody knows which gives way: it is asked in the view, and only the one that is picked moves', async () => {
  const other = week(['work', 'home', 'own']).flatMap((r) => { const x = r as { id: string; does?: { thing: string }[] }; return x.id === 'goa' ? [{ ...r, id: 'bike', name: 'Bicycle' }] : x.id === 'fund' ? [{ ...r, id: 'bikes', parent: 'bike', name: 'Bicycle fund' }] : x.id === 'deposit' ? [{ ...r, id: 'deposit2', serves: 'bike', name: 'Bicycle deposit', does: x.does!.map((e) => (e.thing === 'fund' ? { ...e, thing: 'bikes' } : e)) }] : []; });
  const w = await wedding([...week(['work', 'home', 'own']), ...other]), t = await w.say(); assert.deepEqual(t.shows, { view: 'ahead', in: { turn: t.id } }); const ask = money(await w.see(t.id)).find((x) => x.ask) as { ask?: string; ways?: { key: string; label: string }[] };
  assert.equal(ask.ask, '₹40,000: which goal gives way for it?'); assert.deepEqual(ask.ways!.map((x) => x.label), ['Bicycle fund', 'Goa fund']); assert.ok(!lines(await w.see(t.id)).some((x) => /reached/.test(x)), 'none is taken before it is said');
  await w.tap(t.id, ask.ways![0].key); const v = await w.see(t.id); assert.ok(lines(v).includes('Money: Bicycle reached, from 1 Mar to 1 May.')); await w.tap(t.id, v.keep!.key);
  const on = (id: string) => w.e.store.between('2027-03-01' as never, '2027-03-01' as never).find((h) => h.thing === id)!.effects.map((e) => Math.abs(e.n!)); assert.deepEqual(on('deposit2'), [0, 0]); assert.deepEqual(on('deposit'), [2_000_000, 2_000_000]);
});
test('a goal that is not reached by its day any more says what there would be, and no verdict', async () => {
  const w = await wedding(week(['work', 'home', 'own']).map((r) => ((r as { id: string }).id === 'fund' ? { ...r, target: { value: 12_000_000, by: '2027-04-15', since: '2026-09-01', start: 0 } } : r))), t = await w.say(), [goal] = money(await w.see(t.id)); assert.equal(goal.spoken, 'Money: Goa reached, from 1 Mar to 1 May.'); assert.match(goal.more!, /1 May is after 15 Apr, the day you set\./);
});
test('anything else in the sentence, and a hard day: it is written down as it was said, and no page is opened', async () => {
  const w = await wedding(), t = await w.say(`${SAID} And buy milk.`, [...WEDDING, { do: 'task', what: 'Buy milk' }]); assert.equal(t.shows, undefined); assert.ok(t.change); assert.ok(w.day(12).some((x) => /wedding/.test(x)));
});
test('the week shows what has a day and no hour: the wedding over Friday, and the days away', async () => {
  const w = await wedding(), t = await w.say(); await w.tap(t.id, (await w.see(t.id)).keep!.key); const v = await w.e.once('week', { day: '2027-02-08' }); assert.deepEqual(v.days.map((d) => (d.whole ?? []).map((x) => x.name).sort()), [[], [], [], ['Jaipur'], ["Asha's wedding in Jaipur", 'Jaipur'], ['Jaipur'], []]);
});
test('a payment has a day and no hour as well, and does not stand over the week like a wedding', async () => {
  const w = await wedding(); await w.say('Paid 600 for dinner', [{ do: 'spend', what: 'Dinner', sum: '600' }]); assert.ok([...w.e.store.haps()].some((h) => h.text === 'Dinner' && h.state === 'done'), 'it is on record');
  const v = await w.e.once('week', { day: '2027-02-08' }); assert.deepEqual(v.days.flatMap((d) => (d.whole ?? []).map((x) => x.name)), []);
});
test('work that was only said, and bears no word for it, makes room as well where it stands in the hours of work', async () => {
  const said = week().map((r) => { const x = r as { role?: string; tagWords?: string[] }; if (x.role !== 'task') return r; const { tagWords: _, ...rest } = x; return { ...rest, concentrate: true }; }), w = await wedding(said), t = await w.say(), all = lines(await w.see(t.id));
  for (const x of ['Work: Launch page, from Fri 12 to Wed 10.', 'Work: Two other tasks, Mon 15.']) assert.ok(all.includes(x), all.join(' | '));
});
