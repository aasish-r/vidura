// The pages one level down: a goal, a line, the entries, notes, search, what is known and what leaves. And the empty states of each.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canon, type Rec, Store } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';
import { createEngine, type Host } from '../src/host.ts';
import type { Relay } from '../src/relay.ts';
import { nodeSql } from './node-sql.ts';
import { ALL } from './every-view.ts';

const empty = (): Host => createEngine({ rules: true, clock: () => Date.UTC(2026, 11, 17, 11, 12), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN' });
const put = (e: Host, ...r: Rec[]) => e.change(() => e.store.commit('meera', r));
const names = (rows: { name: string }[]) => rows.map((r) => r.name);

test('a new life: every page answers, and none of them says zero for what nobody knows', async () => {
  const e = empty(); for (const [v, ins] of ALL) for (const i of ins) { const out = canon(await e.once(v, i as never)); assert.ok(!/undefined|NaN|Infinity|₹0|"0m"|"0h"|"name":""/.test(out), `${v} ${canon(i)} ${out.slice(0, 400)}`); }
  assert.match((await e.once('haveOwe', {})).foot!, /no balance yet/); assert.match((await e.once('find', { words: 'Goa' })).line, /^I found nothing about Goa in what you said, your notes or what I know\.$/); assert.deepEqual(await e.once('notes', {}), { filters: [], items: [] }); assert.match((await e.once('known', {})).note, /^Nothing yet/); assert.equal((await e.once('health', {})).medicines.length, 0);
});
test('a goal: its line, what is left, and what went into it, each from the same records', async () => {
  const g = await demoEngine().once('goal', { id: 'goa' }); assert.equal(g.line, 'On course, madam. Three things left to arrange.'); assert.deepEqual(g.todo.map((r) => r.right), ['Mon 21', 'no day', 'no day', 'Mon 30 Nov']); assert.deepEqual(g.given.map((r) => r.right), ['₹2,350, 2 entries', '3h 20m, 2 evenings']);
});
test('a line: where it stands, the step in play with its days, what broke in, and marks with their dates', async () => {
  const e = demoEngine(), d = await e.once('line', { id: 'deep' }); assert.equal(d.text, '2h 50m a day now. Aiming for 3h by 31 January.'); assert.equal(d.step!.line, 'Nine days in ten, madam. I would change nothing.'); assert.deepEqual(d.broke!.rows.map((r) => [r.name, r.right]), [['Slack', '38m'], ['Instagram', '21m'], ['Mail', '14m']]); assert.equal(d.drawing!.marks.length, 2);
  const f = await e.once('line', { id: 'fund' }); assert.equal(f.text, '₹74,000 of ₹1,20,000. On course for 14 March.'); assert.ok(f.drawing!.marks.some((m) => m.text === '31 Dec · put in ₹15,000')); assert.equal(f.kinds!.length, 4);
  const stop = await e.run({ do: 'answer', id: d.step!.id, key: 'stop' }); assert.equal((await e.once('line', { id: 'deep' })).step, undefined); await e.run({ do: 'undo', change: stop.change! }); assert.ok((await e.once('line', { id: 'deep' })).step);
});
test('a deposit that will not come: the line says by how much the plan is short', async () => { const e = demoEngine(); await e.run({ do: 'move', id: 'dep3', day: null }); assert.equal((await e.once('line', { id: 'fund' })).text, '₹74,000 of ₹1,20,000. The plan is ₹16,000 short for 14 March.'); assert.match((await e.once('goal', { id: 'goa' })).line!, /What is planned for Goa fund is ₹16,000 short for 14 March/); });
test('one reading is drawn as one dot, and listed', async () => { const e = demoEngine(); put(e, { id: 'pulse', role: 'line', name: 'Pulse', by: 'meera', via: 'said', page: 'body', line: { unit: 'count', shape: 'level', kind: 'body' } }, { id: 'p1', act: 'do', by: 'meera', via: 'said', state: 'done', when: { day: '2026-12-10' }, effects: [{ thing: 'pulse', kind: 'reads', n: 61, unit: 'count' }] }); const l = await e.once('line', { id: 'pulse' }); assert.equal(l.drawing!.lived.flat().length, 1); assert.doesNotMatch(l.text, /so far/); assert.equal(l.list.length, 1); });
test('entries: a question about one is shown on it, other money stands beside the total, and a line shows what made it up', async () => {
  const e = demoEngine(); put(e, { id: 'q1', role: 'question', name: 'Zara: for you, or a gift?', by: 'vidura', via: 'read', state: 'open', question: { kind: 'gift', of: 'h25', ways: [] } }, { id: 'eur', role: 'line', name: 'Food', by: 'meera', via: 'said', parent: 'spending', line: { unit: 'EUR', shape: 'sum', kind: 'spend' } }, { id: 'eura', role: 'line', name: 'Cash in euros', by: 'meera', via: 'said', line: { unit: 'EUR', shape: 'level', kind: 'account' } }, { id: 'cof', act: 'do', by: 'meera', via: 'said', text: 'Coffee', state: 'done', when: { day: '2026-12-16' }, effects: [{ thing: 'eura', kind: 'moves', n: -2000, unit: 'EUR' }, { thing: 'eur', kind: 'moves', n: 2000, unit: 'EUR' }] });
  const all = await e.once('entries', {}), z = all.groups.flatMap((g) => g.rows).find((r) => r.name === 'Zara')!; assert.deepEqual([z.note, z.go], ['Vidura is not sure', { to: 'bell' }]); assert.match(all.foot!, /^€20 in other money, not in the total/); assert.equal((await e.once('entries', { line: 'spending' })).line, '₹31,600 is these 12 entries.');
});
test('what is not promised yet is the lowest point after everything decided, says how old it is, and is silent when the balance is old', async () => {
  const f = (await demoEngine().once('haveOwe', {})).free!; assert.equal(f.text, 'Not promised yet: ₹31,701'); assert.equal(f.note, 'Balance of 15 December, before everyday spending. Spending from this shrinks the next deposit to the Goa fund.');
  assert.equal((await demoEngine({ at: Date.UTC(2026, 11, 24, 6) }).once('haveOwe', {})).free, undefined);
});
test('notes: one list, newest first, each filed by what it hangs on; two versions of one note can both be kept', async () => {
  const e = demoEngine(), n = await e.once('notes', {}); assert.equal(n.items[0].title, 'Goa: places Asha mentioned'); assert.equal(n.items[0].mark, 'Goa trip, 1 file'); assert.deepEqual((await e.once('notes', { filter: 'body' })).items.map((i) => i.id), ['sensitive']); assert.ok((await e.once('notes', { filter: 'words' })).items.every((i) => i.own));
  const said = await e.say('Quiet evening, rain on the roof'); assert.ok((await e.once('notes', { filter: 'words' })).items.some((i) => i.id === said.id), 'words said through the bar are in the list');
  // A laptop and a phone write different words for one note without seeing each other.
  const phone = demoEngine().store, laptop = new Store('laptop', () => Date.UTC(2026, 11, 17, 11, 30)); laptop.join(phone.snapshot()); const mine = createEngine({ rules: true, records: phone, clock: () => Date.UTC(2026, 11, 17, 11, 20), random: (k) => new Uint8Array(k), zone: 'Asia/Kolkata', locale: 'en-IN', me: 'meera' });
  const write = async (text: string) => { await mine.run({ do: 'write', id: 'rasam', text }); }; await write('Rasam, less chilli'); mine.change(() => phone.receive(laptop.commit('meera', [{ ...laptop.thing('rasam'), text: 'Rasam, more pepper' }])));
  const v = await mine.once('note', { id: 'rasam' }); assert.deepEqual([v.text, v.other!.text].sort(), ['Rasam, less chilli', 'Rasam, more pepper']); assert.ok((await mine.run({ do: 'answer', id: 'rasam', key: 'both' })).ok); const after = await mine.once('note', { id: 'rasam' }); assert.equal(after.other, undefined); assert.match(after.text, /less chilli/); assert.match(after.text, /more pepper/);
});
test('search finds the same with a database and without one, by a part of a word and with one letter wrong', async () => {
  const sql = nodeSql(), a = demoEngine({ sql }), b = demoEngine(); for (const words of ['Goa budget', 'dentist', 'rasam', 'balcny', 'asleep by ten', 'गोवा', 'lakh', 'a', 'zebra', 'Zara', '%', '"', 'goa -fund']) assert.deepEqual(await a.once('find', { words }), await b.once('find', { words }), words);
  const f = await a.once('find', { words: 'garden' }); assert.ok(f.groups.some((g) => g.title === 'What I know' && names(g.rows).includes('She gardens in pots on her balcony.'))); assert.ok(!canon(f).includes('"garden0"'), 'what was replaced is history, and is not found');
});
test('what is known: each line on one shelf, the card with its limit, and where a line came from', async () => {
  const e = demoEngine(), k = await e.once('known', {}), of = (id: string) => Number(k.groups.find((g) => g.id === id)?.right ?? 0); assert.match(k.note, new RegExp(`^${k.groups.filter((g) => g.id !== 'before').reduce((n, g) => n + Number(g.right), 0)} things`)); assert.equal((await e.once('known', { about: 'people' })).groups.reduce((n, g) => n + Number(g.right), 0), of('people'));
  assert.equal((await e.once('you', {})).groups[0].rows[0].right, k.note.split('.')[0]); const c = await e.once('card', {}); assert.deepEqual([c.rows.length, c.free], [10, 10]); for (let i = 0; i < 12; i++) { put(e, { id: `x${i}`, role: 'known', name: `Line ${'abcdefghijkl'[i]}`, about: 'meera', by: 'meera', via: 'said' }); await e.run({ do: 'always', id: `x${i}`, on: true }); } const full = await e.once('card', {}); assert.deepEqual([full.rows.length, full.free], [20, 0]);
  const f = await e.once('fact', { id: 'garden' }); assert.deepEqual([f.about, f.from.text, f.since, f.replaces[0].name], ['Amma', 'Your note “Amma\'s balcony”', '3 May 2026', 'She has a small garden.']);
});
test('what an answer used: the count under it is the list behind it, with word for word what left', async () => {
  const relay: Relay = async (job) => job === 'understand' ? { ok: true, out: { unsure: 'none', acts: [{ do: 'choice', what: 'the film', gloss: '', who: 'P1', amount: '600', day: 'today', time: '19:30', until: '', repeat: '' }] } } : { ok: true, out: { lead: 'W1', costs_yes: ['F1'], costs_no: ['F5'], quote: 'S1', line: 'It fits.' } }, e = demoEngine({ relay }), t = await e.say('Should I go to the film with Asha tonight at 7:30? 600'), u = await e.once('used', { answer: t.id }), rows = u.groups.flatMap((g) => g.rows);
  assert.equal(t.used!.count, u.card.length + rows.length); assert.ok(u.card.length === 9 && rows.length > 3); assert.ok(u.request!.length > 50); assert.ok(!u.request!.includes('Asha'), 'a stand-in went, and not her name'); assert.deepEqual((await e.once('leaves', {})).log.map((r) => r.id), [t.id]);
  const line = rows.find((r) => e.store.get(r.id))!; await e.run({ do: 'wrong', answer: t.id, id: line.id, how: 'not-for-this' }); assert.equal((await e.once('used', { answer: t.id })).groups.flatMap((g) => g.rows).find((r) => r.id === line.id)!.note, 'You said: not for this');
});
test('a card kept from an answer stands on its page, and is worked out again', async () => {
  const relay: Relay = async (job) => job === 'understand' ? { ok: true, out: { unsure: 'none', acts: [{ do: 'ask_records', what: 'food', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' }] } } : { ok: false, why: 'late' }, e = demoEngine({ relay }), t = await e.say('How much did I spend on food this month?'); await e.run({ do: 'pin', answer: t.id, page: 'money' });
  const kept = async () => (await e.once('track', { page: 'money' })).groups.at(-1)!; assert.deepEqual([(await kept()).name, (await kept()).cards[0].value], ['Kept by you', '₹9,400 in Dec']); await e.run({ do: 'edit', id: 'lunch', set: { amount: 50_000 } }); assert.equal((await kept()).cards[0].value, '₹9,500 in Dec');
});
test('on a laptop nothing says "this phone", and what only a phone can read says so', async () => {
  const e = demoEngine(); for (const v of ['you', 'leaves', 'recovery', 'sealed'] as const) assert.ok(!/this phone/i.test(canon(await e.once(v, {}))), v); assert.deepEqual((await e.once('reads', {})).rows.filter((r) => r.can).map((r) => r.source), ['files']);
  const p = demoEngine({ place: () => ({ kind: 'phone', paper: true }) }); assert.ok((await p.once('reads', {})).rows.every((r) => r.can)); assert.equal((await p.once('recovery', {})).state, 'kept'); assert.match(canon(await p.once('leaves', {})), /this phone/);
});
