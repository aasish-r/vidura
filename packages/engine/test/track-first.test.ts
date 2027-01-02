// Money and Body from the first day: their frame without records, with one and with two, and a cycle by its first days (#184).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';

const put = (e: Host, ...r: Rec[]) => { e.change(() => e.store.commit(e.ctx().w.me, r)); };
const empty = (acts?: () => object[]) => createEngine({ clock: () => Date.parse('2026-12-17T11:12:00Z'), random: (n) => Uint8Array.from({ length: n }, () => Math.floor(Math.random() * 256)), zone: 'Asia/Kolkata', locale: 'en-IN', ...(acts ? { relay: (async () => ({ ok: true, out: { acts: acts(), unsure: 'none' } })) as never } : {}) });
const page = async (e: Host, p: 'money' | 'body') => e.once('track', { page: p }), card = async (e: Host, p: 'money' | 'body', id: string) => (await page(e, p)).groups.flatMap((g) => g.cards).find((k) => k.id === id);
const line = (id: string, name: string, unit: string, shape: 'level' | 'sum' | 'mean', more: object = {}): Rec => ({ id, role: 'line', name, by: 'me', via: 'said', page: 'body', line: { unit, shape, kind: 'body' }, ...more }) as Rec;
const read = (thing: string, day: string, n: number, unit: string, more: object = {}): Rec => ({ id: `${thing}@${day}`, act: 'do', by: 'me', via: 'said', state: 'done', when: { day }, effects: [{ thing, kind: 'reads', n, unit }], ...more }) as Rec;
const names = async (e: Host, p: 'money' | 'body') => (await page(e, p)).groups[0].cards.map((k) => [k.name, k.value]);
test('with no records Money and Body keep their frame: every lane by its name, no figure and no point, and nothing that looks like a record (#184)', async () => {
  const e = empty(), m = await page(e, 'money'), b = await page(e, 'body');
  assert.deepEqual(await names(e, 'money'), [['Spending', 'nothing yet'], ['Put away', 'nothing yet']]); assert.deepEqual(m.rows.map((r) => [r.name, r.note, r.right]), [['Every entry', undefined, undefined], ['What you have and what you owe', undefined, undefined]]);
  assert.deepEqual(await names(e, 'body'), [['Weight', 'nothing yet'], ['Sleep', 'nothing yet'], ['Steps', 'nothing yet']]); assert.deepEqual(b.rows.map((r) => [r.name, r.note]), [['Health record', 'Nothing yet']]); assert.deepEqual(b.coming, []); assert.ok(m.line && b.line);
  for (const k of [...m.groups, ...b.groups].flatMap((g) => g.cards)) { const d = k.drawing!; assert.deepEqual([d.lived, d.marks, d.path, d.target], [[], [], undefined, undefined], k.name); assert.equal(d.months.length, 6, k.name); assert.ok(d.now > 0 && d.now < 1); assert.equal(k.empty, true); assert.doesNotMatch(d.said!, /\d/); }
});
test('an empty lane of money opens the page where it will stand, and asks nothing (the owner, 31 December)', async () => {
  const e = empty(); assert.deepEqual((await page(e, 'money')).groups[0].cards.map((k) => k.go), [{ to: 'entries', line: 'spending' }, { to: 'haveOwe' }]);
});
test('two weights a day apart are a short line and no stroke from edge to edge, and their goal has thirty days until there is more (the owner, 31 December)', async () => {
  const e = empty(); put(e, { id: 'g', role: 'goal', name: 'Lighter', by: 'me', via: 'said' }, line('w', 'Weight', 'g', 'level', { parent: 'g' }), read('w', '2026-12-16', 94_000, 'g'), read('w', '2026-12-17', 93_800, 'g'));
  const d = (await e.once('track', { page: 'goals' })).groups[0].cards[0].drawing!, [a, b] = d.lived.flat(); assert.ok(Math.abs(a.y - b.y) < 0.06, `${a.y} ${b.y}`); assert.ok(b.x - a.x > 0.02, 'a day can be seen'); assert.match(d.months[0].text, /^\d+ Nov$/);
  put(e, read('w', '2026-12-15', 80_000, 'g')); const far = (await e.once('track', { page: 'goals' })).groups[0].cards[0].drawing!.lived.flat().map((p) => p.y); assert.deepEqual([Math.min(...far), Math.max(...far)], [0, 1], 'what really moved has the whole lane');
  put(e, line('w', 'Weight', 'g', 'level', { parent: 'g', target: { value: 88_000, by: '2027-03-01', since: '2026-12-16' } })); const aimed = (await e.once('track', { page: 'goals' })).groups[0].cards[0].drawing!; assert.ok(aimed.target, 'with a day to reach, the six months are drawn that hold it');
});
test('what is already to be paid stands on Spending before anything was spent, and its figure stays empty (#184)', async () => {
  const e = empty(); put(e, { id: 'account', role: 'line', name: 'Account', by: 'me', via: 'said', line: { unit: 'INR', shape: 'level', kind: 'account' } } as Rec, { id: 'spending', role: 'line', name: 'Spending', by: 'me', via: 'said', line: { unit: 'INR', shape: 'sum', kind: 'spend' } } as Rec, { id: 'rent', role: 'line', name: 'Rent', by: 'me', via: 'said', parent: 'spending', line: { unit: 'INR', shape: 'sum', kind: 'spend' } } as Rec,
    { id: 'due', act: 'do', by: 'me', via: 'said', state: 'planned', text: 'Rent', when: { day: '2027-01-01' }, effects: [{ thing: 'account', kind: 'moves', n: -22_000_00, unit: 'INR' }, { thing: 'rent', kind: 'moves', n: 22_000_00, unit: 'INR' }] } as Rec);
  const k = (await card(e, 'money', 'none:spending'))!; assert.equal(k.value, 'nothing yet'); assert.deepEqual(k.drawing!.lived, []); assert.deepEqual(k.drawing!.marks.map((m) => [m.name, !!m.ahead]), [['Rent', true]]);
});
test('a loan has a lane only where there is a loan (#184)', async () => {
  const e = empty(); assert.ok(!(await names(e, 'money')).some(([n]) => /loan/i.test(n))); put(e, { id: 'car', role: 'line', name: 'Car loan', by: 'me', via: 'said', page: 'money', line: { unit: 'INR', shape: 'level', kind: 'loan' } } as Rec, read('car', '2026-12-10', -210_000_00, 'INR'));
  assert.deepEqual((await names(e, 'money')).map(([n]) => n), ['Spending', 'Put away', 'Car loan']);
});
test('a weight on record takes the lane that was empty, and never a second one beside it (#184)', async () => {
  const e = empty(); put(e, line('w', 'My weight', 'g', 'level'), read('w', '2026-12-16', 64_000, 'g')); assert.deepEqual(await names(e, 'body'), [['My weight', '64 kg'], ['Sleep', 'nothing yet'], ['Steps', 'nothing yet']]);
  const k = empty(); put(k, line('kilos', 'Weight', 'kg', 'level')); assert.deepEqual(await names(k, 'body'), [['Weight', 'nothing yet'], ['Sleep', 'nothing yet'], ['Steps', 'nothing yet']], 'whatever unit it is in');
  put(e, { id: 'g', role: 'goal', name: 'Lighter', by: 'me', via: 'said' }, line('w', 'My weight', 'g', 'level', { parent: 'g' })); assert.deepEqual(await names(e, 'body'), [['My weight', '64 kg'], ['Sleep', 'nothing yet'], ['Steps', 'nothing yet']], 'also where it serves a goal');
});
test('one payment is a dot under Spending, and a second is added to it (#184)', async () => {
  const e = empty(); await e.say('Paid 600 for dinner'); const one = (await card(e, 'money', 'spending'))!; assert.equal(one.value, '₹600 in Dec'); assert.equal(one.drawing!.lived.flat().length, 1); assert.equal(one.empty, undefined);
  await e.say('Paid 200 for lunch'); assert.equal((await card(e, 'money', 'spending'))!.value, '₹800 in Dec');
});
test('money that is put away for a goal is named under Put away, and leads to it (#184)', async () => {
  const e = empty(); put(e, { id: 'g', role: 'goal', name: 'Bike', by: 'me', via: 'said' }, { id: 'f', role: 'line', name: 'Bike', by: 'me', via: 'said', parent: 'g', page: 'money', line: { unit: 'INR', shape: 'level', kind: 'fund' } } as Rec);
  const k = (await card(e, 'money', 'putaway'))!; assert.deepEqual([k.name, k.value, k.go], ['Put away', 'with Bike', { to: 'track', page: 'goals' }]);
});
test('Track opens where something of theirs stands, and an empty frame is nothing of theirs (#184)', async () => {
  const e = empty(); assert.equal((await e.once('track', {})).page, 'goals'); put(e, line('w', 'Weight', 'g', 'level'), read('w', '2026-12-16', 64_000, 'g')); assert.equal((await e.once('track', {})).page, 'body');
});

// What a person says of their cycle.
const A = (d: string, what: string, more: object = {}) => ({ do: d, what, gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...more });
async function life(...said: [string, object][]) { let acts: object[] = []; const e = empty(() => acts); await e.run({ do: 'connect', source: 'model', on: true }); for (const [s, a] of said) { acts = [a]; await e.say(s); await e.idle(); } return e; }
const starts = (e: Host) => [...e.store.haps()].filter((h) => h.act === 'do' && h.effects.some((x) => x.unit === 'cycle')).map((h) => h.when.day);
test('"Track my cycle" gives a lane and no counter, and the first day that is told stands on it once (#184)', async () => {
  const e = await life(['Track my cycle', A('track', 'my cycle')]), k = (await card(e, 'body', 'cycle'))!; assert.deepEqual([k.name, k.value, k.empty], ['Cycle', 'nothing yet', true]);
  const f = await life(['Track my cycle', A('track', 'cycle')], ['My period started on Monday', A('log', 'period started', { day: 'mon' })], ['My period started on Monday', A('log', 'period started', { day: 'mon' })]), g = (await card(f, 'body', 'cycle'))!;
  assert.deepEqual(starts(f), ['2026-12-14']); assert.equal(g.value, 'day 4'); assert.equal(g.drawing!.blocks!.length, 1); assert.equal(g.note, undefined, 'and nothing is said of the next one');
});
test('a period that is late, over or hurts is no first day, and a notice period or a bicycle is no cycle (#184)', async () => {
  for (const [s, what] of [['My period is late', 'period late'], ['My period ended', 'period ended'], ['Period pain today', 'period pain'], ['My period has not started', 'period has not started'], ['Notice period started', 'notice period started'], ['The trial period started', 'trial period started']] as const) { const e = await life([s, A('log', what)]); assert.deepEqual(starts(e), [], s); assert.equal(await card(e, 'body', 'cycle'), undefined, s); }
  const e = await life(['Track my cycle rides', A('track', 'cycle rides')]); assert.equal(await card(e, 'body', 'cycle'), undefined);
});
